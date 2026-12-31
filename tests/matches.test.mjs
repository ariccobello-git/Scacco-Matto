import { weekendWindow, weekendScores } from '../worker/src/matches.js';
let f = 0; const t = (n, c, x = '') => { console.log((c ? 'OK ' : 'KO ') + n, c ? '' : x); if (!c) f++; };
let w = weekendWindow(new Date('2027-01-02T10:00:00Z')); // sabato
t('sabato: finestra in corso', w.live && w.start === '2027-01-02T00:00:00.000Z' && w.end === '2027-01-04T00:00:00.000Z', JSON.stringify(w));
w = weekendWindow(new Date('2027-01-03T23:00:00Z')); // domenica
t('domenica: stesso weekend', w.live && w.start === '2027-01-02T00:00:00.000Z');
w = weekendWindow(new Date('2026-12-31T12:00:00Z')); // giovedì
t('giovedì: ultimo weekend concluso', !w.live && w.start === '2026-12-26T00:00:00.000Z', JSON.stringify(w));
const rows = ['win', 'win', 'win', 'draw', 'win'].map((r) => ({ player_id: 'a', nick: 'A', result: r })).concat([{ player_id: 'b', nick: 'B', result: 'win' }]);
const s = weekendScores(rows);
// 2 + 2 + 4 (serie) + 2 (patta in serie) + 2 = 12
t('punteggio a serie come Arena', s[0].nick === 'A' && s[0].points === 12, JSON.stringify(s));
t('classifica ordinata', s[1].nick === 'B' && s[1].points === 2);
if (f) process.exit(1);
