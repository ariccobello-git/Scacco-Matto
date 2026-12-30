import { Chess } from 'chess.js';
import { DAILY_POSITIONS } from '../docs/js/daily.js';
import { engine, evalFen } from './engine.mjs';
const e = engine(); e.send('uci'); await e.until(l => l === 'uciok');
let bad = 0;
for (const p of DAILY_POSITIONS) {
  const c = new Chess(p.fen);
  const { score, best } = await evalFen(e, p.fen, 14);
  // score è dal punto di vista di chi muove; converti per il giocatore
  const forPlayer = c.turn() === p.color ? score : -score;
  const ok = forPlayer > 300;
  if (!ok) bad++;
  console.log(ok ? 'OK ' : 'KO ', p.id.padEnd(12), 'eval', forPlayer, 'best', best);
}
e.quit(); if (bad) { console.error(bad + ' posizioni non vinte'); process.exit(1); }
