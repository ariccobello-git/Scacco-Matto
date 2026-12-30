// Avversario "umano", livello adattivo, revisione della partita e punti deboli.
import { Chess } from '../vendor/chess.js';

const lerp = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
};

export const PIECE_NAMES = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Parametri del bot in funzione dell'Elo stimato
export function botProfile(elo) {
  return {
    depth: Math.round(lerp([[400, 3], [800, 5], [1200, 7], [1600, 9], [2000, 11], [2400, 13], [2800, 15]], elo)),
    temp: lerp([[400, 240], [800, 150], [1200, 85], [1600, 50], [2000, 28], [2400, 12], [2800, 4]], elo),
    blunder: lerp([[400, 0.14], [800, 0.07], [1200, 0.035], [1600, 0.014], [2000, 0.004], [2300, 0]], elo),
    multipv: elo >= 2600 ? 2 : 6,
  };
}

const rnd = (rng) => (rng ? rng() : Math.random());

// Sceglie una mossa come farebbe un umano di quel livello.
export async function humanMove(engine, fen, elo, rng) {
  const prof = botProfile(elo);
  const lines = await engine.analyse(fen, { depth: prof.depth, multipv: prof.multipv });
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (!lines.length) return legal[0] ? legal[0].lan : null;
  // Complessità: tante mosse e catture possibili fanno sbagliare di più
  const captures = legal.filter((m) => m.captured).length;
  const complexity = 1 + Math.min(0.8, legal.length / 60 + captures / 12) - (chess.inCheck() ? 0.4 : 0);
  // In apertura anche i principianti giocano mosse "di libro": niente sviste, scelta tra le mosse migliori
  const opening = Number(fen.split(' ')[5] || 1) <= 4;
  if (opening) {
    const top = lines.slice(0, 4).filter((l) => l.cp >= lines[0].cp - 60);
    return top[Math.floor(rnd(rng) * top.length)].move;
  }
  if (lines.length > 1 && rnd(rng) < prof.blunder * complexity) {
    // Svista plausibile: una mossa tra le peggiori analizzate, non una a caso sulla scacchiera
    if (elo < 900 && rnd(rng) < 0.35) return legal[Math.floor(rnd(rng) * legal.length)].lan;
    const pool = lines.slice(Math.ceil(lines.length / 2));
    return pool[Math.floor(rnd(rng) * pool.length)].move;
  }
  const best = lines[0].cp;
  const w = lines.map((l) => Math.exp((l.cp - best) / (prof.temp * complexity)));
  const tot = w.reduce((a, b) => a + b, 0);
  let r = rnd(rng) * tot;
  for (let i = 0; i < lines.length; i++) { r -= w[i]; if (r <= 0) return lines[i].move; }
  return lines[0].move;
}

// Livello del prossimo avversario: poco sopra di te, più facile dopo una serie di sconfitte.
export function nextBotElo(playerElo, recent = []) {
  const last = recent.slice(0, 3).map((g) => g.result);
  let off = 70;
  if (last.length === 3 && last.every((r) => r === 'loss')) off = -60;
  else if (last.length >= 2 && last.slice(0, 2).every((r) => r === 'loss')) off = 0;
  else if (last.length === 3 && last.every((r) => r === 'win')) off = 140;
  return Math.max(250, Math.min(3000, Math.round(playerElo + off)));
}

// Stessa formula del server: usata quando giochi senza account
export function eloUpdate(elo, opp, score, games) {
  const k = games < 20 ? 40 : elo < 1600 ? 28 : 20;
  const exp = 1 / (1 + 10 ** ((opp - elo) / 400));
  return Math.max(100, Math.min(3200, Math.round(elo + k * (score - exp))));
}

// Probabilità di vittoria (formula usata da Lichess) e precisione della mossa
export const winPct = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp)))) - 1);
const moveAccuracy = (drop) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));

export function phaseOf(chess, ply) {
  let mat = 0;
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type !== 'p' && sq.type !== 'k') mat += VALUE[sq.type];
  if (mat <= 14) return 'finale';
  if (ply < 20) return 'apertura';
  return 'mediogioco';
}

const OPENINGS = [
  ['e4 c5', 'Siciliana'], ['e4 e6', 'Francese'], ['e4 c6', 'Caro-Kann'], ['e4 d5', 'Scandinava'],
  ['e4 e5 Nf3 Nc6 Bc4', 'Italiana'], ['e4 e5 Nf3 Nc6 Bb5', 'Spagnola'], ['e4 e5 Nf3 Nc6 d4', 'Scozzese'],
  ['e4 e5 Nf3 Nf6', 'Petrov'], ['e4 e5 f4', 'Gambetto di re'], ['e4 e5', 'Partita aperta'],
  ['e4 d6', 'Pirc'], ['e4 g6', 'Moderna'], ['e4 Nf6', 'Alekhine'], ['e4', 'Apertura di re'],
  ['d4 d5 c4 e6', 'Gambetto di donna rifiutato'], ['d4 d5 c4 c6', 'Slava'], ['d4 d5 c4 dxc4', 'Gambetto di donna accettato'],
  ['d4 d5 Bf4', 'Sistema Londra'], ['d4 Nf6 Bf4', 'Sistema Londra'], ['d4 Nf6 c4 g6', 'Est-indiana'],
  ['d4 Nf6 c4 e6', 'Nimzo / Indiana di donna'], ['d4 d5', 'Partita di donna'], ['d4 f5', 'Olandese'],
  ['d4', 'Apertura di donna'], ['c4', 'Inglese'], ['Nf3', 'Réti'],
];
export function openingName(sans) {
  const s = sans.slice(0, 8).join(' ');
  for (const [seq, name] of OPENINGS) if (s === seq || s.startsWith(seq + ' ')) return name;
  return 'Altra apertura';
}
export function openingLine(name) {
  const o = OPENINGS.find((x) => x[1] === name);
  return o ? o[0].split(' ') : null;
}

const sqName = (s) => s;
const san = (fen, uci) => {
  try { const c = new Chess(fen); return c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }).san; }
  catch { return uci; }
};

// Spiegazione in italiano semplice di un errore
export function explain(fenBefore, playedSan, bestUci, replyUci, bestLine, afterLine) {
  const best = san(fenBefore, bestUci);
  const c = new Chess(fenBefore);
  c.move(playedSan);
  const fenAfter = c.fen();
  if (bestLine && bestLine.mate && bestLine.mate > 0) {
    return `Qui c’era lo scacco matto in ${bestLine.mate}: ${best}.`;
  }
  if (afterLine && afterLine.mate && afterLine.mate > 0) {
    return `Questa mossa permette all’avversario di darti scacco matto in ${afterLine.mate}. Era meglio ${best}.`;
  }
  if (replyUci) {
    const rc = new Chess(fenAfter);
    const target = rc.get(replyUci.slice(2, 4));
    if (target && VALUE[target.type] >= 3) {
      const reply = san(fenAfter, replyUci);
      // Il pezzo era stato appena mosso o era rimasto senza difesa
      const moved = c.history({ verbose: true }).slice(-1)[0];
      const which = moved && moved.to === replyUci.slice(2, 4) ? 'appena mosso' : 'rimasto senza difesa';
      return `Il tuo ${PIECE_NAMES[target.type]} in ${sqName(replyUci.slice(2, 4))} è ${which}: l’avversario può prenderlo con ${reply}. Era meglio ${best}.`;
    }
  }
  const bc = new Chess(fenBefore);
  const bm = bc.move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] || 'q' });
  if (bm && bm.captured && VALUE[bm.captured] >= 3) {
    return `Potevi catturare il ${PIECE_NAMES[bm.captured]} in ${bm.to} con ${best}.`;
  }
  if (bm && bm.san.includes('+')) return `Con ${best} davi scacco e prendevi l’iniziativa.`;
  return `Questa mossa peggiora la tua posizione. La mossa migliore era ${best}.`;
}

// Revisione completa: valuta ogni posizione e trova le mosse chiave
export async function reviewGame(engine, startFen, sans, color, onProgress, depth = 10) {
  const c = new Chess(startFen);
  const fens = [c.fen()];
  for (const m of sans) { c.move(m); fens.push(c.fen()); }
  const evals = [];
  for (let i = 0; i < fens.length; i++) {
    const g = new Chess(fens[i]);
    if (g.isGameOver()) {
      const cp = g.isCheckmate() ? -10000 : 0;
      evals.push({ white: g.turn() === 'w' ? cp : -cp, line: null });
    } else {
      const [line] = await engine.analyse(fens[i], { depth });
      evals.push({ white: g.turn() === 'w' ? line.cp : -line.cp, line });
    }
    onProgress && onProgress((i + 1) / fens.length);
  }
  const sign = color === 'w' ? 1 : -1;
  const moves = [];
  const accs = [];
  for (let i = 0; i < sans.length; i++) {
    const g = new Chess(fens[i]);
    if (g.turn() !== color) continue;
    const before = winPct(sign * evals[i].white);
    const after = winPct(sign * evals[i + 1].white);
    const drop = Math.max(0, before - after);
    accs.push(moveAccuracy(drop));
    const bestUci = evals[i].line ? evals[i].line.move : null;
    const playedUci = (() => { const m = new Chess(fens[i]).move(sans[i]); return m.from + m.to + (m.promotion || ''); })();
    const kind = drop >= 30 ? 'blunder' : drop >= 20 ? 'mistake' : drop >= 10 ? 'inaccuracy' : null;
    const entry = { ply: i, san: sans[i], fen: fens[i], drop, kind, phase: phaseOf(g, i), bestUci, best: bestUci ? san(fens[i], bestUci) : null };
    if (kind && bestUci && bestUci !== playedUci) {
      const reply = evals[i + 1].line ? evals[i + 1].line.move : null;
      entry.text = explain(fens[i], sans[i], bestUci, reply, evals[i].line, evals[i + 1].line);
      entry.motif = classify(entry.text);
    }
    moves.push(entry);
  }
  const accuracy = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
  const key = moves.filter((m) => m.kind && m.text).sort((a, b) => b.drop - a.drop).slice(0, 3).sort((a, b) => a.ply - b.ply);
  return { accuracy, moves, key, evals: evals.map((e) => e.white) };
}

function classify(text) {
  if (text.startsWith('Qui c’era lo scacco matto')) return 'matto mancato';
  if (text.includes('scacco matto in')) return 'matto subito';
  if (text.includes('senza difesa') || text.includes('appena mosso')) return 'pezzo in presa';
  if (text.startsWith('Potevi catturare')) return 'cattura mancata';
  if (text.startsWith('Con ')) return 'iniziativa persa';
  return 'mossa imprecisa';
}

// Profilo dei punti deboli salvato sul dispositivo
export function updateWeakness(profile, review, opening, result) {
  const p = profile || { phases: {}, motifs: {}, openings: {}, puzzles: [], games: 0 };
  p.games++;
  for (const m of review.moves) {
    if (!m.kind) continue;
    const w = m.kind === 'blunder' ? 3 : m.kind === 'mistake' ? 2 : 1;
    p.phases[m.phase] = (p.phases[m.phase] || 0) + w;
    if (m.motif) p.motifs[m.motif] = (p.motifs[m.motif] || 0) + w;
    if (m.kind !== 'inaccuracy' && m.bestUci) {
      p.puzzles.unshift({ fen: m.fen, best: m.bestUci, bestSan: m.best, text: m.text, phase: m.phase, motif: m.motif, at: Date.now(), solved: 0 });
    }
  }
  p.puzzles = dedupe(p.puzzles).slice(0, 60);
  const o = (p.openings[opening] = p.openings[opening] || { n: 0, score: 0 });
  o.n++; o.score += result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  return p;
}
const dedupe = (arr) => { const s = new Set(); return arr.filter((x) => (s.has(x.fen) ? false : s.add(x.fen))); };

export function weakestOpening(profile) {
  if (!profile) return null;
  const list = Object.entries(profile.openings).filter(([n, o]) => o.n >= 2 && openingLine(n));
  if (!list.length) return null;
  list.sort((a, b) => a[1].score / a[1].n - b[1].score / b[1].n);
  return list[0][1].score / list[0][1].n < 0.5 ? list[0][0] : null;
}

export function topWeakness(profile) {
  if (!profile) return null;
  const ph = Object.entries(profile.phases).sort((a, b) => b[1] - a[1])[0];
  const mo = Object.entries(profile.motifs).sort((a, b) => b[1] - a[1])[0];
  return { phase: ph ? ph[0] : null, motif: mo ? mo[0] : null };
}
