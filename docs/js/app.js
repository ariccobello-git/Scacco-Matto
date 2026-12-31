// Scacco Matto – applicazione
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { Engine } from './engine.js';
import { api, store, token, setToken, ApiError } from './api.js';
import {
  humanMove, nextBotElo, reviewGame, openingName, openingLine, updateWeakness,
  weakestOpening, topWeakness, eloUpdate,
} from './coach.js';
import { LEGENDS } from './legends.data.js';
import { startI18n, t, getLang } from './i18n.js';

export const VERSION = '1.3.0';
const SITE = 'https://ariccobello-git.github.io/Scacco-Matto/';
const THEMES = ['indaco', 'menta', 'cielo', 'corallo', 'lavanda', 'sabbia', 'grafite', 'classico'];
const THEME_NAMES = { indaco: 'Indaco', menta: 'Menta', cielo: 'Cielo', corallo: 'Corallo', lavanda: 'Lavanda', sabbia: 'Sabbia', grafite: 'Grafite', classico: 'Classico' };
const AVATARS = ['N', 'B', 'R', 'Q', 'K', 'P'];
const KIND = { blunder: 'Errore grave', mistake: 'Errore', inaccuracy: 'Imprecisione' };
const PHASES = ['apertura', 'mediogioco', 'finale'];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pieceImg = (a, color = 'w') => `<img src="pieces/${color}${a}.svg" alt="">`;

const S = {
  view: 'play',
  settings: { sound: true, ...store.get('sm.settings', {}) },
  local: { elo: 800, games: [], ...store.get('sm.local', {}) },
  weak: store.get('sm.weak'),
  flags: store.get('sm.flags', {}),
  player: null, games: [], rank: null, dailyDone: null,
  game: null, review: null, puzzle: null,
};
const engine = new Engine();

const saveLocal = () => { store.set('sm.local', S.local); store.set('sm.weak', S.weak); store.set('sm.flags', S.flags); store.set('sm.settings', S.settings); };
const myElo = () => (S.player ? S.player.elo : S.local.elo);
const myGames = () => (S.player ? S.games : S.local.games);
const myName = () => (S.player ? S.player.nick : 'Tu');
const myAvatar = () => (S.player ? S.player.avatar : 'N');

function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
const announce = (m) => { $('#live').textContent = m; };

// Suoni brevi generati al momento (nessun file esterno)
let audio;
function sound(kind) {
  if (!S.settings.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(); const g = audio.createGain();
    const f = { move: 520, capture: 360, check: 760, end: 300 }[kind] || 520;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + (kind === 'end' ? 0.5 : 0.09));
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.55);
  } catch { /* audio non disponibile */ }
}

/* ---------- Navigazione ---------- */
function go(view) {
  S.view = view;
  document.querySelectorAll('[data-nav]').forEach((b) => b.setAttribute('aria-current', b.dataset.nav === view ? 'page' : 'false'));
  render();
  window.scrollTo({ top: 0 });
  history.replaceState(null, '', '#' + view);
}
const ACTIONS_EXTRA = {};
document.addEventListener('click', (e) => {
  const n = e.target.closest('[data-nav]');
  if (n) { go(n.dataset.nav); return; }
  const a = e.target.closest('[data-act]');
  const fn = a && (ACTIONS[a.dataset.act] || ACTIONS_EXTRA[a.dataset.act]);
  if (fn) fn(a, e);
});

function render() {
  const m = $('#main');
  const views = { play: viewPlay, train: viewTrain, legends: viewLegends, rank: viewRank, community: viewCommunity, profile: viewProfile };
  m.innerHTML = `<div class="mobile-brand"><svg class="brand-mark" aria-hidden="true"><use href="#i-mark"/></svg><b>Scacco Matto</b></div><div class="view">${views[S.view]()}</div>`;
  afterRender[S.view] && afterRender[S.view]();
}
const afterRender = {};

/* ---------- Gioca ---------- */
let board;
function ring(elo, opp) {
  const max = 2800; const C = 2 * Math.PI * 54;
  const off = (v) => C * (1 - Math.min(1, v / max));
  return `<div class="ring" role="img" aria-label="Il tuo livello ${elo}, avversario ${opp}">
    <svg viewBox="0 0 132 132"><circle class="track" cx="66" cy="66" r="54" fill="none" stroke-width="10"/>
    <circle class="opp" cx="66" cy="66" r="54" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${off(opp)}"/>
    <circle class="you" cx="66" cy="66" r="42" fill="none" stroke-width="6" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 42}" stroke-dashoffset="${2 * Math.PI * 42 * (1 - Math.min(1, elo / max))}"/></svg>
    <div class="mid"><span class="num">${elo}</span><span class="tiny muted">il tuo livello</span></div></div>`;
}

function viewPlay() {
  const g = S.game;
  if (!g && S.match) return matchHtml();
  if (!g) {
    const opp = nextBotElo(myElo(), myGames());
    const weak = weakestOpening(S.weak);
    const tw = topWeakness(S.weak);
    S.setup = S.setup || { color: 'random', mode: 'rated' };
    return `
    <div class="view-head"><div><h1>Nuova partita</h1><p class="muted">L’avversario gioca poco sopra il tuo livello e cresce insieme a te.</p></div></div>
    <div class="grid2">
      <section class="card ring-card">${ring(myElo(), opp)}
        <div class="legend">
          <span><i class="dot-you"></i>${esc(myName())}: <b class="num">${myElo()}</b></span>
          <span><i class="dot-opp"></i>Avversario: <b class="num">${opp}</b></span>
          ${tw && tw.motif ? `<span class="muted small">Ti sto allenando su: ${esc(tw.motif)}${weak ? `, ${esc(weak)}` : ''}</span>` : '<span class="muted small">Dopo qualche partita ti alleno sui tuoi punti deboli.</span>'}
        </div>
      </section>
      <section class="card stack">
        <div class="field"><span class="small"><b>Colore</b></span>
          <div class="seg" role="group" aria-label="Colore">
            ${[['w', 'Bianco'], ['random', 'Casuale'], ['b', 'Nero']].map(([v, l]) => `<button type="button" data-act="setColor" data-v="${v}" aria-pressed="${S.setup.color === v}">${l}</button>`).join('')}
          </div></div>
        <div class="field"><span class="small"><b>Tipo di partita</b></span>
          <div class="seg" role="group" aria-label="Tipo di partita">
            <button type="button" data-act="setMode" data-v="rated" aria-pressed="${S.setup.mode === 'rated'}">Classificata</button>
            <button type="button" data-act="setMode" data-v="free" aria-pressed="${S.setup.mode === 'free'}">Libera</button>
          </div>
          <p class="tiny muted">${S.setup.mode === 'rated' ? 'Conta per il tuo livello e per la classifica.' : 'Con suggerimenti e mosse annullabili. Non conta per il livello.'}</p></div>
        <button class="btn btn-primary btn-block" data-act="start">Inizia la partita</button>
        ${!S.player ? '<p class="tiny muted">Puoi giocare subito. Per entrare in classifica <button class="linkish" data-nav="profile">entra nella community</button>.</p>' : ''}
      </section>
    </div>
    ${friendsHtml()}
    ${S.review ? reviewHtml() : recentHtml()}
    <p class="version" data-version>v${VERSION}</p>`;
  }
  const opp = { name: g.mode === 'daily' ? 'Sfida del giorno' : 'Avversario', elo: g.botElo };
  const botColor = g.color === 'w' ? 'b' : 'w';
  return `
  <div class="play">
    <div class="board-wrap">
      <div class="player-strip"><div class="avatar">${pieceImg('K', botColor)}</div>
        <div class="who"><b>${esc(opp.name)} <span class="muted num">${opp.elo}</span></b><span class="cap" data-cap="${g.color}"></span></div>
        <span class="thinking" data-thinking ${g.thinking ? '' : 'hidden'} aria-label="Sta pensando"><i></i><i></i><i></i></span></div>
      <div id="board"></div>
      <div class="player-strip"><div class="avatar">${pieceImg(myAvatar(), g.color)}</div>
        <div class="who"><b>${esc(myName())} <span class="muted num">${myElo()}</span></b><span class="cap" data-cap="${botColor}"></span></div></div>
    </div>
    <aside class="side">
      <section class="card stack">
        <div class="row between"><h2>${g.mode === 'daily' ? esc(g.daily.title) : g.mode === 'free' ? 'Partita libera' : 'Partita classificata'}</h2><span class="pill" data-status></span></div>
        ${g.mode === 'daily' ? `<p class="small muted">${esc(g.daily.hint)}</p>` : ''}
        <div class="moves" data-moves aria-label="Mosse"></div>
        <div class="actions">
          ${g.mode === 'free' ? '<button class="btn" data-act="undo"><svg><use href="#i-undo"/></svg>Annulla</button><button class="btn" data-act="hint"><svg><use href="#i-bulb"/></svg>Suggerimento</button>' : ''}
          <button class="btn" data-act="flip" aria-label="Gira la scacchiera"><svg><use href="#i-flip"/></svg>Gira</button>
          <button class="btn btn-danger" data-act="resign"><svg><use href="#i-flag"/></svg>${g.mode === 'free' ? 'Chiudi' : 'Abbandona'}</button>
        </div>
      </section>
    </aside>
  </div>`;
}

function recentHtml() {
  const list = myGames().slice(0, 5);
  if (!list.length) return '';
  return `<section class="card" data-mt><h2>Ultime partite</h2><ul class="list">${list.map((x) => `
    <li><span class="pos">${x.result === 'win' ? '<span class="pill ok">V</span>' : x.result === 'draw' ? '<span class="pill">P</span>' : '<span class="pill bad">S</span>'}</span>
    <span class="avatar">${pieceImg('K', x.color === 'w' ? 'b' : 'w')}</span>
    <span class="nm">${esc(x.opening || (x.kind === 'daily' ? 'Sfida del giorno' : 'Partita'))}<br><span class="tiny muted">avversario ${x.botElo}${x.accuracy != null ? ` · precisione ${x.accuracy}%` : ''}</span></span>
    <span class="val ${x.eloAfter > x.eloBefore ? 'up' : ''}">${x.eloAfter - x.eloBefore > 0 ? '+' : ''}${x.eloAfter - x.eloBefore}</span></li>`).join('')}</ul></section>`;
}

afterRender.play = () => {
  
  
  if (!S.game) return;
  const g = S.game;
  board = new Board($('#board'), {
    onMove: (m) => userMove(m),
    canMove: () => !g.over && !g.thinking && g.chess.turn() === g.color,
  });
  board.setOrientation(g.flipped ? (g.color === 'w' ? 'b' : 'w') : g.color);
  board.setPosition(g.chess, g.last);
  updateSide();
};

function captured(chess, color) {
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const now = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const row of chess.board()) for (const s of row) if (s && s.color === color && s.type !== 'k') now[s.type]++;
  return Object.entries(start).map(([t, n]) => Math.max(0, n - now[t])).reduce((acc, n, i) => acc + ['p', 'n', 'b', 'r', 'q'][i].repeat(n), '');
}
const SYM = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' };

function updateSide() {
  const g = S.game; if (!g || S.view !== 'play') return;
  const hist = g.chess.history();
  const offset = g.startTurn === 'b' ? 1 : 0;
  const cells = [];
  const all = offset ? ['…', ...hist] : hist;
  const startNo = Number(g.startFen.split(' ')[5] || 1);
  for (let i = 0; i < all.length; i += 2) {
    cells.push(`<span class="n">${startNo + i / 2}.</span><span${i === all.length - 1 ? ' class="cur"' : ''}>${esc(all[i])}</span><span${i + 1 === all.length - 1 ? ' class="cur"' : ''}>${esc(all[i + 1] || '')}</span>`);
  }
  const mv = $('[data-moves]'); if (mv) { mv.innerHTML = cells.join(''); mv.scrollTop = mv.scrollHeight; }
  document.querySelectorAll('[data-cap]').forEach((el) => { el.textContent = captured(g.chess, el.dataset.cap).split('').map((t) => SYM[t]).join(''); });
  const st = $('[data-status]');
  if (st) st.textContent = g.over ? 'Finita' : g.thinking ? 'Tocca all’avversario' : g.chess.turn() === g.color ? 'Tocca a te' : 'Tocca all’avversario';
  const th = $('[data-thinking]'); if (th) th.hidden = !g.thinking;
}

function newGame({ mode, color, fen, botElo, daily }) {
  const chess = new Chess(fen || undefined);
  const col = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
  const weak = mode !== 'daily' ? weakestOpening(S.weak) : null;
  S.review = null;
  S.game = {
    mode, color: col, chess, startFen: chess.fen(), startTurn: chess.turn(), botElo, daily,
    over: false, thinking: false, last: null, flipped: false, hints: 0,
    forced: weak && col === 'b' ? openingLine(weak) : null, // il bot col bianco ti porta nell'apertura dove soffri di più
  };
  engine.start().catch(() => toast('Il motore non si è avviato. Ricarica la pagina.'));
  go('play');
  if (chess.turn() !== col) botTurn();
}

async function userMove({ from, to, promotion }) {
  const g = S.game; if (!g || g.over) return;
  let mv;
  try { mv = g.chess.move({ from, to, promotion }); } catch { return; }
  afterMove(mv);
  if (!checkEnd()) botTurn();
}

function afterMove(mv, animate = true) {
  const g = S.game;
  g.last = { from: mv.from, to: mv.to };
  if (S.view === 'play' && board) board.setPosition(g.chess, g.last, animate ? mv.from : null);
  sound(g.chess.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
  announce(`${mv.color === g.color ? 'Tu' : 'Avversario'}: ${mv.san}`);
  updateSide();
}

async function botTurn() {
  const g = S.game; if (!g || g.over) return;
  g.thinking = true; updateSide();
  const t0 = performance.now();
  let uci = null;
  const hist = g.chess.history();
  if (g.forced && hist.length < g.forced.length && hist.every((m, i) => m === g.forced[i])) {
    const want = g.forced[hist.length];
    try { const test = new Chess(g.chess.fen()); const m = test.move(want); uci = m.from + m.to + (m.promotion || ''); } catch { uci = null; }
  }
  try {
    if (!uci) uci = await humanMove(engine, g.chess.fen(), g.botElo);
  } catch {
    toast('Il motore non risponde. Ricarica la pagina.');
  }
  // Tempo di riflessione umano: più lungo nelle posizioni complicate
  const legal = g.chess.moves().length;
  const wait = Math.min(2600, 350 + legal * 22 + Math.random() * 700) - (performance.now() - t0);
  if (wait > 0) await sleep(wait);
  if (S.game !== g || g.over || !uci) return;
  g.thinking = false;
  const mv = g.chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
  afterMove(mv);
  checkEnd();
}

function checkEnd() {
  const g = S.game; const c = g.chess;
  if (!c.isGameOver()) return false;
  let result = 'draw'; let why = 'Patta';
  if (c.isCheckmate()) { result = c.turn() === g.color ? 'loss' : 'win'; why = 'Scacco matto'; }
  else if (c.isStalemate()) why = 'Stallo';
  else if (c.isThreefoldRepetition()) why = 'Ripetizione di posizione';
  else if (c.isInsufficientMaterial()) why = 'Materiale insufficiente';
  finish(result, why);
  return true;
}

async function finish(result, why) {
  const g = S.game; if (g.over) return;
  g.over = true; g.thinking = false;
  sound('end');
  updateSide();
  const sans = g.chess.history();
  const opening = g.mode === 'daily' ? g.daily.title : openingName(new Chess().fen() === g.startFen ? sans : []);
  const label = result === 'win' ? 'Hai vinto' : result === 'loss' ? 'Hai perso' : 'Patta';
  S.review = { result, why, label, opening, mode: g.mode, loading: true, progress: 0, sans, startFen: g.startFen, color: g.color, botElo: g.botElo };
  // Revisione con il motore
  let review = null;
  if (sans.length >= 2) {
    try {
      review = await reviewGame(engine, g.startFen, sans, g.color, (p) => {
        S.review.progress = p;
        const bar = $('[data-rprog]'); if (bar) bar.style.width = Math.round(p * 100) + '%';
      }, sans.length > 80 ? 8 : 10);
    } catch { review = null; }
  }
  Object.assign(S.review, { loading: false, accuracy: review ? review.accuracy : null, key: review ? review.key : [], evals: review ? review.evals : [] });
  if (review && g.mode !== 'free') S.weak = updateWeakness(S.weak, review, opening, result);
  if (g.mode === 'daily' && result === 'win') S.flags.dailyWin = true;
  if (review && review.accuracy >= 90 && sans.length >= 30) S.flags.acc90 = true;
  await record(g, result, opening, review);
  saveLocal();
  S.game = null;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function record(g, result, opening, review) {
  const pgnGame = g.chess;
  if (result === 'loss' && !pgnGame.isCheckmate()) pgnGame.setHeader('Termination', 'resign');
  const entry = {
    kind: g.mode === 'daily' ? 'daily' : 'bot', result, color: g.color, botElo: g.botElo,
    accuracy: review ? review.accuracy : null, opening, plies: pgnGame.history().length,
    createdAt: new Date().toISOString(),
  };
  const before = myElo();
  if (g.mode === 'free') { S.review.delta = null; return; }
  if (S.player) {
    try {
      const r = await api.saveGame({ ...entry, pgn: pgnGame.pgn() });
      S.review.delta = r.delta;
      S.player = r.player;
      await loadMe();
    } catch (e) {
      S.review.delta = null;
      toast(e.message);
    }
    return;
  }
  // Senza account: livello salvato solo su questo dispositivo
  const rated = g.mode === 'rated' && !(entry.plies < 6 && result !== 'win');
  const after = rated ? eloUpdate(before, g.botElo, result === 'win' ? 1 : result === 'draw' ? 0.5 : 0, S.local.games.length) : before;
  S.local.elo = after;
  S.local.games.unshift({ ...entry, eloBefore: before, eloAfter: after });
  S.local.games = S.local.games.slice(0, 30);
  S.review.delta = after - before;
}

function reviewHtml() {
  const r = S.review;
  const d = r.delta;
  return `<section class="card stack" aria-live="polite" data-mt>
    <div class="result-head"><div><h2>${esc(r.label)}</h2><p class="muted small">${esc(r.why)} · ${esc(r.opening)}</p></div>
      ${d != null ? `<span class="delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : ''}${d}</span>` : r.mode === 'free' ? '<span class="pill">Non classificata</span>' : ''}</div>
    ${r.loading ? `<p class="small muted">Sto rivedendo la partita…</p><div class="progress"><i data-rprog></i></div>` : `
      ${r.accuracy != null ? `<div class="stack"><div class="row between small"><span>Precisione</span><b class="num">${r.accuracy}%</b></div><div class="meter"><i data-w="${r.accuracy}"></i></div></div>` : ''}
      ${r.evals && r.evals.length > 4 ? evalBar(r.evals, r.color) : ''}
      <div><h3>Momenti chiave</h3>
      ${r.key && r.key.length ? r.key.map((m) => `<button class="moment" data-act="showMoment" data-ply="${m.ply}">
          <span class="tag ${m.kind}">${KIND[m.kind]}</span>
          <span><b>${Math.floor(m.ply / 2) + 1}${m.ply % 2 ? '…' : '.'} ${esc(m.san)}</b><br><span class="small">${esc(m.text)}</span></span></button>`).join('')
        : '<p class="small muted">Nessun errore importante. Ottima partita.</p>'}</div>
      <div class="actions"><button class="btn btn-primary" data-act="again">Gioca ancora</button>
      ${r.key && r.key.length ? '<button class="btn" data-nav="train">Allena questi errori</button>' : ''}
      <button class="btn" data-act="shareResult"><svg><use href="#i-share"/></svg>Condividi</button></div>`}
  </section>`;
}

function evalBar(evals, color) {
  const sign = color === 'w' ? 1 : -1;
  const pts = evals.map((e) => Math.max(-600, Math.min(600, sign * e)));
  return `<div aria-label="Andamento della partita" role="img"><div class="row between tiny muted"><span>Andamento</span><span>sopra la linea sei in vantaggio</span></div>
    <div class="evalbar">${pts.map((p) => `<i data-h="${Math.round(((p + 600) / 1200) * 100)}"></i>`).join('')}</div></div>`;
}
const _ap = afterRender.play;
afterRender.play = () => {
  _ap();
  document.querySelectorAll('[data-w]').forEach((i) => { i.style.width = i.dataset.w + '%'; });
  document.querySelectorAll('[data-h]').forEach((i) => { i.style.height = Math.max(2, i.dataset.h) + '%'; });
};


/* ---------- Partite tra membri ---------- */
const REASONS = { checkmate: 'Scacco matto', resign: 'Abbandono', timeout: 'Avversario inattivo', stalemate: 'Stallo', repetition: 'Ripetizione di posizione', material: 'Materiale insufficiente', fifty: 'Regola delle 50 mosse' };
const opponentOf = (m) => (m.myColor === 'w' ? m.black : m.white);

function friendsHtml() {
  if (!S.player) {
    return `<section class="card stack" data-mt><div class="row between"><h2>Sfida un amico</h2><span class="pill coral">Nuovo</span></div>
      <p class="small muted">Gioca contro chi vuoi con un link: ognuno muove dal suo telefono, quando vuole. Il server controlla ogni mossa.</p>
      <button class="btn" data-nav="profile">Crea il profilo per sfidare gli amici</button></section>`;
  }
  const list = S.matches || [];
  const rows = list.map((m) => {
    const o = opponentOf(m);
    const myTurn = m.status === 'active' && m.turn === m.myColor;
    const label = m.status === 'open' ? 'In attesa dell’amico' : m.status === 'over' ? (m.result === '1/2-1/2' ? 'Patta' : (m.result === '1-0') === (m.myColor === 'w') ? 'Hai vinto' : 'Hai perso') : myTurn ? 'Tocca a te' : 'Tocca all’avversario';
    return `<li><span class="pos">${myTurn ? '<span class="pill coral">!</span>' : ''}</span><span class="avatar">${pieceImg(esc(o ? o.avatar : 'N'), m.myColor === 'w' ? 'b' : 'w')}</span>
      <span class="nm">${o ? esc(o.nick) : 'Invito ' + esc(m.code)}<br><span class="tiny muted">${label} · ${Math.ceil(m.plies / 2)} mosse</span></span>
      <button class="btn" data-act="matchOpen" data-id="${m.id}">${myTurn ? 'Gioca' : 'Apri'}</button></li>`;
  }).join('');
  return `<section class="card stack" data-mt><div class="row between"><h2>Sfida un amico</h2><span class="pill coral">Nuovo</span></div>
    <p class="small muted">Crea un invito e mandalo su WhatsApp: ognuno muove dal suo telefono, anche in momenti diversi. Il server controlla ogni mossa e aggiorna il livello di entrambi.</p>
    <div class="actions"><button class="btn btn-primary" data-act="matchCreate">Crea un invito</button></div>
    <div class="row"><input id="mcode" class="input" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Codice invito"><button class="btn" data-act="matchJoin">Entra</button></div>
    ${rows ? `<ul class="list">${rows}</ul>` : ''}</section>`;
}

function matchHtml() {
  const M = S.match; const m = M.data;
  const me = { nick: S.player.nick, elo: S.player.elo, avatar: S.player.avatar };
  const o = opponentOf(m);
  const oc = m.myColor === 'w' ? 'b' : 'w';
  const myTurn = m.status === 'active' && M.chess.turn() === m.myColor;
  const status = m.status === 'open' ? 'In attesa' : m.status === 'over' ? 'Finita' : myTurn ? 'Tocca a te' : 'Tocca all’avversario';
  const res = m.status === 'over' ? (m.result === '1/2-1/2' ? 'Patta' : (m.result === '1-0') === (m.myColor === 'w') ? 'Hai vinto' : 'Hai perso') : '';
  return `<div class="play">
    <div class="board-wrap">
      <div class="player-strip"><div class="avatar">${pieceImg(esc(o ? o.avatar : 'N'), oc)}</div><div class="who"><b>${o ? esc(o.nick) + ` <span class="muted num">${o.elo}</span>` : 'In attesa dell’amico'}</b><span class="cap" data-cap="${m.myColor}"></span></div>
        ${m.status === 'active' && !myTurn ? '<span class="thinking" aria-label="In attesa della mossa"><i></i><i></i><i></i></span>' : ''}</div>
      <div id="board"></div>
      <div class="player-strip"><div class="avatar">${pieceImg(esc(me.avatar), m.myColor)}</div><div class="who"><b>${esc(me.nick)} <span class="muted num">${me.elo}</span></b><span class="cap" data-cap="${oc}"></span></div></div>
    </div>
    <aside class="side"><section class="card stack">
      <div class="row between"><h2>Partita con un amico</h2><span class="pill${myTurn ? ' coral' : ''}">${status}</span></div>
      ${m.status === 'open' ? `<p class="small">Manda questo invito al tuo amico. La partita parte appena lo apre.</p><div class="code">${esc(m.code)}</div>
        <div class="actions"><button class="btn btn-primary" data-act="matchShare"><svg><use href="#i-share"/></svg>Invia l’invito</button><button class="btn btn-danger" data-act="matchCancel">Annulla l’invito</button></div>` : ''}
      ${m.status === 'over' ? `<div class="feedback ${res === 'Hai vinto' ? 'good' : res === 'Patta' ? 'mid' : 'bad'}"><b>${res}</b>${esc(REASONS[m.reason] || '')}</div>` : ''}
      ${m.status === 'active' ? `<p class="small muted">${myTurn ? 'Fai la tua mossa: il tuo amico la vedrà subito.' : 'Puoi chiudere l’app: la partita resta qui e la ritrovi in Gioca.'}</p>` : ''}
      <div class="moves" data-moves aria-label="Mosse"></div>
      <div class="actions">
        <button class="btn" data-act="matchClose"><svg><use href="#i-prev"/></svg>Tutte le partite</button>
        <button class="btn" data-act="flip" aria-label="Gira la scacchiera"><svg><use href="#i-flip"/></svg>Gira</button>
        ${m.status === 'active' ? '<button class="btn btn-danger" data-act="matchResign"><svg><use href="#i-flag"/></svg>Abbandona</button>' : ''}
        ${m.canClaim ? '<button class="btn" data-act="matchClaim">Chiedi la vittoria</button>' : ''}
      </div>
    </section></aside></div>`;
}

function matchSide() {
  const M = S.match; if (!M || S.view !== 'play' || S.game) return;
  const hist = M.chess.history();
  const cells = [];
  for (let i = 0; i < hist.length; i += 2) cells.push(`<span class="n">${i / 2 + 1}.</span><span${i === hist.length - 1 ? ' class="cur"' : ''}>${esc(hist[i])}</span><span${i + 1 === hist.length - 1 ? ' class="cur"' : ''}>${esc(hist[i + 1] || '')}</span>`);
  const mv = $('[data-moves]'); if (mv) { mv.innerHTML = cells.join(''); mv.scrollTop = mv.scrollHeight; }
  document.querySelectorAll('[data-cap]').forEach((el) => { el.textContent = captured(M.chess, el.dataset.cap).split('').map((t) => SYM[t]).join(''); });
}

function matchSet(data) {
  const prev = S.match && S.match.data ? S.match.data.plies + S.match.data.status : '';
  const chess = new Chess(); if (data.pgn) chess.loadPgn(data.pgn);
  const h = chess.history({ verbose: true }).slice(-1)[0];
  S.match = { ...(S.match || {}), data, chess, last: h ? { from: h.from, to: h.to } : null };
  return data.plies + data.status !== prev;
}

function renderMatch(animate = false) {
  if (S.view !== 'play' || S.game || !S.match) return;
  render();
  if (animate && S.match.last) board.setPosition(S.match.chess, S.match.last, S.match.last.from);
}

function matchPoll() {
  clearTimeout(S.matchTimer);
  const M = S.match;
  if (!M || M.data.status === 'over') return;
  // continua a controllare anche se la scacchiera è già finita ma il server non ha ancora chiuso la partita
  const waiting = M.data.status === 'open' || M.chess.turn() !== M.data.myColor || M.chess.isGameOver();
  if (!waiting) return;
  S.matchTimer = setTimeout(async () => {
    if (!S.match || S.match.data.id !== M.data.id) return;
    if (document.visibilityState === 'visible' && S.view === 'play') {
      try {
        const r = await api.match(M.data.id);
        const moved = r.match.plies !== M.data.plies;
        if (matchSet(r.match)) { if (moved) sound('move'); renderMatch(moved); if (r.match.status === 'over') { await loadMe(); renderMatch(); } }
      } catch { /* rete assente: riprovo */ }
    }
    matchPoll();
  }, 2500);
}

async function matchUserMove({ from, to, promotion }) {
  const M = S.match; const m = M.data;
  if (m.status !== 'active' || M.chess.turn() !== m.myColor) return;
  let mv;
  try { mv = M.chess.move({ from, to, promotion }); } catch { return; }
  M.last = { from: mv.from, to: mv.to };
  board.setPosition(M.chess, M.last, mv.from); sound(M.chess.inCheck() ? 'check' : mv.captured ? 'capture' : 'move'); matchSide();
  try {
    const r = await api.matchMove(m.id, { from, to, promotion, ply: m.plies });
    matchSet(r.match);
    if (r.match.status === 'over') { sound('end'); await loadMe(); }
    renderMatch(); matchPoll();
  } catch (e) {
    toast(e.message);
    try { const r = await api.match(m.id); matchSet(r.match); } catch { /* niente */ }
    renderMatch(); matchPoll();
  }
}

const _apPlay = afterRender.play;
afterRender.play = () => {
  if (!S.game && S.match) {
    const M = S.match;
    board = new Board($('#board'), {
      onMove: (mv) => matchUserMove(mv),
      canMove: () => M.data.status === 'active' && M.chess.turn() === M.data.myColor,
    });
    board.setOrientation(M.flipped ? (M.data.myColor === 'w' ? 'b' : 'w') : M.data.myColor);
    board.setPosition(M.chess, M.last);
    matchSide(); matchPoll();
    return;
  }
  _apPlay();
  if (!S.game && S.player) refreshMatches();
};

let matchesLoading = false;
async function refreshMatches() {
  if (matchesLoading) return; matchesLoading = true;
  try {
    const r = await api.matches();
    const changed = JSON.stringify(r.matches.map((m) => [m.id, m.plies, m.status])) !== JSON.stringify((S.matches || []).map((m) => [m.id, m.plies, m.status]));
    S.matches = r.matches;
    if (changed && S.view === 'play' && !S.game && !S.match) { const keep = $('#mcode') ? $('#mcode').value : ''; render(); if ($('#mcode')) $('#mcode').value = keep; }
  } catch { /* offline */ } finally { matchesLoading = false; }
}

async function openMatch(id) {
  try { const r = await api.match(id); S.match = null; matchSet(r.match); go('play'); } catch (e) { toast(e.message); }
}

async function joinCode(code) {
  try { const r = await api.matchJoin(code); S.match = null; matchSet(r.match); go('play'); toast('Partita iniziata. In bocca al lupo!'); }
  catch (e) { toast(e.message); }
}

Object.assign(ACTIONS_EXTRA, {
  matchCreate: async (b) => {
    b.disabled = true;
    try { const r = await api.matchCreate(S.setup && S.setup.color !== 'random' ? S.setup.color : 'random'); S.match = null; matchSet(r.match); go('play'); }
    catch (e) { toast(e.message); b.disabled = false; }
  },
  matchJoin: () => {
    const code = ($('#mcode').value || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) { toast('Il codice ha 6 caratteri.'); return; }
    joinCode(code);
  },
  matchOpen: (b) => openMatch(b.dataset.id),
  matchClose: () => { clearTimeout(S.matchTimer); S.match = null; render(); },
  matchShare: () => share(`${S.player.nick} ti sfida a scacchi su Scacco Matto. Apri il link per giocare (codice ${S.match.data.code}):`, SITE + '#sfida=' + S.match.data.code),
  matchCancel: async () => {
    if (!(await confirmSheet('Annullare l’invito?', 'Il link non funzionerà più.', 'Annulla l’invito', true))) return;
    try { await api.matchCancel(S.match.data.id); S.match = null; S.matches = null; render(); } catch (e) { toast(e.message); }
  },
  matchResign: async () => {
    if (!(await confirmSheet('Vuoi abbandonare?', 'La partita conta come persa e il tuo amico vince.', 'Abbandona', true))) return;
    try { const r = await api.matchResign(S.match.data.id); matchSet(r.match); await loadMe(); renderMatch(); } catch (e) { toast(e.message); }
  },
  matchClaim: async () => {
    try { const r = await api.matchClaim(S.match.data.id); matchSet(r.match); await loadMe(); renderMatch(); } catch (e) { toast(e.message); }
  },
});

/* ---------- Allenati ---------- */
function viewTrain() {
  const w = S.weak;
  const puzzles = w ? w.puzzles.filter((p) => p.solved < 2) : [];
  if (S.puzzle) return puzzleHtml();
  const total = w ? PHASES.reduce((a, p) => a + (w.phases[p] || 0), 0) : 0;
  const motifs = w ? Object.entries(w.motifs).sort((a, b) => b[1] - a[1]).slice(0, 4) : [];
  const opens = w ? Object.entries(w.openings).filter(([, o]) => o.n >= 2).sort((a, b) => a[1].score / a[1].n - b[1].score / b[1].n).slice(0, 3) : [];
  return `
  <div class="view-head"><div><h1>Allenati</h1><p class="muted">Esercizi creati dai tuoi errori: rigioca le posizioni dove hai sbagliato.</p></div></div>
  <div class="grid2">
    <section class="card stack"><h2>Esercizi dalle tue partite</h2>
      ${puzzles.length ? `<p><span class="num stat-inline">${puzzles.length}</span> <span class="muted">posizioni da rivedere</span></p>
        <button class="btn btn-primary btn-block" data-act="puzzle">Inizia l’allenamento</button>`
        : '<p class="muted small">Gioca qualche partita classificata: ogni errore diventa un esercizio.</p><button class="btn btn-primary" data-nav="play">Gioca una partita</button>'}
      <p class="tiny muted">Esercizi risolti: ${S.flags.solved || 0}</p>
    </section>
    <section class="card stack"><h2>Dove sbagli di più</h2>
      ${total ? `<div class="bars">${PHASES.map((p) => { const v = w.phases[p] || 0; const pct = Math.round((v / total) * 100); return `<div class="bar-row"><span class="cap1">${p[0].toUpperCase() + p.slice(1)}</span><div class="meter"><i data-w="${pct}"></i></div><span class="num small">${pct}%</span></div>`; }).join('')}</div>
        ${motifs.length ? `<div><h3>Errori ricorrenti</h3><div class="row wrap">${motifs.map(([m, n]) => `<span class="pill">${esc(m)} · ${n}</span>`).join('')}</div></div>` : ''}`
        : '<p class="muted small">Qui vedrai in quale fase della partita perdi più punti.</p>'}
    </section>
  </div>
  ${opens.length ? `<section class="card stack" data-mt><h2>Le tue aperture</h2><ul class="list">${opens.map(([n, o]) => `<li><span class="pos">${o.n}</span><span class="avatar">${pieceImg('P')}</span><span class="nm">${esc(n)}</span><span class="val">${Math.round((o.score / o.n) * 100)}%</span></li>`).join('')}</ul>
    <p class="tiny muted">Percentuale di punti fatti. Quando giochi col nero, l’avversario ti porta spesso nell’apertura dove fai meno punti.</p></section>` : ''}`;
}
afterRender.train = () => {
  document.querySelectorAll('[data-w]').forEach((i) => { i.style.width = i.dataset.w + '%'; });
  
  if (!S.puzzle) return;
  const p = S.puzzle;
  const chess = new Chess(p.item.fen);
  board = new Board($('#board'), { onMove: (m) => puzzleMove(m), canMove: () => !p.done });
  board.setOrientation(chess.turn());
  board.setPosition(chess);
  if (p.done && p.ok === false) board.showHint(p.item.best);
};

function puzzleHtml() {
  const p = S.puzzle; const it = p.item;
  const turn = new Chess(it.fen).turn() === 'w' ? 'Muove il bianco' : 'Muove il nero';
  return `<div class="play">
    <div class="board-wrap"><div class="player-strip"><div class="who"><b>${turn}</b><span class="cap">Trova la mossa migliore · ${esc(it.phase)}</span></div></div><div id="board"></div></div>
    <aside class="side"><section class="card stack">
      <div class="row between"><h2>Esercizio ${p.index + 1} di ${p.total}</h2><button class="btn btn-ghost" data-act="puzzleClose">Chiudi</button></div>
      ${p.done ? (p.ok ? `<p class="pill ok">Esatto</p><p class="small">${esc(it.bestSan)} è la mossa migliore.</p>` : `<p class="pill bad">Non è la migliore</p><p class="small">${esc(it.text || '')}</p><p class="small">Mossa migliore: <b>${esc(it.bestSan)}</b> (evidenziata).</p>`)
        : `<p class="small muted">${p.checking ? 'Controllo la mossa…' : 'In partita qui hai sbagliato. Quale mossa avresti dovuto giocare?'}</p>`}
      <div class="actions">${p.done ? '<button class="btn btn-primary" data-act="puzzleNext">Prossimo esercizio</button>' : '<button class="btn" data-act="puzzleReveal">Mostra la soluzione</button>'}</div>
    </section></aside></div>`;
}

async function puzzleMove({ from, to, promotion }) {
  const p = S.puzzle; if (p.done) return;
  const it = p.item;
  const chess = new Chess(it.fen);
  const mv = chess.move({ from, to, promotion });
  board.setPosition(chess, { from, to }, from);
  sound('move');
  let ok = from + to === it.best.slice(0, 4);
  if (!ok) {
    // Accetta anche un'altra mossa quasi equivalente
    p.checking = true; render(); board.setPosition(chess, { from, to });
    try {
      const [b] = await engine.analyse(it.fen, { depth: 11 });
      const [a] = await engine.analyse(chess.fen(), { depth: 11 });
      ok = !!(a && b) && -a.cp >= b.cp - 40 && !mv.san.includes('=') ;
    } catch { ok = false; }
    p.checking = false;
  }
  p.done = true; p.ok = ok;
  if (ok) { it.solved++; S.flags.solved = (S.flags.solved || 0) + 1; }
  saveLocal();
  render();
}


/* ---------- Leggende ---------- */
function legendSans(g) { const c = new Chess(); c.loadPgn(g.pgn); return c.history(); }
const sideName = (g) => (g.side === 'w' ? g.white : g.black);
function legendBest(id) { return (S.flags.legends || {})[id]; }

function viewLegends() {
  const L = S.legend;
  if (!L) {
    return `<div class="view-head"><div><h1>Leggende</h1><p class="muted">Le partite più famose della storia. Guardale mossa per mossa o prova a giocarle al posto del campione.</p></div></div>
    <div class="legend-grid">${LEGENDS.map((g) => { const b = legendBest(g.id); return `<button class="lg-card" data-act="legendOpen" data-id="${g.id}">
      <span class="lg-meta">${esc(g.place)} · ${g.year}</span><h2>${esc(g.name)}</h2>
      <span class="lg-vs">${esc(g.white)} – ${esc(g.black)}</span>
      <span class="small muted">${esc(g.story)}</span>
      <span class="lg-foot"><span class="pill">${esc(g.level)}</span><span class="pill coral">${g.result === '1-0' ? 'Vince il bianco' : 'Vince il nero'}</span>${b != null ? `<span class="pill ok">Record ${b}%</span>` : ''}</span></button>`; }).join('')}</div>`;
  }
  const g = L.g;
  const total = L.sans.length;
  const head = `<div class="row between wrap lg-head"><button class="btn btn-ghost lg-back" data-act="legendBack" aria-label="Tutte le partite"><svg><use href="#i-prev"/></svg><span>Tutte le partite</span></button>
    <div class="seg" role="group" aria-label="Modalità"><button type="button" data-act="legendMode" data-v="watch" aria-pressed="${L.mode === 'watch'}">Guarda</button><button type="button" data-act="legendMode" data-v="play" aria-pressed="${L.mode === 'play'}">Gioca come ${esc(g.short)}</button></div></div>`;
  const strip = (color) => `<div class="player-strip"><div class="avatar">${pieceImg('K', color)}</div><div class="who"><b>${esc(color === 'w' ? g.white : g.black)}</b><span class="cap">${color === g.side ? 'vincitore' : ''}</span></div></div>`;
  const opp = g.side === 'w' ? 'b' : 'w';
  let side;
  if (L.mode === 'watch') {
    const note = g.notes[L.ply];
    side = `<section class="card stack"><div class="lg-title"><span class="lg-meta">${esc(g.place)} · ${g.year}</span><h2>${esc(g.name)}</h2></div>
      <div class="player-ctrl"><button class="btn" data-act="lgFirst" aria-label="Inizio"><svg><use href="#i-first"/></svg></button><button class="btn" data-act="lgPrev" aria-label="Indietro"><svg><use href="#i-prev"/></svg></button>
        <button class="btn btn-primary" data-act="lgAuto" aria-label="${L.auto ? 'Pausa' : 'Riproduci'}"><svg><use href="#${L.auto ? 'i-pause' : 'i-playb'}"/></svg></button>
        <button class="btn" data-act="lgNext" aria-label="Avanti"><svg><use href="#i-next"/></svg></button><button class="btn" data-act="lgLast" aria-label="Fine"><svg><use href="#i-last"/></svg></button></div>
      <div class="note" aria-live="polite">${note ? `<b>${Math.ceil(L.ply / 2)}${L.ply % 2 ? '.' : '…'} ${esc(L.sans[L.ply - 1])}</b>${esc(note)}` : L.ply === 0 ? esc(g.story) : L.ply === total ? '' : '<span class="muted">Premi avanti per vedere la mossa successiva.</span>'}${L.ply === total ? `<b class="mt">Fine della partita · ${g.result}</b>${g.result === '1-0' ? 'Vince il bianco.' : 'Vince il nero.'}` : ''}</div>
      <div class="row between tiny muted"><span>Mossa ${Math.ceil(L.ply / 2)} di ${Math.ceil(total / 2)}</span><span>${Object.keys(g.notes).length} momenti commentati</span></div>
      <div class="moves" data-lgmoves>${movesHtml(L.sans, L.ply)}</div></section>`;
  } else {
    const mine = L.sans.filter((_, i) => (i % 2 === 0 ? 'w' : 'b') === g.side).length;
    const max = mine * 3;
    const pct = max ? Math.round((L.score / max) * 100) : 0;
    const done = L.ply >= total;
    const f = L.feedback;
    side = `<section class="card stack"><div class="row between"><div><span class="lg-meta">Sei ${esc(sideName(g))}</span><h2>${esc(g.name)}</h2></div><div class="stat"><span class="score-big num">${L.score}</span><span class="tiny muted">su ${max} punti</span></div></div>
      ${done ? `<div class="feedback good"><b>Partita completata: ${pct}%</b>${pct >= 70 ? 'Hai pensato come un campione.' : pct >= 40 ? 'Buona lettura della partita: rigiocala per migliorare.' : 'Le idee dei campioni sono difficili da indovinare: guardala con i commenti e riprova.'}</div>
        <div class="actions"><button class="btn btn-primary" data-act="legendMode" data-v="play">Riprova</button><button class="btn" data-act="legendMode" data-v="watch">Guarda con i commenti</button><button class="btn" data-act="legendShare"><svg><use href="#i-share"/></svg>Condividi</button></div>`
      : `${f ? `<div class="feedback ${f.cls}" aria-live="polite"><b>${esc(f.title)}</b>${esc(f.text)}</div>` : `<div class="feedback mid"><b>${L.thinking ? 'Controllo la tua mossa…' : 'Tocca a te'}</b>Quale mossa ha giocato ${esc(sideName(g))}? Mossa del campione 3 punti, alternativa equivalente 2.</div>`}
        <div class="actions"><button class="btn" data-act="lgHint"${L.hinted || L.thinking ? ' disabled' : ''}><svg><use href="#i-bulb"/></svg>Quale pezzo? (−1)</button><button class="btn" data-act="lgSkip"${L.thinking ? ' disabled' : ''}>Mostra la mossa</button></div>`}
      <div class="row between tiny muted"><span>Mossa ${Math.ceil(Math.max(1, L.ply) / 2)} di ${Math.ceil(total / 2)}</span><span>${L.right} indovinate</span></div>
      <div class="moves" data-lgmoves>${movesHtml(L.sans, L.ply, false)}</div></section>`;
  }
  return `${head}<div class="play" data-mt><div class="board-wrap">${strip(opp)}<div id="board"></div>${strip(g.side)}</div><aside class="side">${side}</aside></div>`;
}

function movesHtml(sans, ply, clickable = true) {
  const out = [];
  for (let i = 0; i < Math.min(sans.length, clickable ? sans.length : ply); i += 2) {
    const a = (j) => j < (clickable ? sans.length : ply) ? `<span${clickable ? ` data-act="lgGo" data-ply="${j + 1}"` : ''}${j === ply - 1 ? ' class="cur"' : ''}>${esc(sans[j] || '')}</span>` : '<span></span>';
    out.push(`<span class="n">${i / 2 + 1}.</span>${a(i)}${a(i + 1)}`);
  }
  return out.join('');
}

function legendPos(ply) {
  const c = new Chess();
  const L = S.legend; let last = null;
  for (let i = 0; i < ply; i++) { const m = c.move(L.sans[i]); last = { from: m.from, to: m.to }; }
  return { c, last };
}

afterRender.legends = () => {
  const L = S.legend; if (!L) return;
  const g = L.g;
  board = new Board($('#board'), {
    onMove: (m) => legendGuess(m),
    canMove: () => L.mode === 'play' && !L.thinking && L.ply < L.sans.length && (L.ply % 2 === 0 ? 'w' : 'b') === g.side,
  });
  board.setOrientation(g.side);
  const { c, last } = legendPos(L.ply);
  board.setPosition(c, last);
  if (L.hint) board.showHint(L.hint + L.hint);
  const mv = $('[data-lgmoves]'); const cur = mv && mv.querySelector('.cur');
  if (cur) mv.scrollTop = cur.offsetTop - mv.offsetTop - mv.clientHeight / 2;
};

function legendStep(to, animate = true) {
  const L = S.legend; const prev = L.ply;
  L.ply = Math.max(0, Math.min(L.sans.length, to));
  if (S.view !== 'legends') return;
  if (L.ply === prev + 1 && animate) {
    // aggiornamento leggero: solo scacchiera, nota e lista mosse
    const { c, last } = legendPos(L.ply);
    const m = new Chess(legendPos(prev).c.fen()).move(L.sans[prev]);
    sound(c.inCheck() ? 'check' : m.captured ? 'capture' : 'move');
    render();
    board.setPosition(c, last, last.from);
  } else render();
}

function legendAutoTick() {
  const L = S.legend;
  if (!L || !L.auto || S.view !== 'legends') return;
  if (L.ply >= L.sans.length) { L.auto = false; render(); return; }
  legendStep(L.ply + 1);
  L.timer = setTimeout(legendAutoTick, L.g.notes[L.ply] ? 2600 : 1100);
}

function legendOpponent() {
  const L = S.legend;
  if (L.ply < L.sans.length && (L.ply % 2 === 0 ? 'w' : 'b') !== L.g.side) {
    setTimeout(() => { if (S.legend === L && L.mode === 'play') { legendStep(L.ply + 1); } }, 650);
  }
}

async function legendGuess({ from, to, promotion }) {
  const L = S.legend; const g = L.g;
  const { c } = legendPos(L.ply);
  const fenBefore = c.fen();
  let mine;
  try { mine = new Chess(fenBefore).move({ from, to, promotion }); } catch { return; }
  const actual = new Chess(fenBefore).move(L.sans[L.ply]);
  const penalty = L.hinted ? 1 : 0;
  if (mine.san === actual.san) {
    L.score += 3 - penalty; L.right++;
    L.feedback = { cls: 'good', title: 'Mossa del campione', text: `${actual.san} è proprio la mossa giocata.${g.notes[L.ply + 1] ? ' ' + g.notes[L.ply + 1] : ''}` };
  } else {
    L.thinking = true; render();
    const tmp = new Chess(fenBefore); tmp.move({ from, to, promotion }); board.setPosition(tmp, { from, to }, from);
    let close = false;
    try {
      const ref = new Chess(fenBefore); ref.move(actual.san);
      const [a] = await engine.analyse(ref.fen(), { depth: 11 });
      const [b] = await engine.analyse(tmp.fen(), { depth: 11 });
      close = !!(a && b) && -b.cp >= -a.cp - 30;
    } catch { close = false; }
    L.thinking = false;
    if (close) { L.score += 2 - penalty; L.feedback = { cls: 'mid', title: 'Ottima alternativa', text: `Anche ${mine.san} va bene. ${sideName(g)} ha giocato ${actual.san}.` }; }
    else L.feedback = { cls: 'bad', title: `${sideName(g)} ha giocato ${actual.san}`, text: g.notes[L.ply + 1] || `La tua ${mine.san} era meno forte. Guarda la mossa giusta sulla scacchiera.` };
  }
  L.hinted = false; L.hint = null;
  legendStep(L.ply + 1);
  if (L.ply >= L.sans.length) legendFinish();
  else legendOpponent();
}

function legendFinish() {
  const L = S.legend;
  const mine = L.sans.filter((_, i) => (i % 2 === 0 ? 'w' : 'b') === L.g.side).length;
  const pct = Math.round((L.score / (mine * 3)) * 100);
  S.flags.legends = S.flags.legends || {};
  if (!(S.flags.legends[L.g.id] >= pct)) S.flags.legends[L.g.id] = pct;
  saveLocal(); sound('end'); render();
}

Object.assign(ACTIONS_EXTRA, {
  legendOpen: (b) => { const g = LEGENDS.find((x) => x.id === b.dataset.id); S.legend = { g, sans: legendSans(g), mode: 'watch', ply: 0, auto: false, score: 0, right: 0 }; engine.start().catch(() => {}); render(); window.scrollTo({ top: 0 }); },
  legendBack: () => { if (S.legend) clearTimeout(S.legend.timer); S.legend = null; render(); },
  legendMode: (b) => {
    const L = S.legend; clearTimeout(L.timer);
    Object.assign(L, { mode: b.dataset.v, ply: 0, auto: false, score: 0, right: 0, feedback: null, hinted: false, hint: null, thinking: false });
    render(); if (L.mode === 'play') legendOpponent();
  },
  lgFirst: () => { S.legend.auto = false; legendStep(0); },
  lgPrev: () => { S.legend.auto = false; legendStep(S.legend.ply - 1); },
  lgNext: () => { S.legend.auto = false; legendStep(S.legend.ply + 1); },
  lgLast: () => { S.legend.auto = false; legendStep(S.legend.sans.length); },
  lgGo: (b) => { S.legend.auto = false; legendStep(Number(b.dataset.ply), false); },
  lgAuto: () => { const L = S.legend; L.auto = !L.auto; clearTimeout(L.timer); if (L.auto && L.ply >= L.sans.length) L.ply = 0; render(); if (L.auto) L.timer = setTimeout(legendAutoTick, 500); },
  lgHint: () => { const L = S.legend; const { c } = legendPos(L.ply); const m = c.move(L.sans[L.ply]); L.hinted = true; L.hint = m.from; render(); },
  lgSkip: () => {
    const L = S.legend; const { c } = legendPos(L.ply); const m = c.move(L.sans[L.ply]);
    L.feedback = { cls: 'bad', title: `${sideName(L.g)} ha giocato ${m.san}`, text: L.g.notes[L.ply + 1] || 'Nessun punto per questa mossa.' };
    L.hinted = false; L.hint = null; legendStep(L.ply + 1);
    if (L.ply >= L.sans.length) legendFinish(); else legendOpponent();
  },
  legendShare: () => { const L = S.legend; share(`Ho rigiocato "${L.g.name}" al posto di ${sideName(L.g)} su Scacco Matto: ${legendBest(L.g.id)}%. Prova anche tu:`); },
});

/* ---------- Classifica ---------- */
function viewRank() {
  S.rankScope = S.rankScope || 'all';
  const tabs = [['all', 'Generale'], ['weekend', 'Weekend'], ['week', 'Settimana'], ['daily', 'Oggi']];
  return `<div class="view-head"><div><h1>Classifica</h1><p class="muted">${S.rankScope === 'week' ? 'Chi è cresciuto di più negli ultimi 7 giorni (almeno 3 partite).' : S.rankScope === 'daily' ? 'Chi ha vinto la sfida di oggi con meno mosse.' : S.rankScope === 'weekend' ? 'Torneo del weekend: ogni partita classificata di sabato e domenica vale punti. Vittoria 2, patta 1; dopo due vittorie di fila i punti raddoppiano.' : 'Il livello di tutti i membri della community.'}</p></div></div>
  <div class="seg" role="group" aria-label="Classifica">${tabs.map(([v, l]) => `<button type="button" data-act="rankScope" data-v="${v}" aria-pressed="${S.rankScope === v}">${l}</button>`).join('')}</div>
  <section class="card" data-mt data-ranklist><p class="muted small">Carico la classifica…</p></section>`;
}
afterRender.rank = async () => {
  
  const box = $('[data-ranklist]');
  const scope = S.rankScope;
  try {
    const r = await api.leaderboard(scope);
    if (S.view !== 'rank' || S.rankScope !== scope) return;
    const wk = scope === 'weekend' ? `<p class="small mt0"><span class="pill ${r.live ? 'coral' : ''}">${r.live ? 'In corso' : 'Concluso'}</span> ${r.live ? 'fino a domenica a mezzanotte' : 'Il prossimo torneo inizia sabato'} · ${new Date(r.start).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}</p>` : '';
    if (!r.rows.length) { box.innerHTML = `${wk}<div class="empty">Ancora nessuno qui. ${scope === 'daily' ? 'Gioca la sfida di oggi e apri la classifica.' : scope === 'weekend' ? 'Gioca partite classificate di sabato o domenica per entrare nel torneo.' : 'Gioca una partita classificata per comparire.'}</div>`; return; }
    box.innerHTML = `${wk}<ol class="list">${r.rows.map((x, i) => `<li class="${S.player && x.nick === S.player.nick ? 'me' : ''}">
      <span class="pos ${i < 3 ? 'top' : ''}">${i + 1}</span><span class="avatar">${pieceImg(esc(x.avatar) || 'N')}</span>
      <span class="nm">${esc(x.nick)}<br><span class="tiny muted">${scope === 'all' ? `${x.games} partite` : scope === 'week' || scope === 'weekend' ? `${x.n} partite · livello ${x.elo}${x.fire ? ' · in serie' : ''}` : `${x.result === 'win' ? 'vinta' : x.result === 'draw' ? 'patta' : 'persa'}${x.accuracy != null ? ` · precisione ${x.accuracy}%` : ''}`}</span></span>
      <span class="val">${scope === 'all' ? x.elo : scope === 'weekend' ? x.points + ' pt' : scope === 'week' ? (x.delta > 0 ? '+' : '') + x.delta : Math.ceil(x.plies / 2) + ' mosse'}</span></li>`).join('')}</ol>`;
  } catch (e) {
    box.innerHTML = `<div class="empty">${esc(e.message)}</div>`;
  }
};

/* ---------- Community ---------- */
const BADGES = [
  ['first', 'Prima partita', 'Gioca la tua prima partita', (p, f) => p.games >= 1],
  ['win', 'Prima vittoria', 'Batti l’avversario', (p) => p.wins >= 1],
  ['ten', 'Habitué', 'Gioca 10 partite', (p) => p.games >= 10],
  ['fifty', 'Di casa al circolo', 'Gioca 50 partite', (p) => p.games >= 50],
  ['streak', 'In serie', 'Vinci 3 partite di fila', (p) => p.bestStreak >= 3],
  ['e1000', 'Quota 1000', 'Raggiungi livello 1000', (p) => p.bestElo >= 1000],
  ['e1400', 'Quota 1400', 'Raggiungi livello 1400', (p) => p.bestElo >= 1400],
  ['e1800', 'Quota 1800', 'Raggiungi livello 1800', (p) => p.bestElo >= 1800],
  ['daily', 'Sfida vinta', 'Vinci una sfida del giorno', (p, f) => !!f.dailyWin],
  ['acc', 'Mano ferma', 'Precisione oltre il 90%', (p, f) => !!f.acc90],
  ['solver', 'Studioso', 'Risolvi 10 esercizi', (p, f) => (f.solved || 0) >= 10],
  ['comeback', 'Rimonta', 'Batti un avversario 150 punti sopra', () => myGames().some((g) => g.result === 'win' && g.botElo - g.eloBefore >= 150)],
];
function myStats() {
  if (S.player) return S.player;
  const g = S.local.games;
  let streak = 0; let best = 0;
  for (const x of [...g].reverse()) { streak = x.result === 'win' ? streak + 1 : 0; best = Math.max(best, streak); }
  return { games: g.length, wins: g.filter((x) => x.result === 'win').length, bestStreak: best, bestElo: Math.max(S.local.elo, ...g.map((x) => x.eloAfter)) };
}

function viewCommunity() {
  const st = myStats();
  return `<div class="view-head"><div><h1>Community</h1><p class="muted">Una sfida nuova ogni giorno, la classifica e i traguardi da raggiungere.</p></div></div>
  <div class="grid2">
    <section class="card stack" data-daily><h2>Sfida del giorno</h2><p class="muted small">Carico la sfida…</p></section>
    <section class="card stack"><h2>Il circolo oggi</h2>
      <div class="stats" data-stats><div class="stat"><span class="num">–</span><span class="tiny muted">membri</span></div><div class="stat"><span class="num">–</span><span class="tiny muted">partite in 24 ore</span></div><div class="stat"><span class="num">–</span><span class="tiny muted">alla sfida di oggi</span></div></div>
      <button class="btn btn-block" data-act="invite"><svg><use href="#i-share"/></svg>Invita un amico</button>
    </section>
  </div>
  <section class="card stack" data-mt><div class="row between"><h2>Torneo del weekend</h2><span class="pill coral">Sabato e domenica</span></div>
    <p class="small muted">Tutte le partite classificate del weekend, contro l’avversario o contro gli amici, valgono punti: vittoria 2, patta 1. Dopo due vittorie di fila sei in serie e i punti raddoppiano finché non perdi o pareggi.</p>
    <div class="actions"><button class="btn" data-act="weekendRank">Vedi la classifica del torneo</button></div></section>
  <section class="card stack" data-mt><div class="row between"><h2>Traguardi</h2><span class="muted small">${BADGES.filter((b) => b[3](st, S.flags)).length} di ${BADGES.length}</span></div>
    <div class="badges">${BADGES.map(([id, t, d, ok]) => `<div class="badge ${ok(st, S.flags) ? 'got' : ''}"><span class="ico" aria-hidden="true">${ok(st, S.flags) ? '★' : '☆'}</span><b>${t}</b><span class="tiny">${d}</span></div>`).join('')}</div>
  </section>`;
}
afterRender.community = async () => {
  
  api.stats().then((s) => {
    const el = $('[data-stats]'); if (!el) return;
    const v = el.querySelectorAll('.num'); v[0].textContent = s.members; v[1].textContent = s.games24h; v[2].textContent = s.dailyPlayers;
  }).catch(() => {});
  const box = $('[data-daily]');
  try {
    const d = await api.daily();
    S.dailyPos = d;
    if (!box || S.view !== 'community') return;
    const done = S.dailyDone;
    box.innerHTML = `<div class="row between"><h2>Sfida del giorno</h2><span class="pill">${d.color === 'w' ? 'Col bianco' : 'Col nero'}</span></div>
      <p><b>${esc(d.title)}</b></p><p class="small muted">Posizione vinta: vinci col minor numero di mosse. Per la classifica conta solo il primo tentativo.</p>
      ${done ? `<p class="pill ${done.result === 'win' ? 'ok' : ''}">Già giocata oggi · ${done.result === 'win' ? `vinta in ${Math.ceil(done.plies / 2)} mosse` : done.result === 'draw' ? 'patta' : 'persa'}</p><button class="btn" data-act="dailyPractice">Rigioca per allenarti</button>`
        : `<button class="btn btn-accent btn-block" data-act="daily">Gioca la sfida</button>${!S.player ? '<p class="tiny muted">Senza account la sfida non entra in classifica.</p>' : ''}`}`;
  } catch (e) { if (box) box.innerHTML = `<h2>Sfida del giorno</h2><p class="muted small">${esc(e.message)}</p>`; }
};

/* ---------- Profilo ---------- */
function viewProfile() {
  const p = S.player;
  const themes = `<section class="card stack" data-mt><h2>Scacchiera</h2>
    <div class="themes" role="group" aria-label="Tema della scacchiera">${THEMES.map((t) => `<button type="button" class="theme" data-act="theme" data-v="${t}" aria-pressed="${S.settings.board === t}"><span class="sw" data-sw="${t}"><i></i><i></i></span>${THEME_NAMES[t]}</button>`).join('')}</div>
    <div class="row between"><span class="row"><svg width="22" height="22" aria-hidden="true"><use href="#i-sound"/></svg>Suoni</span>
      <div class="seg" role="group" aria-label="Suoni"><button type="button" data-act="sound" data-v="1" aria-pressed="${S.settings.sound}">Sì</button><button type="button" data-act="sound" data-v="0" aria-pressed="${!S.settings.sound}">No</button></div></div>
    <div class="row between"><span>Lingua</span>
      <div class="seg" role="group" aria-label="Lingua"><button type="button" data-act="lang" data-v="it" aria-pressed="${getLang() === 'it'}">Italiano</button><button type="button" data-act="lang" data-v="en" aria-pressed="${getLang() === 'en'}">English</button></div></div>
  </section>`;
  if (!p) {
    return `<div class="view-head"><div><h1>Entra nella community</h1><p class="muted">Scegli solo un nome. Niente email, niente password, niente pubblicità.</p></div></div>
    <div class="grid2">
      <section class="card stack"><h2>Crea il tuo profilo</h2>
        <div class="field"><label for="nick">Nome in classifica</label><input id="nick" class="input" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="es. Torre_Romana"></div>
        <div class="field"><span class="small"><b>Il tuo livello di partenza</b></span>
          <div class="seg" role="group" aria-label="Livello di partenza">${[[400, 'Principiante'], [800, 'Base'], [1200, 'Club'], [1600, 'Esperto']].map(([v, l]) => `<button type="button" data-act="lvl" data-v="${v}" aria-pressed="${(S.lvl || 800) === v}">${l}</button>`).join('')}</div></div>
        <div class="field"><span class="small"><b>Simbolo</b></span><div class="avatars">${AVATARS.map((a) => `<button type="button" data-act="av" data-v="${a}" aria-pressed="${(S.av || 'N') === a}" aria-label="Simbolo ${a}">${pieceImg(a)}</button>`).join('')}</div></div>
        <label class="check"><input type="checkbox" id="consent"><span>Ho almeno 14 anni e ho letto l’<a href="privacy.html">informativa privacy</a>. Il mio nome e i risultati saranno visibili in classifica.</span></label>
        <p class="err" data-err></p>
        <button class="btn btn-primary btn-block" data-act="register">Crea il profilo</button>
      </section>
      <section class="card stack"><h2>Hai già un profilo?</h2><p class="small muted">Inserisci il codice personale che hai ricevuto quando l’hai creato.</p>
        <div class="field"><label for="code">Codice personale</label><input id="code" class="input" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-FGHJK-LMNPQ-RSTUV"></div>
        <p class="err" data-err2></p>
        <button class="btn btn-block" data-act="login">Usa questo codice</button>
      </section>
    </div>${themes}
    <p class="tiny muted" data-mt>Senza profilo il tuo livello resta solo su questo dispositivo. <a href="privacy.html">Privacy</a> · v${VERSION}</p>`;
  }
  return `<div class="view-head"><div><h1>${esc(p.nick)}</h1><p class="muted">${S.rank ? `${S.rank}° in classifica · ` : ''}membro dal ${new Date(p.createdAt).toLocaleDateString('it-IT')}</p></div></div>
  <div class="grid2">
    <section class="card stack"><div class="stats">
      <div class="stat"><span class="num">${p.elo}</span><span class="tiny muted">livello</span></div>
      <div class="stat"><span class="num">${p.bestElo}</span><span class="tiny muted">record</span></div>
      <div class="stat"><span class="num">${p.games}</span><span class="tiny muted">partite</span></div></div>
      <p class="small muted">${p.wins} vinte · ${p.draws} patte · ${p.losses} perse · serie migliore ${p.bestStreak}</p>
      <div class="field"><span class="small"><b>Simbolo</b></span><div class="avatars">${AVATARS.map((a) => `<button type="button" data-act="setAv" data-v="${a}" aria-pressed="${p.avatar === a}" aria-label="Simbolo ${a}">${pieceImg(a)}</button>`).join('')}</div></div>
    </section>
    <section class="card stack"><h2>Il tuo codice personale</h2>
      <p class="small muted">È la chiave del tuo profilo: serve per usarlo su un altro dispositivo. Conservalo, per esempio nelle Password di iPhone, e non condividerlo.</p>
      <div class="code" data-code>•••••-•••••-•••••-•••••</div>
      <div class="actions"><button class="btn" data-act="showCode">Mostra</button><button class="btn" data-act="copyCode">Copia</button></div>
    </section>
  </div>${themes}
  <section class="card stack" data-mt><h2>I tuoi dati</h2>
    <p class="small muted">Salviamo solo il nome scelto, il livello e le partite, su server in Europa. Nessuna email, nessun tracciamento.</p>
    <div class="actions"><button class="btn" data-act="export">Scarica i miei dati</button><button class="btn" data-act="logout">Esci da questo dispositivo</button><button class="btn btn-danger" data-act="delete">Elimina il profilo</button></div>
    <p class="tiny muted"><a href="privacy.html">Informativa privacy</a> · v${VERSION}</p>
  </section>`;
}
afterRender.profile = () => {
  
  document.querySelectorAll('[data-sw]').forEach((s) => {
    const probe = document.createElement('div'); probe.dataset.board = s.dataset.sw; document.body.appendChild(probe);
    const cs = getComputedStyle(probe);
    const [a, b] = s.children; a.style.background = cs.getPropertyValue('--sq-l'); b.style.background = cs.getPropertyValue('--sq-d');
    probe.remove();
  });
};

function confirmSheet(title, text, okLabel, danger = false) {
  return new Promise((resolve) => {
    const d = document.createElement('div');
    d.className = 'sheet-backdrop';
    d.innerHTML = `<div class="sheet stack" role="dialog" aria-modal="true" aria-labelledby="sh-t"><h2 id="sh-t">${esc(title)}</h2><p class="small">${esc(text)}</p>
      <div class="actions"><button class="btn" data-x="0">Annulla</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-x="1">${esc(okLabel)}</button></div></div>`;
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b || e.target === d) { d.remove(); resolve(b ? b.dataset.x === '1' : false); } });
    document.body.appendChild(d);
    d.querySelector('[data-x="1"]').focus();
  });
}

async function share(text0, url = SITE) {
  const text = t(text0);
  const data = { title: 'Scacco Matto', text, url };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast('Link copiato. Incollalo dove vuoi.');
  } catch { /* condivisione annullata */ }
}

/* ---------- Azioni ---------- */
const ACTIONS = {
  setColor: (b) => { S.setup.color = b.dataset.v; render(); },
  setMode: (b) => { S.setup.mode = b.dataset.v; render(); },
  start: () => newGame({ mode: S.setup.mode, color: S.setup.color, botElo: nextBotElo(myElo(), myGames()) }),
  again: () => { S.review = null; ACTIONS.start(); },
  flip: () => {
    const g = S.game || null;
    if (g) { g.flipped = !g.flipped; board.setOrientation(g.flipped ? (g.color === 'w' ? 'b' : 'w') : g.color); return; }
    const M = S.match; if (M) { M.flipped = !M.flipped; board.setOrientation(M.flipped ? (M.data.myColor === 'w' ? 'b' : 'w') : M.data.myColor); }
  },
  undo: () => {
    const g = S.game; if (!g || g.thinking || g.over) return;
    g.chess.undo(); if (g.chess.turn() !== g.color) g.chess.undo();
    const h = g.chess.history({ verbose: true }).slice(-1)[0];
    g.last = h ? { from: h.from, to: h.to } : null;
    board.setPosition(g.chess, g.last); updateSide();
  },
  hint: async () => {
    const g = S.game; if (!g || g.thinking || g.over || g.chess.turn() !== g.color) return;
    const [l] = await engine.analyse(g.chess.fen(), { depth: 12 });
    if (l) { board.showHint(l.move); g.hints++; }
  },
  resign: async () => {
    const g = S.game; if (!g || g.over) return;
    if (g.mode === 'free') { S.game = null; render(); return; }
    if (await confirmSheet('Vuoi abbandonare?', 'La partita conta come persa.', 'Abbandona', true)) finish('loss', 'Abbandono');
  },
  showMoment: (b) => {
    const r = S.review; const ply = Number(b.dataset.ply);
    const c = new Chess(r.startFen);
    r.sans.slice(0, ply).forEach((m) => c.move(m));
    const m = r.key.find((k) => k.ply === ply);
    S.puzzle = { item: { fen: c.fen(), best: m.bestUci, bestSan: m.best, text: m.text, phase: m.phase, solved: 0 }, index: 0, total: 1, done: false, list: [] };
    go('train');
  },
  shareResult: () => {
    const r = S.review;
    share(`${r.label} a Scacco Matto${r.accuracy != null ? ` con precisione ${r.accuracy}%` : ''}. Gioca anche tu:`);
  },
  puzzle: () => {
    const list = S.weak.puzzles.filter((p) => p.solved < 2);
    if (!list.length) return;
    S.puzzle = { list, index: 0, total: list.length, item: list[0], done: false };
    engine.start().catch(() => {});
    render();
  },
  puzzleNext: () => {
    const p = S.puzzle;
    if (!p.list || p.index + 1 >= p.list.length) { S.puzzle = null; toast('Allenamento finito. Ottimo lavoro.'); render(); return; }
    p.index++; p.item = p.list[p.index]; p.done = false; p.ok = null; render();
  },
  puzzleReveal: () => { const p = S.puzzle; p.done = true; p.ok = false; render(); },
  puzzleClose: () => { S.puzzle = null; render(); },
  rankScope: (b) => { S.rankScope = b.dataset.v; render(); },
  weekendRank: () => { S.rankScope = 'weekend'; go('rank'); },
  daily: () => {
    const d = S.dailyPos; if (!d) return;
    if (S.dailyDone) return ACTIONS.dailyPractice();
    newGame({ mode: 'daily', color: d.color, fen: d.fen, botElo: d.botElo, daily: d });
  },
  dailyPractice: () => { const d = S.dailyPos; newGame({ mode: 'free', color: d.color, fen: d.fen, botElo: d.botElo }); },
  invite: () => share('Gioco a scacchi su Scacco Matto: l’avversario cresce con te e c’è una sfida nuova ogni giorno. Entra nella community:'),
  lvl: (b) => { S.lvl = Number(b.dataset.v); keepForm(); render(); restoreForm(); },
  av: (b) => { S.av = b.dataset.v; keepForm(); render(); restoreForm(); },
  register: async (btn) => {
    const nick = $('#nick').value.trim(); const err = $('[data-err]');
    if (!$('#consent').checked) { err.textContent = 'Per continuare accetta l’informativa privacy.'; return; }
    if (!/^[A-Za-z0-9À-ÿ_.\-]{3,20}$/.test(nick)) { err.textContent = 'Il nome deve avere da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso.'; return; }
    btn.disabled = true; err.textContent = '';
    try {
      const r = await api.register(nick, S.lvl || 800, S.av || 'N');
      setToken(r.token); S.player = r.player;
      await loadMe();
      render();
      showCodeOnce(r.token);
      const pend = store.get('sm.invite'); if (pend) { store.del('sm.invite'); joinCode(pend); }
    } catch (e) { err.textContent = e.message; btn.disabled = false; }
  },
  login: async (btn) => {
    const code = $('#code').value.trim().toUpperCase().replace(/\s+/g, '');
    const err = $('[data-err2]');
    if (!/^[A-Z0-9]{5}(-[A-Z0-9]{5}){3}$/.test(code)) { err.textContent = 'Il codice ha 4 gruppi di 5 caratteri separati da trattini.'; return; }
    btn.disabled = true; setToken(code);
    try { await loadMe(); render(); toast('Bentornato, ' + S.player.nick); const pend = store.get('sm.invite'); if (pend) { store.del('sm.invite'); joinCode(pend); } } catch (e) { setToken(null); err.textContent = e.status === 401 ? 'Codice non riconosciuto. Controlla di averlo scritto bene.' : e.message; btn.disabled = false; }
  },
  showCode: () => { $('[data-code]').textContent = token(); },
  copyCode: async () => { try { await navigator.clipboard.writeText(token()); toast('Codice copiato.'); } catch { ACTIONS.showCode(); } },
  setAv: async (b) => { try { await api.setAvatar(b.dataset.v); S.player.avatar = b.dataset.v; render(); } catch (e) { toast(e.message); } },
  theme: (b) => { S.settings.board = b.dataset.v; document.documentElement.dataset.board = b.dataset.v; saveLocal(); render(); },
  lang: (b) => { S.settings.lang = b.dataset.v; saveLocal(); location.reload(); },
  sound: (b) => { S.settings.sound = b.dataset.v === '1'; saveLocal(); render(); if (S.settings.sound) sound('move'); },
  export: async () => {
    try {
      const d = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = 'scacco-matto-dati.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { toast(e.message); }
  },
  logout: async () => {
    if (!(await confirmSheet('Uscire da questo dispositivo?', 'Il profilo resta attivo. Per rientrare ti servirà il codice personale.', 'Esci'))) return;
    setToken(null); S.player = null; S.games = []; S.match = null; S.matches = null; render();
  },
  delete: async () => {
    if (!(await confirmSheet('Eliminare il profilo?', 'Cancelliamo subito e per sempre nome, livello e partite dai nostri server. Non si può annullare.', 'Elimina per sempre', true))) return;
    try { await api.deleteMe(); setToken(null); S.player = null; S.games = []; render(); toast('Profilo eliminato.'); } catch (e) { toast(e.message); }
  },
};
let formCache = {};
const keepForm = () => { formCache = { nick: $('#nick')?.value, consent: $('#consent')?.checked, code: $('#code')?.value }; };
const restoreForm = () => { if ($('#nick')) $('#nick').value = formCache.nick || ''; if ($('#consent')) $('#consent').checked = !!formCache.consent; if ($('#code')) $('#code').value = formCache.code || ''; };

function showCodeOnce(code) {
  const d = document.createElement('div');
  d.className = 'sheet-backdrop';
  d.innerHTML = `<div class="sheet stack" role="dialog" aria-modal="true" aria-labelledby="c-t"><h2 id="c-t">Benvenuto nel circolo</h2>
    <p class="small">Questo è il tuo codice personale. Ti serve per usare il profilo su un altro dispositivo: salvalo adesso, per esempio nelle Password di iPhone.</p>
    <div class="code">${esc(code)}</div>
    <div class="actions"><button class="btn" data-c="copy">Copia il codice</button><button class="btn btn-primary" data-c="ok">L’ho salvato</button></div></div>`;
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    if (b.dataset.c === 'copy') { try { await navigator.clipboard.writeText(code); toast('Codice copiato.'); } catch { /* selezionalo a mano */ } }
    else d.remove();
  });
  document.body.appendChild(d);
}

async function loadMe() {
  const r = await api.me();
  S.player = r.player; S.games = r.games; S.rank = r.rank; S.dailyDone = r.dailyDone;
  // Porta nel profilo il livello raggiunto offline la prima volta
  return r;
}

/* ---------- Avvio ---------- */
async function boot() {
  startI18n();
  if (!THEMES.includes(S.settings.board)) S.settings.board = 'indaco';
  document.documentElement.dataset.board = S.settings.board;
  document.querySelectorAll('[data-version]').forEach((v) => { v.textContent = 'v' + VERSION; });
  const inv = (location.hash.match(/sfida=([A-Za-z0-9]{6})/) || [])[1];
  if (inv) { store.set('sm.invite', inv.toUpperCase()); history.replaceState(null, '', '#play'); }
  const start = inv ? 'play' : (location.hash || '#play').slice(1);
  S.view = ['play', 'train', 'legends', 'rank', 'community', 'profile'].includes(start) ? start : 'play';
  if (token()) { try { await loadMe(); } catch (e) { if (e.status === 401) setToken(null); } }
  go(S.view);
  const pending = store.get('sm.invite');
  if (pending) {
    if (S.player) { store.del('sm.invite'); joinCode(pending); }
    else { go('profile'); toast('Crea il profilo per accettare la sfida: ci vuole un minuto.'); }
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== S.view && ['play', 'train', 'legends', 'rank', 'community', 'profile'].includes(v)) go(v); });
window.addEventListener('beforeunload', (e) => { if (S.game && !S.game.over && S.game.mode !== 'free' && S.game.chess.history().length > 1) { e.preventDefault(); e.returnValue = ''; } });
boot();
