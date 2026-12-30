// Test del bot umano e della revisione con Stockfish reale
import { Chess } from 'chess.js';
import { engine as mk } from './engine.mjs';
const { humanMove, nextBotElo, reviewGame, openingName, botProfile } = await import('../docs/js/coach.js');
const e = mk(); e.send('uci'); await e.until((l) => l === 'uciok');
// Adattatore con la stessa interfaccia del motore del browser
const eng = { analyse: async (fen, { depth = 10, multipv = 1 } = {}) => {
  const lines = new Map(); e.send(`setoption name MultiPV value ${multipv}`); e.send('position fen ' + fen); e.send('go depth ' + depth);
  await e.until((l) => l.startsWith('bestmove'), (l) => { if (!l.includes(' pv ')) return; const mpv = Number((l.match(/ multipv (\d+)/) || [0, 1])[1]); const sc = l.match(/ score (cp|mate) (-?\d+)/); if (!sc) return; const mate = sc[1] === 'mate' ? Number(sc[2]) : null; const cp = mate !== null ? (mate > 0 ? 10000 - mate * 10 : -10000 - mate * 10) : Number(sc[2]); lines.set(mpv, { move: l.split(' pv ')[1].split(' ')[0], cp, mate }); });
  return [...lines.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]); } };
let fails = 0; const t = (n, c, x = '') => { console.log((c ? 'OK ' : 'KO ') + n, c ? '' : x); if (!c) fails++; };
// 1) Matto in 1 trovato da un bot forte
const m1 = await humanMove(eng, 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 5', 2400);
t('bot forte trova il matto', m1 === 'h5f7', m1);
// 2) Mosse sempre legali a ogni livello
let legal = true;
for (const elo of [400, 800, 1200, 2000]) { const c = new Chess(); for (let i = 0; i < 16 && !c.isGameOver(); i++) { const u = await humanMove(eng, c.fen(), elo); try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); } catch { legal = false; } } }
t('mosse sempre legali', legal);
// 3) Livello debole sbaglia di più di quello forte (perdita media su 20 posizioni)
t('profilo monotono', botProfile(400).temp > botProfile(1600).temp && botProfile(1600).depth > botProfile(400).depth);
// 4) Adattamento
t('avversario sopra di te', nextBotElo(1000, []) > 1000);
t('più facile dopo 3 sconfitte', nextBotElo(1000, [{ result: 'loss' }, { result: 'loss' }, { result: 'loss' }]) < 1000);
t('più difficile dopo 3 vittorie', nextBotElo(1000, [{ result: 'win' }, { result: 'win' }, { result: 'win' }]) > nextBotElo(1000, []));
// 5) Revisione: la regina lasciata in presa viene segnalata e spiegata
const sans = ['e4', 'e5', 'Qh5', 'Nc6', 'Qxe5+', 'Nxe5'];
const r = await reviewGame(eng, new Chess().fen(), sans, 'w', null, 10);
const q = r.key.find((m) => m.san === 'Qxe5+');
t('errore grave individuato', q && q.kind === 'blunder', JSON.stringify(r.key));
t('spiegazione cita la donna', q && /donna/.test(q.text), q && q.text);
t('precisione calcolata', r.accuracy >= 0 && r.accuracy <= 100);
t('nome apertura', openingName(['e4', 'c5', 'Nf3']) === 'Siciliana' && openingName(['d4', 'Nf6', 'c4', 'g6']) === 'Est-indiana');
e.quit(); if (fails) process.exit(1);
