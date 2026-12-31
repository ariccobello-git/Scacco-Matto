// Partite storiche (le mosse sono fatti di pubblico dominio). Commenti scritti per Scacco Matto.
// side: il colore del vincitore, che il giocatore interpreta in "Gioca come il campione".
export const LEGENDS = [
  {
    id: 'opera', short: 'Morphy', name: 'La partita dell’Opera', white: 'Paul Morphy', black: 'Duca di Brunswick e Conte Isouard',
    place: 'Parigi, Teatro dell’Opera', year: 1858, result: '1-0', side: 'w', level: 'Facile',
    story: 'Morphy gioca durante uno spettacolo nel palco dei due nobili: sviluppo rapido, sacrifici e un matto da manuale.',
    pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#',
    notes: { 17: 'Morphy ha quasi tutti i pezzi in gioco, il nero è molto indietro nello sviluppo.', 19: 'Primo sacrificio: il cavallo apre la strada verso il re nero.', 25: 'La torre si sacrifica per tenere inchiodato il cavallo.', 31: 'Sacrificio della donna: il cavallo deve prenderla e lascia libera l’ottava traversa.', 33: 'Matto con l’ultimo pezzo rimasto: la torre, protetta dall’alfiere.' },
  },
  {
    id: 'immortale', short: 'Anderssen', name: 'L’Immortale', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky',
    place: 'Londra', year: 1851, result: '1-0', side: 'w', level: 'Media',
    story: 'Il bianco regala un alfiere, due torri e la donna, e dà matto con i pezzi minori.',
    pgn: '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7#',
    notes: { 3: 'Gambetto di re: il bianco offre un pedone per aprire la colonna f.', 35: 'Anderssen lascia prendere entrambe le torri: conta solo attaccare il re.', 43: 'Sacrificio finale della donna.', 45: 'Matto: due cavalli e un alfiere contro un esercito intero.' },
  },
  {
    id: 'sempreverde', short: 'Anderssen', name: 'La Sempreverde', white: 'Adolf Anderssen', black: 'Jean Dufresne',
    place: 'Berlino', year: 1852, result: '1-0', side: 'w', level: 'Difficile',
    story: 'Un attacco al centro del re nemico chiuso con una catena di scacchi e un sacrificio di donna.',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7#',
    notes: { 7: 'Gambetto Evans: il bianco dà un pedone per guadagnare tempo e il centro.', 33: 'Il cavallo si sacrifica e apre la colonna g e le diagonali.', 39: 'Inizia la combinazione: torre e donna si sacrificano una dopo l’altra.', 47: 'Matto con i due alfieri.' },
  },
  {
    id: 'secolo', short: 'Fischer', name: 'La partita del secolo', white: 'Donald Byrne', black: 'Bobby Fischer',
    place: 'New York', year: 1956, result: '0-1', side: 'b', level: 'Difficile',
    story: 'Fischer ha 13 anni: sacrifica la donna e travolge un maestro americano con i pezzi minori.',
    pgn: '1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2#',
    notes: { 22: 'Il cavallo in a4 è intoccabile: se il bianco lo prende perde materiale.', 34: 'Fischer lascia la donna: in cambio arriva un attacco vincente.', 36: 'L’alfiere dà scacco e comincia il "mulino": scacchi a ripetizione che raccolgono materiale.', 82: 'Matto: i pezzi minori neri chiudono il re bianco.' },
  },
  {
    id: 'reti', short: 'Réti', name: 'Matto in undici mosse', white: 'Richard Réti', black: 'Savielly Tartakower',
    place: 'Vienna', year: 1910, result: '1-0', side: 'w', level: 'Facile',
    story: 'Una delle partite più brevi tra maestri: il bianco sacrifica la donna e chiude con due alfieri.',
    pgn: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Qd3 e5 6. dxe5 Qa5+ 7. Bd2 Qxe5 8. O-O-O Nxe4 9. Qd8+ Kxd8 10. Bg5+ Kc7 11. Bd8#',
    notes: { 16: 'Il nero prende il cavallo, ma lascia la colonna d aperta davanti al suo re.', 17: 'Sacrificio di donna: il re deve prenderla.', 21: 'Matto: il re è chiuso dai suoi stessi pezzi.' },
  },
  {
    id: 'pioggia', short: 'Marshall', name: 'La pioggia d’oro', white: 'Stefan Levitsky', black: 'Frank Marshall',
    place: 'Breslavia', year: 1912, result: '0-1', side: 'b', level: 'Media',
    story: 'Si racconta che il pubblico abbia lanciato monete d’oro sulla scacchiera dopo l’ultima mossa di Marshall.',
    pgn: '1. d4 e6 2. e4 d5 3. Nc3 c5 4. Nf3 Nc6 5. exd5 exd5 6. Be2 Nf6 7. O-O Be7 8. Bg5 O-O 9. dxc5 Be6 10. Nd4 Bxc5 11. Nxe6 fxe6 12. Bg4 Qd6 13. Bh3 Rae8 14. Qd2 Bb4 15. Bxf6 Rxf6 16. Rad1 Qc5 17. Qe2 Bxc3 18. bxc3 Qxc3 19. Rxd5 Nd4 20. Qh5 Ref8 21. Re5 Rh6 22. Qg5 Rxh3 23. Rc5 Qg3',
    notes: { 44: 'La torre prende l’alfiere: il re bianco resta scoperto.', 46: 'La donna si mette in presa in tre modi diversi: qualunque cattura perde. Il bianco abbandona.' },
  },
  {
    id: 'avro', short: 'Botvinnik', name: 'Il capolavoro di Botvinnik', white: 'Mikhail Botvinnik', black: 'José Raúl Capablanca',
    place: 'Torneo AVRO, Paesi Bassi', year: 1938, result: '1-0', side: 'w', level: 'Difficile',
    story: 'Un futuro campione del mondo batte un ex campione con un sacrificio di alfiere e una spinta di pedone inarrestabile.',
    pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 d5 5. a3 Bxc3+ 6. bxc3 c5 7. cxd5 exd5 8. Bd3 O-O 9. Ne2 b6 10. O-O Ba6 11. Bxa6 Nxa6 12. Bb2 Qd7 13. a4 Rfe8 14. Qd3 c4 15. Qc2 Nb8 16. Rae1 Nc6 17. Ng3 Na5 18. f3 Nb3 19. e4 Qxa4 20. e5 Nd7 21. Qf2 g6 22. f4 f5 23. exf6 Nxf6 24. f5 Rxe1 25. Rxe1 Re8 26. Re6 Rxe6 27. fxe6 Kg7 28. Qf4 Qe8 29. Qe5 Qe7 30. Ba3 Qxa3 31. Nh5+ gxh5 32. Qg5+ Kf8 33. Qxf6+ Kg8 34. e7 Qc1+ 35. Kf2 Qc2+ 36. Kg3 Qd3+ 37. Kh4 Qe4+ 38. Kxh5 Qe2+ 39. Kh4 Qe4+ 40. g4 Qe1+ 41. Kh5',
    notes: { 53: 'Il pedone in e6 diventa la spina nel fianco del nero.', 59: 'Sacrificio dell’alfiere: il bianco punta tutto sul re nero.', 61: 'Il cavallo si sacrifica e apre la strada alla donna.', 67: 'Il pedone arriva in e7, a un passo dalla promozione.', 81: 'Il re bianco è sfuggito agli scacchi: il pedone promuove e il nero abbandona.' },
  },
  {
    id: 'topalov', short: 'Kasparov', name: 'L’Immortale di Kasparov', white: 'Garry Kasparov', black: 'Veselin Topalov',
    place: 'Wijk aan Zee', year: 1999, result: '1-0', side: 'w', level: 'Difficile',
    story: 'Il sacrificio di torre in d4 porta il re nero dall’altra parte della scacchiera: una delle partite più belle di sempre.',
    pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7',
    notes: { 47: 'Il sacrificio famoso: la torre si dà via per aprire la caccia al re nero.', 52: 'Il re nero è costretto a uscire allo scoperto verso il lato di donna.', 64: 'Il re nero attraversa tutta la scacchiera inseguito dai pezzi bianchi.', 87: 'Il bianco minaccia matto e promozione: il nero abbandona.' },
  },
  {
    id: 'deepblue', short: 'Deep Blue', name: 'La macchina batte il campione', white: 'Deep Blue', black: 'Garry Kasparov',
    place: 'New York, sesta partita', year: 1997, result: '1-0', side: 'w', level: 'Media',
    story: 'Per la prima volta un computer vince un match contro il campione del mondo: Kasparov abbandona dopo 19 mosse.',
    pgn: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Ng5 Ngf6 6. Bd3 e6 7. N1f3 h6 8. Nxe6 Qe7 9. O-O fxe6 10. Bg6+ Kd8 11. Bf4 b5 12. a4 Bb7 13. Re1 Nd5 14. Bg3 Kc8 15. axb5 cxb5 16. Qd3 Bc6 17. Bf5 exf5 18. Rxe7 Bxe7 19. c4',
    notes: { 15: 'Deep Blue sacrifica subito il cavallo in e6.', 19: 'Il re nero non può più arroccare e resta al centro.', 37: 'Il bianco recupera il materiale e ha un attacco decisivo: Kasparov abbandona.' },
  },
];
