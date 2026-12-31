// Verifica che ogni partita storica sia legale e finisca come la storia racconta
import { Chess } from 'chess.js';
import { LEGENDS } from '../docs/js/legends.data.js';
let fails = 0;
const MATE = { opera: 'Rd8#', immortale: 'Be7#', sempreverde: 'Bxe7#', secolo: 'Rc2#', reti: 'Bd8#', lasker: 'Kd2#', peru: 'Ba6#', carlsen: 'Qd7#' };
const PLIES = { opera: 33, immortale: 45, sempreverde: 47, secolo: 82, reti: 21, pioggia: 46, avro: 81, topalov: 87, deepblue: 37, lasker: 35, peru: 27, carlsen: 57 };
for (const g of LEGENDS) {
  const c = new Chess(); let ok = true; let err = '';
  try { c.loadPgn(g.pgn); } catch (e) { ok = false; err = e.message; }
  const h = c.history();
  if (ok && MATE[g.id] && !(c.isCheckmate() && h.at(-1) === MATE[g.id])) { ok = false; err = 'finale atteso ' + MATE[g.id] + ' trovato ' + h.at(-1); }
  if (ok && PLIES[g.id] !== h.length) { ok = false; err = `semimosse ${h.length} attese ${PLIES[g.id]}`; }
  if (ok) for (const k of Object.keys(g.notes)) if (Number(k) < 1 || Number(k) > h.length) { ok = false; err = 'nota fuori partita ' + k; }
  // il vincitore deve muovere per ultimo (ultima mossa sua)
  if (ok && (h.length % 2 === 1 ? 'w' : 'b') !== g.side) { ok = false; err = 'ultima mossa non del vincitore'; }
  console.log((ok ? 'OK ' : 'KO ') + g.id.padEnd(12), ok ? h.length + ' semimosse, ultima ' + h.at(-1) : err);
  if (!ok) fails++;
}
if (fails) process.exit(1);
