// Helper: avvia Stockfish (lite single) in Node per i test
import { spawn } from 'node:child_process';
export function engine() {
  const p = spawn('node', ['node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.js']);
  let buf = ''; const waiters = [];
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); waiters.forEach(w => w(l)); } });
  const send = s => p.stdin.write(s + '\n');
  const until = (pred, collect) => new Promise(r => { const w = l => { collect && collect(l); if (pred(l)) { waiters.splice(waiters.indexOf(w), 1); r(l); } }; waiters.push(w); });
  return { send, until, quit: () => p.kill() };
}
export async function evalFen(e, fen, depth = 14) {
  let score = null;
  e.send('position fen ' + fen); e.send('go depth ' + depth);
  const best = await e.until(l => l.startsWith('bestmove'), l => { const m = l.match(/ score (cp|mate) (-?\d+)/); if (m && l.includes(' pv ')) score = m[1] === 'mate' ? (Number(m[2]) > 0 ? 100000 : -100000) : Number(m[2]); });
  return { score, best: best.split(' ')[1] };
}
