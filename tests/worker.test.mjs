import { Chess } from 'chess.js';
import { validateGame, eloUpdate, dailyFor } from '../worker/src/index.js';
let fails = 0; const t = (name, cond) => { console.log((cond ? 'OK ' : 'KO ') + name); if (!cond) fails++; };
// Matto del barbiere: il bianco vince
const c = new Chess(); ['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7#'].forEach(m => c.move(m));
t('matto vinto valido', validateGame(c.pgn(), 'w', 'win').ok);
t('matto dichiarato sconfitta rifiutato', !validateGame(c.pgn(), 'w', 'loss').ok);
t('nero perde con matto', validateGame(c.pgn(), 'b', 'loss').ok);
const s = new Chess(); ['e4','e5'].forEach(m => s.move(m));
t('vittoria senza matto rifiutata', !validateGame(s.pgn(), 'w', 'win').ok);
t('abbandono accettato', validateGame(s.pgn(), 'w', 'loss').ok);
t('patta precoce rifiutata', !validateGame(s.pgn(), 'w', 'draw').ok);
t('pgn illegale rifiutato', !validateGame('1. e4 e5 2. Ke3 Qh4 3. Kxh4', 'w', 'win').ok);
t('pgn non stringa', !validateGame(42, 'w', 'win').ok);
// Posizione iniziale diversa non ammessa per partite normali
const f = new Chess('8/8/8/4k3/8/8/8/4KQ2 w - - 0 1'); f.move('Qf4');
t('FEN in partita normale rifiutata', !validateGame(f.pgn(), 'w', 'loss').ok);
t('FEN sfida accettata', validateGame(f.pgn(), 'w', 'loss', '8/8/8/4k3/8/8/8/4KQ2 w - - 0 1').ok);
t('FEN sfida sbagliata rifiutata', !validateGame(s.pgn(), 'w', 'loss', '8/8/8/4k3/8/8/8/4KQ2 w - - 0 1').ok);
t('elo sale vincendo', eloUpdate(800, 850, 1, 0) > 800);
t('elo scende perdendo', eloUpdate(800, 850, 0, 0) < 800);
t('elo limite minimo', eloUpdate(100, 900, 0, 0) === 100);
t('sfida del giorno stabile', dailyFor('2026-12-30').id === dailyFor('2026-12-30').id);
if (fails) process.exit(1);
