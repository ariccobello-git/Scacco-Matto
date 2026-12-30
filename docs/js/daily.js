// Posizioni della sfida del giorno: stessa posizione per tutti, ruota ogni giorno (UTC).
// Ogni posizione è vinta per chi gioca: conta vincere nel minor numero di mosse.
export const DAILY_POSITIONS = [
  { id: 'q-k', title: 'Donna contro re', hint: 'Spingi il re nemico sul bordo con la donna, poi avvicina il tuo re.', fen: '8/8/8/4k3/8/8/8/4KQ2 w - - 0 1', color: 'w', botElo: 1500 },
  { id: 'mate-1', title: 'Il matto del barbiere', hint: 'Guarda la casa f7: è difesa solo dal re.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', color: 'w', botElo: 1500 },
  { id: 'rr-k', title: 'Le due torri', hint: 'Usa le torri a scala: una taglia la traversa, l’altra dà scacco.', fen: '8/8/4k3/8/8/8/8/R3K2R w - - 0 1', color: 'w', botElo: 1500 },
  { id: 'no-queen', title: 'Una donna di vantaggio', hint: 'Sviluppa i pezzi senza fretta: il vantaggio è enorme, evita solo i rischi.', fen: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', color: 'w', botElo: 1500 },
  { id: 'back-rank', title: 'L’ultima traversa', hint: 'Il re nero è chiuso dai suoi pedoni.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', color: 'w', botElo: 1500 },
  { id: 'r-k', title: 'Torre contro re', hint: 'Taglia il re nemico con la torre e usa l’opposizione dei re.', fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', color: 'w', botElo: 1500 },
  { id: 'black-q', title: 'Col nero, donna in più', hint: 'Il bianco muove per primo: rispondi con calma e sviluppa.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1', color: 'b', botElo: 1500 },
  { id: 'italian-n', title: 'Italiana con un cavallo in più', hint: 'Arrocca e attacca il centro: il pezzo in più farà la differenza.', fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1', color: 'w', botElo: 1500 },
  { id: 'rook-pawns', title: 'Torre in più nel finale', hint: 'Attacca i pedoni da dietro e porta il re verso il centro.', fen: '8/5pk1/6p1/8/8/6P1/5PKP/R7 w - - 0 1', color: 'w', botElo: 1500 },
  { id: 'black-r', title: 'Col nero, torre contro re', hint: 'Stessa tecnica: taglia e spingi il re bianco sul bordo.', fen: '8/8/8/3K4/8/8/8/r3k3 b - - 0 1', color: 'b', botElo: 1500 },
  { id: 'no-rook', title: 'Una torre di vantaggio', hint: 'Apri le colonne: le torri amano le linee aperte.', fen: '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1', color: 'w', botElo: 1500 },
  { id: 'qq-k', title: 'Due donne, matto veloce', hint: 'Con due donne il matto arriva in poche mosse: cercalo.', fen: '8/8/8/4k3/8/8/8/2Q1KQ2 w - - 0 1', color: 'w', botElo: 1500 },
];
