// Partite tra membri: il server è l'unico arbitro (mosse validate, turni, risultato, punteggi).
import { Chess } from 'chess.js';

const now = () => new Date().toISOString();
const CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => CODE_ALPHA[x % 32]).join('');
const INACTIVE_MS = 3 * 86400000;

export const MATCH_SCHEMA = `CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, creator_id TEXT NOT NULL,
  white_id TEXT, black_id TEXT, pgn TEXT NOT NULL DEFAULT '', plies INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open', result TEXT, reason TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_move_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_matches_white ON matches(white_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_black ON matches(black_id, updated_at DESC);`;

function load(pgn) { const c = new Chess(); if (pgn) c.loadPgn(pgn); return c; }

async function view(env, m, me) {
  const ids = [m.white_id, m.black_id].filter(Boolean);
  const players = ids.length
    ? (await env.DB.prepare(`SELECT id, nick, elo, avatar FROM players WHERE id IN (${ids.map((_, i) => '?' + (i + 1)).join(',')})`).bind(...ids).all()).results
    : [];
  const pub = (id) => { const p = players.find((x) => x.id === id); return p ? { nick: p.nick, elo: p.elo, avatar: p.avatar } : null; };
  const c = load(m.pgn);
  return {
    id: m.id, code: m.code, status: m.status, result: m.result, reason: m.reason,
    white: pub(m.white_id), black: pub(m.black_id),
    myColor: me === m.white_id ? 'w' : me === m.black_id ? 'b' : null,
    pgn: m.pgn, plies: m.plies, turn: c.turn(), updatedAt: m.updated_at, lastMoveAt: m.last_move_at,
    canClaim: m.status === 'active' && (c.turn() === 'w' ? m.black_id : m.white_id) === me && Date.now() - Date.parse(m.last_move_at) > INACTIVE_MS,
  };
}

// Chiude la partita, aggiorna i livelli di entrambi e registra la partita per ciascuno.
async function finish(env, m, result, reason, eloUpdate) {
  const [w, b] = await Promise.all([
    env.DB.prepare('SELECT * FROM players WHERE id=?1').bind(m.white_id).first(),
    env.DB.prepare('SELECT * FROM players WHERE id=?1').bind(m.black_id).first(),
  ]);
  const sw = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
  const rated = m.plies >= 6 || reason === 'checkmate';
  const wAfter = w && rated ? eloUpdate(w.elo, b ? b.elo : w.elo, sw, w.games) : w && w.elo;
  const bAfter = b && rated ? eloUpdate(b.elo, w ? w.elo : b.elo, 1 - sw, b.games) : b && b.elo;
  const t = now();
  const stmts = [env.DB.prepare("UPDATE matches SET status='over', result=?1, reason=?2, updated_at=?3 WHERE id=?4").bind(result, reason, t, m.id)];
  const rec = (p, opp, after, score, color) => {
    if (!p) return;
    const res = score === 1 ? 'win' : score === 0 ? 'loss' : 'draw';
    const streak = res === 'win' ? p.streak + 1 : 0;
    stmts.push(env.DB.prepare(
      "INSERT INTO games(player_id,kind,result,color,bot_elo,elo_before,elo_after,accuracy,plies,opening,day,pgn,created_at) VALUES(?1,'pvp',?2,?3,?4,?5,?6,NULL,?7,?8,NULL,?9,?10)"
    ).bind(p.id, res, color, opp ? opp.elo : p.elo, p.elo, after, m.plies, 'contro ' + (opp ? opp.nick : '?'), m.pgn || '', t));
    stmts.push(env.DB.prepare(
      `UPDATE players SET elo=?1, best_elo=MAX(best_elo,?1), games=games+1, wins=wins+?2, draws=draws+?3, losses=losses+?4, streak=?5, best_streak=MAX(best_streak,?5) WHERE id=?6`
    ).bind(after, score === 1 ? 1 : 0, score === 0.5 ? 1 : 0, score === 0 ? 1 : 0, streak, p.id));
  };
  rec(w, b, wAfter, sw, 'w');
  rec(b, w, bAfter, 1 - sw, 'b');
  await env.DB.batch(stmts);
}

export async function handleMatches(req, env, p, path, h) {
  const { json, fail, readJson, limited, eloUpdate } = h;
  const parts = path.split('/').filter(Boolean); // api, matches, [id], [action]
  const id = parts[2];
  const action = parts[3];

  if (!id && req.method === 'GET') {
    const r = await env.DB.prepare(
      `SELECT * FROM matches WHERE (white_id=?1 OR black_id=?1 OR (creator_id=?1 AND status='open'))
       AND (status!='over' OR updated_at>=?2) ORDER BY updated_at DESC LIMIT 20`
    ).bind(p.id, new Date(Date.now() - 7 * 86400000).toISOString()).all();
    return json(req, { matches: await Promise.all(r.results.map((m) => view(env, m, p.id))) });
  }

  if (!id && req.method === 'POST') {
    if (await limited(env, 'p:' + p.id + ':match', 20)) return fail(req, 429, 'rate', 'Hai creato troppi inviti. Riprova tra un’ora.');
    const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM matches WHERE creator_id=?1 AND status='open'").bind(p.id).first();
    if (open.n >= 5) return fail(req, 409, 'too_many', 'Hai già 5 inviti in attesa. Annullane uno per crearne un altro.');
    const b = await readJson(req);
    const color = b.color === 'w' || b.color === 'b' ? b.color : (crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'w' : 'b');
    const mid = crypto.randomUUID(); const code = newCode(); const t = now();
    await env.DB.prepare('INSERT INTO matches(id,code,creator_id,white_id,black_id,created_at,updated_at,last_move_at) VALUES(?1,?2,?3,?4,?5,?6,?6,?6)')
      .bind(mid, code, p.id, color === 'w' ? p.id : null, color === 'b' ? p.id : null, t).run();
    const m = await env.DB.prepare('SELECT * FROM matches WHERE id=?1').bind(mid).first();
    return json(req, { match: await view(env, m, p.id) }, 201);
  }

  if (id === 'join' && req.method === 'POST') {
    const b = await readJson(req);
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const m = await env.DB.prepare('SELECT * FROM matches WHERE code=?1').bind(code).first();
    if (!m) return fail(req, 404, 'no_match', 'Invito non trovato. Controlla il codice.');
    if (m.white_id === p.id || m.black_id === p.id) return json(req, { match: await view(env, m, p.id) });
    if (m.status !== 'open') return fail(req, 409, 'taken', 'Questa partita è già iniziata con un altro giocatore.');
    const col = m.white_id ? 'black_id' : 'white_id';
    const t = now();
    const r = await env.DB.prepare(`UPDATE matches SET ${col}=?1, status='active', updated_at=?2, last_move_at=?2 WHERE id=?3 AND status='open'`).bind(p.id, t, m.id).run();
    if (!r.meta.changes) return fail(req, 409, 'taken', 'Questa partita è già iniziata con un altro giocatore.');
    const nm = await env.DB.prepare('SELECT * FROM matches WHERE id=?1').bind(m.id).first();
    return json(req, { match: await view(env, nm, p.id) });
  }

  const m = await env.DB.prepare('SELECT * FROM matches WHERE id=?1').bind(id).first();
  if (!m || (m.white_id !== p.id && m.black_id !== p.id)) return fail(req, 404, 'no_match', 'Partita non trovata.');

  if (!action && req.method === 'GET') return json(req, { match: await view(env, m, p.id) });

  if (!action && req.method === 'DELETE') {
    if (m.status !== 'open' || m.creator_id !== p.id) return fail(req, 409, 'state', 'Puoi annullare solo un invito non ancora accettato.');
    await env.DB.prepare('DELETE FROM matches WHERE id=?1').bind(m.id).run();
    return json(req, { deleted: true });
  }

  if (m.status !== 'active') return fail(req, 409, 'state', 'La partita non è in corso.');
  const c = load(m.pgn);
  const myColor = m.white_id === p.id ? 'w' : 'b';

  if (action === 'move' && req.method === 'POST') {
    if (await limited(env, 'p:' + p.id + ':mv', 600)) return fail(req, 429, 'rate', 'Troppe mosse in poco tempo.');
    const b = await readJson(req);
    if (Number(b.ply) !== m.plies) return fail(req, 409, 'stale', 'La posizione è cambiata. Aggiorno la partita.');
    if (c.turn() !== myColor) return fail(req, 409, 'turn', 'Non è il tuo turno.');
    let mv;
    try { mv = c.move({ from: String(b.from), to: String(b.to), promotion: b.promotion ? String(b.promotion) : undefined }); }
    catch { return fail(req, 400, 'illegal', 'Mossa non valida.'); }
    const t = now();
    const pgn = c.pgn();
    const upd = await env.DB.prepare('UPDATE matches SET pgn=?1, plies=plies+1, updated_at=?2, last_move_at=?2 WHERE id=?3 AND plies=?4')
      .bind(pgn, t, m.id, m.plies).run();
    if (!upd.meta.changes) return fail(req, 409, 'stale', 'La posizione è cambiata. Aggiorno la partita.');
    const nm = { ...m, pgn, plies: m.plies + 1, updated_at: t, last_move_at: t };
    if (c.isGameOver()) {
      const result = c.isCheckmate() ? (c.turn() === 'w' ? '0-1' : '1-0') : '1/2-1/2';
      const reason = c.isCheckmate() ? 'checkmate' : c.isStalemate() ? 'stalemate' : c.isThreefoldRepetition() ? 'repetition' : c.isInsufficientMaterial() ? 'material' : 'fifty';
      await finish(env, nm, result, reason, eloUpdate);
    }
    const fm = await env.DB.prepare('SELECT * FROM matches WHERE id=?1').bind(m.id).first();
    return json(req, { match: await view(env, fm, p.id), san: mv.san });
  }

  if (action === 'resign' && req.method === 'POST') {
    await finish(env, m, myColor === 'w' ? '0-1' : '1-0', 'resign', eloUpdate);
  } else if (action === 'claim' && req.method === 'POST') {
    if (c.turn() === myColor || Date.now() - Date.parse(m.last_move_at) <= INACTIVE_MS) return fail(req, 409, 'state', 'Puoi chiedere la vittoria solo se l’avversario non muove da 3 giorni.');
    await finish(env, m, myColor === 'w' ? '1-0' : '0-1', 'timeout', eloUpdate);
  } else {
    return fail(req, 404, 'not_found', 'Indirizzo non trovato.');
  }
  const fm = await env.DB.prepare('SELECT * FROM matches WHERE id=?1').bind(m.id).first();
  return json(req, { match: await view(env, fm, p.id) });
}

// Torneo del weekend: punteggio a serie sulle partite classificate (bot e membri) di sabato e domenica (UTC).
export function weekendWindow(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dow = d.getUTCDay(); // 0 dom, 6 sab
  const back = dow === 6 ? 0 : dow === 0 ? 1 : dow + 1; // ultimo sabato (o oggi)
  const start = new Date(d.getTime() - back * 86400000);
  const end = new Date(start.getTime() + 2 * 86400000);
  return { start: start.toISOString(), end: end.toISOString(), live: date >= start && date < end };
}

export function weekendScores(rows) {
  const by = new Map();
  for (const g of rows) {
    const s = by.get(g.player_id) || { nick: g.nick, avatar: g.avatar, elo: g.elo, points: 0, n: 0, wins: 0, streak: 0, fire: false };
    const base = g.result === 'win' ? 2 : g.result === 'draw' ? 1 : 0;
    s.points += s.streak >= 2 ? base * 2 : base;
    s.streak = g.result === 'win' ? s.streak + 1 : 0;
    s.fire = s.streak >= 2;
    s.n++; if (g.result === 'win') s.wins++;
    by.set(g.player_id, s);
  }
  return [...by.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.n - b.n).slice(0, 50)
    .map(({ streak, ...x }) => x);
}
