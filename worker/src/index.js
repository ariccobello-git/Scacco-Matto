// Scacco Matto – API (Cloudflare Worker + D1 UE)
import { Chess } from 'chess.js';
import { DAILY_POSITIONS } from '../../docs/js/daily.js';
import { handleMatches, weekendWindow, weekendScores } from './matches.js';

const ALLOWED_ORIGINS = [
  'https://ariccobello-git.github.io',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];
const NICK_RE = /^[A-Za-z0-9À-ÿ_.\-]{3,20}$/;
const AVATARS = ['N', 'B', 'R', 'Q', 'K', 'P'];
const BLOCKED_NICKS = ['admin', 'moderatore', 'staff', 'scaccomatto', 'root', 'support'];
const MAX_PGN = 12000;

const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);

function cors(req) {
  const o = req.headers.get('Origin');
  const h = {
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (o && ALLOWED_ORIGINS.includes(o)) h['Access-Control-Allow-Origin'] = o;
  return h;
}

function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...cors(req),
    },
  });
}
const fail = (req, status, code, message) => json(req, { error: code, message }, status);

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(20));
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const x of b) s += alphabet[x % 32];
  return s.match(/.{5}/g).join('-'); // es. ABCDE-FGHJK-LMNPQ-RSTUV
}

// Limite richieste per chiave e finestra oraria. L'IP non viene mai salvato in chiaro.
async function limited(env, key, max) {
  const window = new Date().toISOString().slice(0, 13);
  const k = `${key}|${window}`;
  const row = await env.DB.prepare(
    'INSERT INTO rate(key,count,window) VALUES(?1,1,?2) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count'
  ).bind(k, window).first();
  return row.count > max;
}
async function ipKey(req, env) {
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  return 'ip:' + (await sha256(ip + '|' + today() + '|' + env.SALT)).slice(0, 24);
}

async function auth(req, env) {
  const h = req.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim().toUpperCase() : '';
  if (!/^[A-Z0-9]{5}(-[A-Z0-9]{5}){3}$/.test(token)) return null;
  const p = await env.DB.prepare('SELECT * FROM players WHERE token_hash=?1')
    .bind(await sha256(token + '|' + env.SALT)).first();
  if (p) await env.DB.prepare('UPDATE players SET last_seen=?1 WHERE id=?2').bind(now(), p.id).run();
  return p;
}

function publicPlayer(p) {
  return {
    id: p.id, nick: p.nick, elo: p.elo, bestElo: p.best_elo, games: p.games,
    wins: p.wins, draws: p.draws, losses: p.losses, streak: p.streak,
    bestStreak: p.best_streak, avatar: p.avatar, createdAt: p.created_at,
  };
}

export function eloUpdate(elo, opp, score, games) {
  const k = games < 20 ? 40 : elo < 1600 ? 28 : 20;
  const exp = 1 / (1 + 10 ** ((opp - elo) / 400));
  return Math.max(100, Math.min(3200, Math.round(elo + k * (score - exp))));
}

async function readJson(req) {
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > 20000) throw new Error('too_large');
  const text = await req.text();
  if (text.length > 20000) throw new Error('too_large');
  return JSON.parse(text || '{}');
}

// Controlla che la partita sia legale e coerente con il risultato dichiarato.
export function validateGame(pgn, color, result, startFen) {
  if (typeof pgn !== 'string' || pgn.length > MAX_PGN) return { ok: false, why: 'pgn' };
  const c = new Chess();
  try { c.loadPgn(pgn); } catch { return { ok: false, why: 'pgn' }; }
  const header = c.getHeaders();
  const fen = header.FEN || new Chess().fen();
  if (startFen && fen.split(' ').slice(0, 4).join(' ') !== startFen.split(' ').slice(0, 4).join(' '))
    return { ok: false, why: 'start' };
  if (!startFen && header.FEN) return { ok: false, why: 'start' };
  const plies = c.history().length;
  const me = color === 'w' ? 'w' : 'b';
  if (c.isCheckmate()) {
    const loser = c.turn();
    const real = loser === me ? 'loss' : 'win';
    if (real !== result) return { ok: false, why: 'result' };
  } else if (c.isDraw() || c.isStalemate()) {
    if (result !== 'draw' && !(result === 'loss' && header.Termination === 'resign')) return { ok: false, why: 'result' };
  } else {
    // Partita interrotta: valida solo l'abbandono del giocatore o la patta concordata.
    if (result === 'win') return { ok: false, why: 'result' };
    if (result === 'draw' && plies < 40) return { ok: false, why: 'result' };
  }
  return { ok: true, plies };
}

async function register(req, env) {
  if (await limited(env, await ipKey(req, env) + ':reg', 5)) return fail(req, 429, 'rate', 'Troppe registrazioni da questa rete. Riprova tra un’ora.');
  const body = await readJson(req);
  const nick = String(body.nick || '').trim();
  if (!NICK_RE.test(nick)) return fail(req, 400, 'nick', 'Il nome deve avere da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso.');
  if (BLOCKED_NICKS.includes(nick.toLowerCase().replace(/[^a-z]/g, ''))) return fail(req, 400, 'nick', 'Questo nome non è disponibile.');
  if (body.consent !== true) return fail(req, 400, 'consent', 'Per continuare accetta l’informativa privacy.');
  const avatar = AVATARS.includes(body.avatar) ? body.avatar : 'N';
  const start = [400, 800, 1200, 1600].includes(body.level) ? body.level : 800;
  const token = newToken();
  const id = crypto.randomUUID();
  const t = now();
  try {
    await env.DB.prepare(
      'INSERT INTO players(id,nick,token_hash,elo,best_elo,avatar,consent_at,created_at,last_seen) VALUES(?1,?2,?3,?4,?4,?5,?6,?6,?6)'
    ).bind(id, nick, await sha256(token + '|' + env.SALT), start, avatar, t).run();
  } catch (e) {
    if (String(e).includes('UNIQUE')) return fail(req, 409, 'taken', 'Questo nome è già usato. Scegline un altro.');
    throw e;
  }
  const p = await env.DB.prepare('SELECT * FROM players WHERE id=?1').bind(id).first();
  return json(req, { token, player: publicPlayer(p) }, 201);
}

async function saveGame(req, env, p) {
  if (await limited(env, 'p:' + p.id + ':game', 40)) return fail(req, 429, 'rate', 'Hai registrato troppe partite in un’ora. Riprova più tardi.');
  const b = await readJson(req);
  const kind = b.kind === 'daily' ? 'daily' : 'bot';
  const result = ['win', 'draw', 'loss'].includes(b.result) ? b.result : null;
  if (!result) return fail(req, 400, 'result', 'Risultato non valido.');
  const color = b.color === 'b' ? 'b' : 'w';
  let botElo = Math.round(Number(b.botElo));
  let startFen = null;
  let day = null;
  if (kind === 'daily') {
    day = today();
    const pos = dailyFor(day);
    startFen = pos.fen;
    botElo = pos.botElo;
    if (color !== pos.color) return fail(req, 400, 'color', 'Colore non valido per la sfida.');
    const done = await env.DB.prepare("SELECT 1 FROM games WHERE player_id=?1 AND kind='daily' AND day=?2").bind(p.id, day).first();
    if (done) return fail(req, 409, 'daily_done', 'Hai già giocato la sfida di oggi. Torna domani.');
  } else if (!Number.isFinite(botElo) || botElo < 200 || botElo > 3000 || Math.abs(botElo - p.elo) > 450) {
    return fail(req, 400, 'bot', 'Livello dell’avversario non valido.');
  }
  const v = validateGame(b.pgn, color, result, startFen);
  if (!v.ok) return fail(req, 400, 'invalid_' + v.why, 'La partita non risulta valida e non è stata registrata.');
  const accuracy = Number.isFinite(b.accuracy) ? Math.max(0, Math.min(100, Math.round(b.accuracy))) : null;
  const opening = typeof b.opening === 'string' ? b.opening.slice(0, 60) : null;
  const score = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  // Partite troppo brevi abbandonate non cambiano il punteggio (evita abusi).
  const rated = kind === 'bot' && !(v.plies < 6 && result !== 'win');
  const after = rated ? eloUpdate(p.elo, botElo, score, p.games) : p.elo;
  const streak = result === 'win' ? p.streak + 1 : 0;
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO games(player_id,kind,result,color,bot_elo,elo_before,elo_after,accuracy,plies,opening,day,pgn,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)'
    ).bind(p.id, kind, result, color, botElo, p.elo, after, accuracy, v.plies, opening, day, b.pgn, now()),
    env.DB.prepare(
      `UPDATE players SET elo=?1, best_elo=MAX(best_elo,?1), games=games+1,
       wins=wins+?2, draws=draws+?3, losses=losses+?4, streak=?5, best_streak=MAX(best_streak,?5) WHERE id=?6`
    ).bind(after, score === 1 ? 1 : 0, score === 0.5 ? 1 : 0, score === 0 ? 1 : 0, streak, p.id),
  ]);
  const np = await env.DB.prepare('SELECT * FROM players WHERE id=?1').bind(p.id).first();
  return json(req, { player: publicPlayer(np), delta: after - p.elo, rated });
}

export function dailyFor(day) {
  const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
  return DAILY_POSITIONS[n % DAILY_POSITIONS.length];
}

async function leaderboard(req, env, url) {
  const scope = url.searchParams.get('scope');
  if (scope === 'week') {
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    const r = await env.DB.prepare(
      `SELECT p.nick, p.avatar, p.elo, SUM(g.elo_after-g.elo_before) AS delta, COUNT(*) AS n
       FROM games g JOIN players p ON p.id=g.player_id
       WHERE g.created_at>=?1 AND g.kind IN ('bot','pvp') GROUP BY g.player_id HAVING n>=3
       ORDER BY delta DESC, n DESC LIMIT 50`
    ).bind(since).all();
    return json(req, { scope, rows: r.results });
  }
  if (scope === 'weekend') {
    const w = weekendWindow();
    const r = await env.DB.prepare(
      `SELECT g.player_id, g.result, p.nick, p.avatar, p.elo FROM games g JOIN players p ON p.id=g.player_id
       WHERE g.created_at>=?1 AND g.created_at<?2 AND g.kind IN ('bot','pvp') AND g.elo_after!=g.elo_before ORDER BY g.id`
    ).bind(w.start, w.end).all();
    return json(req, { scope, ...w, rows: weekendScores(r.results) });
  }
  if (scope === 'daily') {
    const r = await env.DB.prepare(
      `SELECT p.nick, p.avatar, g.result, g.plies, g.accuracy FROM games g JOIN players p ON p.id=g.player_id
       WHERE g.kind='daily' AND g.day=?1
       ORDER BY CASE g.result WHEN 'win' THEN 0 WHEN 'draw' THEN 1 ELSE 2 END, g.plies ASC, g.created_at ASC LIMIT 50`
    ).bind(today()).all();
    return json(req, { scope, day: today(), rows: r.results });
  }
  const r = await env.DB.prepare(
    'SELECT nick, avatar, elo, games, best_streak AS bestStreak FROM players WHERE games>=1 ORDER BY elo DESC, games DESC LIMIT 100'
  ).all();
  return json(req, { scope: 'all', rows: r.results });
}

async function stats(req, env) {
  const since = new Date(Date.now() - 86400000).toISOString();
  const [m, g, d] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM players'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM games WHERE created_at>=?1').bind(since),
    env.DB.prepare("SELECT COUNT(*) AS n FROM games WHERE kind='daily' AND day=?1").bind(today()),
  ]);
  return json(req, { members: m.results[0].n, games24h: g.results[0].n, dailyPlayers: d.results[0].n, day: today() });
}

async function me(req, env, p, url) {
  const limit = Math.min(50, Number(url.searchParams.get('limit')) || 20);
  const g = await env.DB.prepare(
    'SELECT id,kind,result,color,bot_elo AS botElo,elo_before AS eloBefore,elo_after AS eloAfter,accuracy,plies,opening,day,created_at AS createdAt FROM games WHERE player_id=?1 ORDER BY id DESC LIMIT ?2'
  ).bind(p.id, limit).all();
  const daily = await env.DB.prepare("SELECT result,plies FROM games WHERE player_id=?1 AND kind='daily' AND day=?2").bind(p.id, today()).first();
  const rank = await env.DB.prepare('SELECT COUNT(*)+1 AS r FROM players WHERE elo>?1 AND games>=1').bind(p.elo).first();
  return json(req, { player: publicPlayer(p), games: g.results, dailyDone: daily || null, rank: p.games ? rank.r : null });
}

async function exportData(req, env, p) {
  const g = await env.DB.prepare('SELECT * FROM games WHERE player_id=?1 ORDER BY id').bind(p.id).all();
  const mt = await env.DB.prepare('SELECT id,status,result,reason,pgn,created_at,updated_at FROM matches WHERE white_id=?1 OR black_id=?1 OR creator_id=?1').bind(p.id).all();
  const { token_hash, ...data } = p;
  return json(req, { exportedAt: now(), player: data, games: g.results, matches: mt.results });
}

async function cleanup(env) {
  const cut = new Date(Date.now() - 48 * 3600000).toISOString().slice(0, 13);
  await env.DB.prepare('DELETE FROM rate WHERE window<?1').bind(cut).run();
  // Account inattivi da 24 mesi: cancellati (minimizzazione GDPR)
  const old = new Date(Date.now() - 730 * 86400000).toISOString();
  await env.DB.prepare('DELETE FROM games WHERE player_id IN (SELECT id FROM players WHERE last_seen<?1)').bind(old).run();
  await env.DB.prepare('DELETE FROM matches WHERE white_id IN (SELECT id FROM players WHERE last_seen<?1) OR black_id IN (SELECT id FROM players WHERE last_seen<?1)').bind(old).run();
  await env.DB.prepare('DELETE FROM players WHERE last_seen<?1').bind(old).run();
  // inviti mai accettati dopo 14 giorni
  await env.DB.prepare("DELETE FROM matches WHERE status='open' AND created_at<?1").bind(new Date(Date.now() - 14 * 86400000).toISOString()).run();
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const o = req.headers.get('Origin');
    if (o && !ALLOWED_ORIGINS.includes(o)) return fail(req, 403, 'origin', 'Origine non autorizzata.');
    try {
      if (await limited(env, await ipKey(req, env), 600)) return fail(req, 429, 'rate', 'Troppe richieste. Riprova tra qualche minuto.');
      const path = url.pathname.replace(/\/+$/, '');
      if (path === '/api/health') return json(req, { ok: true });
      if (path === '/api/stats' && req.method === 'GET') return stats(req, env);
      if (path === '/api/leaderboard' && req.method === 'GET') return leaderboard(req, env, url);
      if (path === '/api/daily' && req.method === 'GET') return json(req, { day: today(), ...dailyFor(today()) });
      if (path === '/api/register' && req.method === 'POST') return register(req, env);
      const p = await auth(req, env);
      if (!p) return fail(req, 401, 'auth', 'Codice personale non valido.');
      if (path === '/api/me' && req.method === 'GET') return me(req, env, p, url);
      if (path === '/api/me' && req.method === 'DELETE') {
        await env.DB.batch([
          env.DB.prepare('DELETE FROM games WHERE player_id=?1').bind(p.id),
          env.DB.prepare('DELETE FROM matches WHERE white_id=?1 OR black_id=?1 OR creator_id=?1').bind(p.id),
          env.DB.prepare('DELETE FROM players WHERE id=?1').bind(p.id),
        ]);
        return json(req, { deleted: true });
      }
      if (path === '/api/me/avatar' && req.method === 'POST') {
        const b = await readJson(req);
        if (!AVATARS.includes(b.avatar)) return fail(req, 400, 'avatar', 'Simbolo non valido.');
        await env.DB.prepare('UPDATE players SET avatar=?1 WHERE id=?2').bind(b.avatar, p.id).run();
        return json(req, { ok: true });
      }
      if (path === '/api/export' && req.method === 'GET') return exportData(req, env, p);
      if (path === '/api/games' && req.method === 'POST') return saveGame(req, env, p);
      if (path === '/api/matches' || path.startsWith('/api/matches/')) return handleMatches(req, env, p, path, { json, fail, readJson, limited, eloUpdate });
      return fail(req, 404, 'not_found', 'Indirizzo non trovato.');
    } catch (e) {
      if (e instanceof SyntaxError || e.message === 'too_large') return fail(req, 400, 'body', 'Richiesta non valida.');
      console.error(e);
      return fail(req, 500, 'server', 'Errore del server. Riprova tra poco.');
    }
  },
  async scheduled(_e, env) { await cleanup(env); },
};
