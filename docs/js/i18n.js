// Traduzione inglese: l'interfaccia è scritta in italiano e viene tradotta al volo quando la lingua è "en".
const KEY = 'sm.settings';
export function getLang() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (s.lang === 'it' || s.lang === 'en') return s.lang;
  } catch { /* niente */ }
  return (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en';
}

const P = { pedone: 'pawn', cavallo: 'knight', alfiere: 'bishop', torre: 'rook', donna: 'queen', re: 'king' };
const PH = { apertura: 'opening', mediogioco: 'middlegame', finale: 'endgame' };
const OPEN = {
  'Siciliana': 'Sicilian', 'Francese': 'French', 'Caro-Kann': 'Caro-Kann', 'Scandinava': 'Scandinavian', 'Italiana': 'Italian',
  'Spagnola': 'Ruy Lopez', 'Scozzese': 'Scotch', 'Petrov': 'Petrov', 'Gambetto di re': 'King’s Gambit', 'Partita aperta': 'Open Game',
  'Pirc': 'Pirc', 'Moderna': 'Modern', 'Alekhine': 'Alekhine', 'Apertura di re': 'King’s Pawn', 'Gambetto di donna rifiutato': 'Queen’s Gambit Declined',
  'Slava': 'Slav', 'Gambetto di donna accettato': 'Queen’s Gambit Accepted', 'Sistema Londra': 'London System', 'Est-indiana': 'King’s Indian',
  'Nimzo / Indiana di donna': 'Nimzo / Queen’s Indian', 'Partita di donna': 'Queen’s Pawn Game', 'Olandese': 'Dutch', 'Apertura di donna': 'Queen’s Pawn',
  'Inglese': 'English', 'Réti': 'Réti', 'Altra apertura': 'Other opening',
};
const MOTIF = { 'matto mancato': 'missed mate', 'matto subito': 'allowed mate', 'pezzo in presa': 'hanging piece', 'cattura mancata': 'missed capture', 'iniziativa persa': 'lost initiative', 'mossa imprecisa': 'inaccurate move' };
const pc = (x) => P[x] || x;
const op = (x) => OPEN[x] || x;

const EXACT = {
  // Navigazione e generale
  'Gioca': 'Play', 'Allenati': 'Train', 'Leggende': 'Legends', 'Classifica': 'Ranking', 'Community': 'Community', 'Profilo': 'Profile',
  'Sezioni': 'Sections', 'Scacchiera': 'Board', 'Mosse': 'Moves', 'Annulla': 'Cancel', 'Chiudi': 'Close', 'Copia': 'Copy', 'Mostra': 'Show',
  'Entra': 'Join', 'Esci': 'Sign out', 'Sì': 'On', 'No': 'Off', 'Tu': 'You', 'Tu:': 'You:', 'Avversario': 'Opponent', 'Avversario:': 'Opponent:',
  'Bianco': 'White', 'Nero': 'Black', 'Casuale': 'Random', 'Colore': 'Colour', 'Tipo di partita': 'Game type', 'Classificata': 'Rated', 'Libera': 'Casual',
  'Nuova partita': 'New game', 'Inizia la partita': 'Start game', 'Gioca ancora': 'Play again', 'Condividi': 'Share', 'Gira': 'Flip', 'Abbandona': 'Resign',
  'Suggerimento': 'Hint', 'Tocca a te': 'Your move', 'Tocca all’avversario': 'Opponent’s move', 'Finita': 'Finished', 'Sta pensando': 'Thinking',
  'Gira la scacchiera': 'Flip board', 'il tuo livello': 'your rating', 'Il tuo livello': 'Your rating', 'livello': 'rating', 'record': 'best', 'partite': 'games',
  'L’avversario gioca poco sopra il tuo livello e cresce insieme a te.': 'Your opponent plays just above your level and grows with you.',
  'Dopo qualche partita ti alleno sui tuoi punti deboli.': 'After a few games I’ll train you on your weak spots.',
  'Conta per il tuo livello e per la classifica.': 'Counts for your rating and the ranking.',
  'Con suggerimenti e mosse annullabili. Non conta per il livello.': 'With hints and take-backs. Doesn’t affect your rating.',
  'Puoi giocare subito. Per entrare in classifica': 'You can play right away. To join the ranking', 'entra nella community': 'join the community',
  'Ultime partite': 'Recent games', 'Partita classificata': 'Rated game', 'Partita libera': 'Casual game', 'Partita': 'Game', 'Sfida del giorno': 'Daily challenge',
  'Vuoi abbandonare?': 'Resign this game?', 'La partita conta come persa.': 'The game counts as a loss.',
  'Hai vinto': 'You won', 'Hai perso': 'You lost', 'Patta': 'Draw', 'Scacco matto': 'Checkmate', 'Stallo': 'Stalemate', 'Abbandono': 'Resignation',
  'Ripetizione di posizione': 'Threefold repetition', 'Materiale insufficiente': 'Insufficient material', 'Regola delle 50 mosse': '50-move rule', 'Avversario inattivo': 'Opponent inactive',
  'Sto rivedendo la partita…': 'Reviewing the game…', 'Precisione': 'Accuracy', 'Andamento': 'Game flow', 'sopra la linea sei in vantaggio': 'above the line you’re ahead',
  'Andamento della partita': 'Game flow', 'Momenti chiave': 'Key moments', 'Nessun errore importante. Ottima partita.': 'No major mistakes. Great game.',
  'Allena questi errori': 'Train on these mistakes', 'Non classificata': 'Unrated', 'Errore grave': 'Blunder', 'Errore': 'Mistake', 'Imprecisione': 'Inaccuracy',
  // Allenati
  'Esercizi creati dai tuoi errori: rigioca le posizioni dove hai sbagliato.': 'Puzzles built from your mistakes: replay the positions where you went wrong.',
  'Esercizi dalle tue partite': 'Puzzles from your games', 'posizioni da rivedere': 'positions to review', 'Inizia l’allenamento': 'Start training',
  'Gioca qualche partita classificata: ogni errore diventa un esercizio.': 'Play a few rated games: every mistake becomes a puzzle.', 'Gioca una partita': 'Play a game',
  'Dove sbagli di più': 'Where you lose most', 'Errori ricorrenti': 'Recurring mistakes', 'Qui vedrai in quale fase della partita perdi più punti.': 'Here you’ll see which phase of the game costs you most.',
  'Apertura': 'Opening', 'Mediogioco': 'Middlegame', 'Finale': 'Endgame', 'Le tue aperture': 'Your openings',
  'Percentuale di punti fatti. Quando giochi col nero, l’avversario ti porta spesso nell’apertura dove fai meno punti.': 'Share of points scored. When you play Black, your opponent often steers you into the opening where you score least.',
  'Muove il bianco': 'White to move', 'Muove il nero': 'Black to move', 'Esatto': 'Correct', 'Non è la migliore': 'Not the best move',
  'Controllo la mossa…': 'Checking your move…', 'In partita qui hai sbagliato. Quale mossa avresti dovuto giocare?': 'You went wrong here in a game. Which move should you have played?',
  'Prossimo esercizio': 'Next puzzle', 'Mostra la soluzione': 'Show solution', 'Allenamento finito. Ottimo lavoro.': 'Training complete. Well done.',
  // Leggende
  'Le partite più famose della storia. Guardale mossa per mossa o prova a giocarle al posto del campione.': 'The most famous games in history. Watch them move by move or try to play them in the champion’s place.',
  'Facile': 'Easy', 'Media': 'Medium', 'Difficile': 'Hard', 'Vince il bianco': 'White wins', 'Vince il nero': 'Black wins', 'Vince il bianco.': 'White wins.', 'Vince il nero.': 'Black wins.',
  'Tutte le partite': 'All games', 'Guarda': 'Watch', 'Modalità': 'Mode', 'vincitore': 'winner', 'Inizio': 'Start', 'Indietro': 'Back', 'Avanti': 'Forward', 'Fine': 'End',
  'Riproduci': 'Play', 'Pausa': 'Pause', 'Premi avanti per vedere la mossa successiva.': 'Press forward to see the next move.',
  'Mossa del campione': 'The champion’s move', 'Ottima alternativa': 'Great alternative', 'Controllo la tua mossa…': 'Checking your move…',
  'Quale pezzo? (−1)': 'Which piece? (−1)', 'Mostra la mossa': 'Show the move', 'Riprova': 'Try again', 'Guarda con i commenti': 'Watch with comments',
  'Hai pensato come un campione.': 'You thought like a champion.', 'Buona lettura della partita: rigiocala per migliorare.': 'Good reading of the game: replay it to improve.',
  'Le idee dei campioni sono difficili da indovinare: guardala con i commenti e riprova.': 'Champions’ ideas are hard to guess: watch it with comments and try again.',
  'Nessun punto per questa mossa.': 'No points for this move.', 'Amatore': 'Amateur', 'Duca di Brunswick e Conte Isouard': 'Duke of Brunswick and Count Isouard',
  'La partita dell’Opera': 'The Opera Game', 'L’Immortale': 'The Immortal Game', 'La Sempreverde': 'The Evergreen Game', 'La partita del secolo': 'The Game of the Century',
  'Matto in undici mosse': 'Mate in eleven moves', 'La caccia al re': 'The king hunt', 'L’Immortale peruviana': 'The Peruvian Immortal', 'La pioggia d’oro': 'The golden shower of coins',
  'Il capolavoro di Botvinnik': 'Botvinnik’s masterpiece', 'L’Immortale di Kasparov': 'Kasparov’s Immortal', 'La macchina batte il campione': 'The machine beats the champion',
  'Il ragazzo prodigio': 'The prodigy',
  'Parigi, Teatro dell’Opera · 1858': 'Paris, Opera House · 1858', 'Londra · 1851': 'London · 1851', 'Berlino · 1852': 'Berlin · 1852', 'New York · 1956': 'New York · 1956',
  'Vienna · 1910': 'Vienna · 1910', 'Londra · 1912': 'London · 1912', 'Budapest · 1934': 'Budapest · 1934', 'Breslavia · 1912': 'Breslau · 1912',
  'Torneo AVRO, Paesi Bassi · 1938': 'AVRO tournament, Netherlands · 1938', 'Wijk aan Zee · 1999': 'Wijk aan Zee · 1999', 'New York, sesta partita · 1997': 'New York, game six · 1997', 'Wijk aan Zee · 2004': 'Wijk aan Zee · 2004',
  'Morphy gioca durante uno spettacolo nel palco dei due nobili: sviluppo rapido, sacrifici e un matto da manuale.': 'Morphy plays during a performance in the two noblemen’s box: rapid development, sacrifices and a textbook mate.',
  'Il bianco regala un alfiere, due torri e la donna, e dà matto con i pezzi minori.': 'White gives away a bishop, both rooks and the queen, and mates with the minor pieces.',
  'Un attacco al centro del re nemico chiuso con una catena di scacchi e un sacrificio di donna.': 'An attack on the king in the centre, finished with a chain of checks and a queen sacrifice.',
  'Fischer ha 13 anni: sacrifica la donna e travolge un maestro americano con i pezzi minori.': 'Fischer is 13: he sacrifices his queen and crushes an American master with his minor pieces.',
  'Una delle partite più brevi tra maestri: il bianco sacrifica la donna e chiude con due alfieri.': 'One of the shortest games between masters: White sacrifices the queen and finishes with two bishops.',
  'Un sacrificio di donna costringe il re nero a lasciare il suo rifugio: viene inseguito fino all’altra parte della scacchiera.': 'A queen sacrifice drags the black king out of shelter and chases it all the way across the board.',
  'Il maestro peruviano lascia prendere tutte e due le torri e chiude con un matto dei due alfieri.': 'The Peruvian master lets both rooks go and finishes with a two-bishop mate.',
  'Si racconta che il pubblico abbia lanciato monete d’oro sulla scacchiera dopo l’ultima mossa di Marshall.': 'Legend says the spectators showered the board with gold coins after Marshall’s last move.',
  'Un futuro campione del mondo batte un ex campione con un sacrificio di alfiere e una spinta di pedone inarrestabile.': 'A future world champion beats a former one with a bishop sacrifice and an unstoppable pawn.',
  'Il sacrificio di torre in d4 porta il re nero dall’altra parte della scacchiera: una delle partite più belle di sempre.': 'The rook sacrifice on d4 drives the black king across the board: one of the most beautiful games ever played.',
  'Per la prima volta un computer vince un match contro il campione del mondo: Kasparov abbandona dopo 19 mosse.': 'For the first time a computer wins a match against the world champion: Kasparov resigns after 19 moves.',
  'Carlsen ha 13 anni: sacrifica cavallo, alfiere e torre e dà matto con la donna. Pochi anni dopo diventerà campione del mondo.': 'Carlsen is 13: he sacrifices knight, bishop and rook and mates with the queen. A few years later he becomes world champion.',
  // Note delle partite
  'Morphy ha quasi tutti i pezzi in gioco, il nero è molto indietro nello sviluppo.': 'Morphy has almost every piece in play; Black is far behind in development.',
  'Primo sacrificio: il cavallo apre la strada verso il re nero.': 'First sacrifice: the knight opens the way to the black king.',
  'La torre si sacrifica per tenere inchiodato il cavallo.': 'The rook is sacrificed to keep the knight pinned.',
  'Sacrificio della donna: il cavallo deve prenderla e lascia libera l’ottava traversa.': 'Queen sacrifice: the knight must take it and leaves the eighth rank open.',
  'Matto con l’ultimo pezzo rimasto: la torre, protetta dall’alfiere.': 'Mate with the last piece left: the rook, protected by the bishop.',
  'Gambetto di re: il bianco offre un pedone per aprire la colonna f.': 'King’s Gambit: White offers a pawn to open the f-file.',
  'Anderssen lascia prendere entrambe le torri: conta solo attaccare il re.': 'Anderssen lets both rooks go: only the attack on the king matters.',
  'Sacrificio finale della donna.': 'The final queen sacrifice.', 'Matto: due cavalli e un alfiere contro un esercito intero.': 'Mate: two knights and a bishop against a whole army.',
  'Gambetto Evans: il bianco dà un pedone per guadagnare tempo e il centro.': 'Evans Gambit: White gives a pawn to gain time and the centre.',
  'Il cavallo si sacrifica e apre la colonna g e le diagonali.': 'The knight is sacrificed, opening the g-file and the diagonals.',
  'Inizia la combinazione: torre e donna si sacrificano una dopo l’altra.': 'The combination begins: rook and queen are sacrificed one after the other.',
  'Matto con i due alfieri.': 'Mate with the two bishops.',
  'Il cavallo in a4 è intoccabile: se il bianco lo prende perde materiale.': 'The knight on a4 is untouchable: if White takes it, he loses material.',
  'Fischer lascia la donna: in cambio arriva un attacco vincente.': 'Fischer gives up his queen: a winning attack comes in return.',
  'L’alfiere dà scacco e comincia il "mulino": scacchi a ripetizione che raccolgono materiale.': 'The bishop checks and the “windmill” begins: repeated checks that collect material.',
  'Matto: i pezzi minori neri chiudono il re bianco.': 'Mate: Black’s minor pieces trap the white king.',
  'Il nero prende il cavallo, ma lascia la colonna d aperta davanti al suo re.': 'Black takes the knight but leaves the d-file open in front of his king.',
  'Sacrificio di donna: il re deve prenderla.': 'Queen sacrifice: the king must take it.', 'Matto: il re è chiuso dai suoi stessi pezzi.': 'Mate: the king is boxed in by his own pieces.',
  'Sacrificio di donna: il re nero deve prenderla e resta allo scoperto.': 'Queen sacrifice: the black king must take it and is left exposed.',
  'Comincia la caccia: ogni mossa bianca è uno scacco.': 'The hunt begins: every white move is a check.',
  'Il re nero è arrivato fino alla prima traversa, in casa del bianco.': 'The black king has been driven all the way to White’s first rank.',
  'Matto con una semplice mossa di re.': 'Mate with a simple king move.',
  'Canal prende l’alfiere e lascia la torre in a1.': 'Canal takes the bishop and leaves his rook on a1.',
  'La donna nera prende la torre con scacco.': 'The black queen takes the rook with check.',
  'Il nero prende anche la seconda torre: sembra vinta per lui.': 'Black takes the second rook too: it looks winning for him.',
  'Sacrificio di donna: il pedone deve prenderla.': 'Queen sacrifice: the pawn must take it.', 'Matto con i due alfieri: al bianco non servono le torri.': 'Mate with the two bishops: White doesn’t need his rooks.',
  'La torre prende l’alfiere: il re bianco resta scoperto.': 'The rook takes the bishop: the white king is exposed.',
  'La donna si mette in presa in tre modi diversi: qualunque cattura perde. Il bianco abbandona.': 'The queen can be taken in three ways: every capture loses. White resigns.',
  'Il pedone in e6 diventa la spina nel fianco del nero.': 'The pawn on e6 becomes a thorn in Black’s side.',
  'Sacrificio dell’alfiere: il bianco punta tutto sul re nero.': 'Bishop sacrifice: White goes all in against the black king.',
  'Il cavallo si sacrifica e apre la strada alla donna.': 'The knight is sacrificed and opens the way for the queen.',
  'Il pedone arriva in e7, a un passo dalla promozione.': 'The pawn reaches e7, one step from promotion.',
  'Il re bianco è sfuggito agli scacchi: il pedone promuove e il nero abbandona.': 'The white king has escaped the checks: the pawn will promote and Black resigns.',
  'Il sacrificio famoso: la torre si dà via per aprire la caccia al re nero.': 'The famous sacrifice: the rook is given up to start the hunt for the black king.',
  'Il re nero è costretto a uscire allo scoperto verso il lato di donna.': 'The black king is forced into the open towards the queenside.',
  'Il re nero attraversa tutta la scacchiera inseguito dai pezzi bianchi.': 'The black king crosses the whole board, chased by White’s pieces.',
  'Il bianco minaccia matto e promozione: il nero abbandona.': 'White threatens mate and promotion: Black resigns.',
  'Deep Blue sacrifica subito il cavallo in e6.': 'Deep Blue immediately sacrifices the knight on e6.',
  'Il re nero non può più arroccare e resta al centro.': 'The black king can no longer castle and is stuck in the centre.',
  'Il bianco recupera il materiale e ha un attacco decisivo: Kasparov abbandona.': 'White wins back the material with a decisive attack: Kasparov resigns.',
  'Primo sacrificio: il cavallo in g6 apre la strada verso il re nero.': 'First sacrifice: the knight on g6 opens the way to the black king.',
  'La donna entra in e6 con scacco.': 'The queen enters e6 with check.', 'Secondo sacrificio: l’alfiere distrugge la difesa del re.': 'Second sacrifice: the bishop destroys the king’s cover.',
  'Anche la torre si sacrifica.': 'The rook is sacrificed too.', 'Matto con la donna: il re nero non ha più case.': 'Mate with the queen: the black king has no squares left.',
  // Classifica
  'Generale': 'Overall', 'Weekend': 'Weekend', 'Settimana': 'Week', 'Oggi': 'Today', 'Carico la classifica…': 'Loading ranking…',
  'Il livello di tutti i membri della community.': 'The rating of every community member.',
  'Chi è cresciuto di più negli ultimi 7 giorni (almeno 3 partite).': 'Who improved most in the last 7 days (at least 3 games).',
  'Chi ha vinto la sfida di oggi con meno mosse.': 'Who won today’s challenge in the fewest moves.',
  'Torneo del weekend: ogni partita classificata di sabato e domenica vale punti. Vittoria 2, patta 1; dopo due vittorie di fila i punti raddoppiano.': 'Weekend tournament: every rated game on Saturday and Sunday scores points. Win 2, draw 1; after two wins in a row points double.',
  'In corso': 'Live', 'Concluso': 'Finished', 'fino a domenica a mezzanotte': 'until Sunday midnight',
  'Ancora nessuno qui. Gioca la sfida di oggi e apri la classifica.': 'Nobody here yet. Play today’s challenge and open the ranking.',
  'Ancora nessuno qui. Gioca partite classificate di sabato o domenica per entrare nel torneo.': 'Nobody here yet. Play rated games on Saturday or Sunday to enter the tournament.',
  'Ancora nessuno qui. Gioca una partita classificata per comparire.': 'Nobody here yet. Play a rated game to appear.',
  // Community
  'Una sfida nuova ogni giorno, la classifica e i traguardi da raggiungere.': 'A new challenge every day, the ranking and achievements to unlock.',
  'Carico la sfida…': 'Loading challenge…', 'Col bianco': 'As White', 'Col nero': 'As Black', 'Gioca la sfida': 'Play the challenge', 'Rigioca per allenarti': 'Replay to practise',
  'Posizione vinta: vinci col minor numero di mosse. Per la classifica conta solo il primo tentativo.': 'A won position: win in as few moves as possible. Only your first attempt counts for the ranking.',
  'Senza account la sfida non entra in classifica.': 'Without a profile the challenge isn’t ranked.', 'Il circolo oggi': 'The club today', 'membri': 'members',
  'partite in 24 ore': 'games in 24 hours', 'alla sfida di oggi': 'in today’s challenge', 'Invita un amico': 'Invite a friend', 'Traguardi': 'Achievements',
  'Torneo del weekend': 'Weekend tournament', 'Sabato e domenica': 'Sat and Sun', 'Vedi la classifica del torneo': 'See the tournament ranking',
  'Tutte le partite classificate del weekend, contro l’avversario o contro gli amici, valgono punti: vittoria 2, patta 1. Dopo due vittorie di fila sei in serie e i punti raddoppiano finché non perdi o pareggi.': 'Every rated game at the weekend, against the computer or friends, scores points: win 2, draw 1. After two wins in a row you’re on a streak and points double until you lose or draw.',
  'Prima partita': 'First game', 'Gioca la tua prima partita': 'Play your first game', 'Prima vittoria': 'First win', 'Batti l’avversario': 'Beat your opponent',
  'Habitué': 'Regular', 'Gioca 10 partite': 'Play 10 games', 'Di casa al circolo': 'Club regular', 'Gioca 50 partite': 'Play 50 games', 'In serie': 'On a streak',
  'Vinci 3 partite di fila': 'Win 3 games in a row', 'Quota 1000': 'Rating 1000', 'Raggiungi livello 1000': 'Reach rating 1000', 'Quota 1400': 'Rating 1400',
  'Raggiungi livello 1400': 'Reach rating 1400', 'Quota 1800': 'Rating 1800', 'Raggiungi livello 1800': 'Reach rating 1800', 'Sfida vinta': 'Challenge won',
  'Vinci una sfida del giorno': 'Win a daily challenge', 'Mano ferma': 'Steady hand', 'Precisione oltre il 90%': 'Accuracy above 90%', 'Studioso': 'Scholar',
  'Risolvi 10 esercizi': 'Solve 10 puzzles', 'Rimonta': 'Upset', 'Batti un avversario 150 punti sopra': 'Beat an opponent rated 150 points higher',
  // Sfida un amico
  'Sfida un amico': 'Challenge a friend', 'Nuovo': 'New', 'Crea il profilo per sfidare gli amici': 'Create a profile to challenge friends',
  'Gioca contro chi vuoi con un link: ognuno muove dal suo telefono, quando vuole. Il server controlla ogni mossa.': 'Play anyone with a link: each of you moves from your own phone, whenever you like. The server checks every move.',
  'Crea un invito e mandalo su WhatsApp: ognuno muove dal suo telefono, anche in momenti diversi. Il server controlla ogni mossa e aggiorna il livello di entrambi.': 'Create an invite and send it on WhatsApp: each of you moves from your own phone, even at different times. The server checks every move and updates both ratings.',
  'Crea un invito': 'Create an invite', 'Codice invito': 'Invite code', 'In attesa dell’amico': 'Waiting for your friend', 'In attesa': 'Waiting',
  'Partita con un amico': 'Game with a friend', 'Manda questo invito al tuo amico. La partita parte appena lo apre.': 'Send this invite to your friend. The game starts as soon as they open it.',
  'Invia l’invito': 'Send invite', 'Annulla l’invito': 'Cancel invite', 'Annullare l’invito?': 'Cancel the invite?', 'Il link non funzionerà più.': 'The link will stop working.',
  'Fai la tua mossa: il tuo amico la vedrà subito.': 'Make your move: your friend will see it right away.',
  'Puoi chiudere l’app: la partita resta qui e la ritrovi in Gioca.': 'You can close the app: the game stays here and you’ll find it in Play.',
  'Chiedi la vittoria': 'Claim the win', 'In attesa della mossa': 'Waiting for the move', 'Apri': 'Open', 'Mossa migliore:': 'Best move:', '(evidenziata).': '(highlighted).', 'Italiano': 'Italiano', 'English': 'English',
  'Gioco a scacchi su Scacco Matto: l’avversario cresce con te e c’è una sfida nuova ogni giorno. Entra nella community:': 'I play chess on Scacco Matto: the opponent grows with you and there’s a new challenge every day. Join the community:',
  'La partita conta come persa e il tuo amico vince.': 'The game counts as a loss and your friend wins.',
  'Partita iniziata. In bocca al lupo!': 'Game on. Good luck!', 'Il codice ha 6 caratteri.': 'The code has 6 characters.',
  'Crea il profilo per accettare la sfida: ci vuole un minuto.': 'Create a profile to accept the challenge: it takes a minute.',
  // Profilo
  'Entra nella community': 'Join the community', 'Scegli solo un nome. Niente email, niente password, niente pubblicità.': 'Just pick a name. No email, no password, no ads.',
  'Crea il tuo profilo': 'Create your profile', 'Nome in classifica': 'Ranking name', 'es. Torre_Romana': 'e.g. Roman_Rook', 'Il tuo livello di partenza': 'Your starting level',
  'Livello di partenza': 'Starting level', 'Principiante': 'Beginner', 'Base': 'Basic', 'Club': 'Club', 'Esperto': 'Expert', 'Simbolo': 'Symbol',
  'Ho almeno 14 anni e ho letto l’': 'I am at least 14 and have read the ', 'informativa privacy': 'privacy notice',
  '. Il mio nome e i risultati saranno visibili in classifica.': '. My name and results will be visible in the ranking.', 'Crea il profilo': 'Create profile',
  'Hai già un profilo?': 'Already have a profile?', 'Inserisci il codice personale che hai ricevuto quando l’hai creato.': 'Enter the personal code you received when you created it.',
  'Codice personale': 'Personal code', 'Usa questo codice': 'Use this code', 'Tema della scacchiera': 'Board theme', 'Suoni': 'Sounds', 'Lingua': 'Language',
  'Senza profilo il tuo livello resta solo su questo dispositivo.': 'Without a profile your rating stays on this device only.', 'Privacy': 'Privacy',
  'Indaco': 'Indigo', 'Menta': 'Mint', 'Cielo': 'Sky', 'Corallo': 'Coral', 'Lavanda': 'Lavender', 'Sabbia': 'Sand', 'Grafite': 'Graphite', 'Classico': 'Classic',
  'Il tuo codice personale': 'Your personal code', 'È la chiave del tuo profilo: serve per usarlo su un altro dispositivo. Conservalo, per esempio nelle Password di iPhone, e non condividerlo.': 'It’s the key to your profile: you need it to use it on another device. Keep it safe, for example in iPhone Passwords, and don’t share it.',
  'I tuoi dati': 'Your data', 'Salviamo solo il nome scelto, il livello e le partite, su server in Europa. Nessuna email, nessun tracciamento.': 'We store only your chosen name, rating and games, on servers in Europe. No email, no tracking.',
  'Scarica i miei dati': 'Download my data', 'Esci da questo dispositivo': 'Sign out on this device', 'Elimina il profilo': 'Delete profile',
  'Uscire da questo dispositivo?': 'Sign out on this device?', 'Il profilo resta attivo. Per rientrare ti servirà il codice personale.': 'Your profile stays active. You’ll need your personal code to sign back in.',
  'Eliminare il profilo?': 'Delete your profile?', 'Cancelliamo subito e per sempre nome, livello e partite dai nostri server. Non si può annullare.': 'We immediately and permanently erase your name, rating and games from our servers. This can’t be undone.',
  'Elimina per sempre': 'Delete forever', 'Benvenuto nel circolo': 'Welcome to the club', 'Copia il codice': 'Copy code', 'L’ho salvato': 'I’ve saved it',
  'Questo è il tuo codice personale. Ti serve per usare il profilo su un altro dispositivo: salvalo adesso, per esempio nelle Password di iPhone.': 'This is your personal code. You need it to use your profile on another device: save it now, for example in iPhone Passwords.',
  'Codice copiato.': 'Code copied.', 'Profilo eliminato.': 'Profile deleted.', 'Link copiato. Incollalo dove vuoi.': 'Link copied. Paste it wherever you like.',
  'Per continuare accetta l’informativa privacy.': 'To continue, accept the privacy notice.',
  'Il nome deve avere da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso.': 'Names need 3 to 20 characters: letters, digits, dot, hyphen or underscore.',
  'Il codice ha 4 gruppi di 5 caratteri separati da trattini.': 'The code has 4 groups of 5 characters separated by hyphens.',
  'Codice non riconosciuto. Controlla di averlo scritto bene.': 'Code not recognised. Check you typed it correctly.',
  // Messaggi del server e di rete
  'Connessione assente. La partita resta salvata su questo dispositivo.': 'No connection. The game stays saved on this device.',
  'Entra nella community per usare questa funzione.': 'Join the community to use this feature.', 'Qualcosa non ha funzionato. Riprova.': 'Something went wrong. Please try again.',
  'Questo nome è già usato. Scegline un altro.': 'This name is taken. Choose another.', 'Questo nome non è disponibile.': 'This name isn’t available.',
  'Troppe registrazioni da questa rete. Riprova tra un’ora.': 'Too many sign-ups from this network. Try again in an hour.',
  'Hai registrato troppe partite in un’ora. Riprova più tardi.': 'Too many games recorded in an hour. Try again later.',
  'Hai già giocato la sfida di oggi. Torna domani.': 'You’ve already played today’s challenge. Come back tomorrow.',
  'La partita non risulta valida e non è stata registrata.': 'The game isn’t valid and wasn’t recorded.', 'Codice personale non valido.': 'Invalid personal code.',
  'Troppe richieste. Riprova tra qualche minuto.': 'Too many requests. Try again in a few minutes.', 'Errore del server. Riprova tra poco.': 'Server error. Try again shortly.',
  'Invito non trovato. Controlla il codice.': 'Invite not found. Check the code.', 'Questa partita è già iniziata con un altro giocatore.': 'This game has already started with another player.',
  'Hai già 5 inviti in attesa. Annullane uno per crearne un altro.': 'You already have 5 pending invites. Cancel one to create another.',
  'Hai creato troppi inviti. Riprova tra un’ora.': 'Too many invites created. Try again in an hour.', 'Partita non trovata.': 'Game not found.',
  'La posizione è cambiata. Aggiorno la partita.': 'The position changed. Refreshing the game.', 'Non è il tuo turno.': 'It’s not your turn.', 'Mossa non valida.': 'Illegal move.',
  'La partita non è in corso.': 'The game isn’t in progress.', 'Puoi chiedere la vittoria solo se l’avversario non muove da 3 giorni.': 'You can claim the win only if your opponent hasn’t moved for 3 days.',
  'Il motore non si è avviato. Ricarica la pagina.': 'The engine didn’t start. Reload the page.', 'Il motore non risponde. Ricarica la pagina.': 'The engine isn’t responding. Reload the page.',
  'Scegli il pezzo per la promozione': 'Choose the promotion piece',
  // Sfida del giorno
  'Donna contro re': 'Queen versus king', 'Il matto del barbiere': 'Scholar’s mate', 'Le due torri': 'The two rooks', 'Una donna di vantaggio': 'A queen up',
  'L’ultima traversa': 'Back-rank mate', 'Torre contro re': 'Rook versus king', 'Col nero, donna in più': 'As Black, a queen up', 'Italiana con un cavallo in più': 'Italian Game, a knight up',
  'Torre in più nel finale': 'A rook up in the endgame', 'Col nero, torre contro re': 'As Black, rook versus king', 'Una torre di vantaggio': 'A rook up', 'Due donne, matto veloce': 'Two queens, quick mate',
  'Spingi il re nemico sul bordo con la donna, poi avvicina il tuo re.': 'Drive the enemy king to the edge with the queen, then bring your king closer.',
  'Guarda la casa f7: è difesa solo dal re.': 'Look at f7: only the king defends it.', 'Usa le torri a scala: una taglia la traversa, l’altra dà scacco.': 'Use the rooks like a ladder: one cuts off the rank, the other checks.',
  'Sviluppa i pezzi senza fretta: il vantaggio è enorme, evita solo i rischi.': 'Develop calmly: your advantage is huge, just avoid risks.', 'Il re nero è chiuso dai suoi pedoni.': 'The black king is boxed in by its own pawns.',
  'Taglia il re nemico con la torre e usa l’opposizione dei re.': 'Cut off the enemy king with the rook and use king opposition.', 'Il bianco muove per primo: rispondi con calma e sviluppa.': 'White moves first: reply calmly and develop.',
  'Arrocca e attacca il centro: il pezzo in più farà la differenza.': 'Castle and hit the centre: the extra piece will tell.', 'Attacca i pedoni da dietro e porta il re verso il centro.': 'Attack the pawns from behind and bring your king to the centre.',
  'Stessa tecnica: taglia e spingi il re bianco sul bordo.': 'Same technique: cut off and drive the white king to the edge.', 'Apri le colonne: le torri amano le linee aperte.': 'Open the files: rooks love open lines.',
  'Con due donne il matto arriva in poche mosse: cercalo.': 'With two queens mate comes in a few moves: find it.',
  // Pagina privacy
  'Torna a Scacco Matto': 'Back to Scacco Matto', 'Informativa privacy': 'Privacy notice', 'In breve': 'In short', 'Chi tratta i dati': 'Who processes the data',
  'Quali dati e perché': 'Which data and why', 'Dato': 'Data', 'Scopo': 'Purpose', 'Base giuridica': 'Legal basis', 'Cosa resta sul tuo dispositivo': 'What stays on your device',
  'Chi ci aiuta a fornire il servizio': 'Who helps us provide the service', 'Per quanto tempo': 'How long', 'Età minima': 'Minimum age', 'I tuoi diritti': 'Your rights', 'Sicurezza': 'Security',
  'Aggiornata il 30 dicembre 2026 · ai sensi degli articoli 13 e 14 del Regolamento UE 2016/679 (GDPR)': 'Updated 30 December 2026 · under Articles 13 and 14 of EU Regulation 2016/679 (GDPR)',
  'Puoi giocare senza creare un profilo: in quel caso nessun dato lascia il tuo dispositivo.': 'You can play without a profile: then no data leaves your device.',
  'Se crei un profilo salviamo solo il nome che scegli, il simbolo, il livello e le partite. Niente email, telefono o password.': 'If you create a profile we store only your chosen name, symbol, rating and games. No email, phone or password.',
  'I dati sono conservati su server nell’Unione Europea. Non usiamo cookie di profilazione, pubblicità o strumenti di analisi.': 'Data is kept on servers in the European Union. We use no profiling cookies, ads or analytics.',
  'Puoi scaricare i tuoi dati o eliminare il profilo in ogni momento dalla pagina Profilo.': 'You can download your data or delete your profile at any time from the Profile page.',
  'Il titolare del trattamento è il gestore di Scacco Matto, progetto personale e gratuito senza scopo di lucro. Per qualsiasi richiesta puoi scrivere tramite la pagina': 'The data controller is the operator of Scacco Matto, a free, non-profit personal project. For any request you can write via the',
  'Segnalazioni del progetto su GitHub': 'project’s issues page on GitHub', 'Nome in classifica e simbolo': 'Ranking name and symbol', 'Mostrarti in classifica e nella community': 'Showing you in the ranking and community',
  'Esecuzione del servizio che chiedi (art. 6.1.b)': 'Performance of the service you request (Art. 6.1.b)', 'Livello, risultati, mosse delle partite, precisione, date': 'Rating, results, game moves, accuracy, dates',
  'Calcolare il tuo livello, la classifica e la sfida del giorno': 'Calculating your rating, the ranking and the daily challenge', 'Esecuzione del servizio (art. 6.1.b)': 'Performance of the service (Art. 6.1.b)',
  'Impronta del codice personale (non il codice)': 'Fingerprint of your personal code (not the code)', 'Riconoscerti senza password': 'Recognising you without a password',
  'Indirizzo IP, solo in forma cifrata e temporanea': 'IP address, hashed and temporary only', 'Bloccare abusi e invii automatici': 'Blocking abuse and automated submissions',
  'Legittimo interesse alla sicurezza (art. 6.1.f)': 'Legitimate interest in security (Art. 6.1.f)',
  'L’indirizzo IP non viene mai salvato in chiaro: ne conserviamo un’impronta cifrata con una chiave che cambia ogni giorno, cancellata dopo 48 ore.': 'Your IP address is never stored in clear: we keep a hashed fingerprint with a key that changes daily, deleted after 48 hours.',
  'L’avversario adatta la difficoltà ai tuoi risultati. È un calcolo automatico sul gioco, senza alcun effetto giuridico o di altro tipo su di te.': 'The opponent adapts its difficulty to your results. It’s an automated calculation about the game, with no legal or similar effect on you.',
  'Nella memoria del browser salviamo il codice personale, le impostazioni, gli esercizi creati dai tuoi errori e, se giochi senza profilo, il tuo livello. Sono dati tecnici necessari al funzionamento: non servono a tracciarti e non richiedono consenso. Puoi cancellarli dalle impostazioni del browser.': 'In your browser’s storage we keep your personal code, settings, puzzles from your mistakes and, if you play without a profile, your rating. This is technical data needed for the app to work: it isn’t used to track you and needs no consent. You can clear it in your browser settings.',
  'gestisce il server della community e il database, con dati vincolati alla giurisdizione UE.': 'runs the community server and database, with data bound to EU jurisdiction.',
  'ospita le pagine del sito. Come ogni sito web, riceve l’indirizzo IP per consegnarle.': 'hosts the site’s pages. Like any website, it receives your IP address to deliver them.',
  'Questi fornitori agiscono come responsabili del trattamento secondo i loro accordi sulla protezione dei dati. Non vendiamo né cediamo dati a nessuno.': 'These providers act as processors under their data-protection agreements. We never sell or share data with anyone.',
  'Finché tieni il profilo. Se elimini il profilo cancelliamo subito tutto. I profili inattivi da 24 mesi vengono cancellati in automatico.': 'As long as you keep your profile. If you delete it we erase everything immediately. Profiles inactive for 24 months are deleted automatically.',
  'Per creare un profilo devi avere almeno 14 anni, come prevede la legge italiana. Sotto i 14 anni puoi giocare senza profilo.': 'You must be at least 14 to create a profile, as Italian law requires. Under 14 you can play without a profile.',
  'Puoi chiedere accesso, copia, rettifica, cancellazione, limitazione e opposizione, e la portabilità dei dati. Copia e cancellazione sono disponibili subito nella pagina Profilo. Puoi anche presentare reclamo al': 'You can request access, a copy, rectification, erasure, restriction, objection and data portability. Copy and erasure are available immediately on the Profile page. You can also lodge a complaint with the',
  'Nelle partite tra membri il tuo avversario vede il tuo nome, il tuo livello e le tue mosse. Gli inviti non accettati vengono cancellati dopo 14 giorni.': 'In games between members your opponent sees your name, rating and moves. Invites that are never accepted are deleted after 14 days.',
  'Garante per la protezione dei dati personali': 'Italian Data Protection Authority (Garante)',
  'Le comunicazioni sono cifrate (HTTPS). Il codice personale non viene salvato sul server, solo la sua impronta. Il sito non carica risorse da altri domini, quindi nessun terzo riceve dati mentre giochi.': 'All traffic is encrypted (HTTPS). Your personal code isn’t stored on the server, only its fingerprint. The site loads nothing from other domains, so no third party receives data while you play.',
  'Scacco Matto – scacchi che crescono con te': 'Scacco Matto – chess that grows with you', 'Informativa privacy – Scacco Matto': 'Privacy notice – Scacco Matto',
};

const PATTERNS = [
  [/^Mossa (\d+) di (\d+)$/, 'Move $1 of $2'], [/^(\d+) momenti commentati$/, '$1 commented moments'], [/^(\d+) indovinate$/, '$1 guessed'],
  [/^su (\d+) punti$/, 'of $1 points'], [/^(\d+) di (\d+)$/, '$1 of $2'], [/^(\d+) partite$/, '$1 games'], [/^Esercizi risolti: (\d+)$/, 'Puzzles solved: $1'],
  [/^Esercizio (\d+) di (\d+)$/, 'Puzzle $1 of $2'], [/^Record (\d+)%$/, 'Best $1%'], [/^Partita completata: (\d+)%$/, 'Game complete: $1%'],
  [/^(\d+) vinte · (\d+) patte · (\d+) perse · serie migliore (\d+)$/, '$1 won · $2 drawn · $3 lost · best streak $4'],
  [/^membro dal (.+)$/, 'member since $1'], [/^(\d+)° in classifica · membro dal (.+)$/, '#$1 in the ranking · member since $2'],
  [/^Il tuo livello (\d+), avversario (\d+)$/, 'Your rating $1, opponent $2'], [/^Simbolo (\w)$/, 'Symbol $1'],
  [/^avversario (\d+)( · precisione (\d+)%)?$/, (m, a, b, c) => `opponent ${a}${c ? ` · accuracy ${c}%` : ''}`],
  [/^(\d+) partite · livello (\d+)( · in serie)?$/, (m, a, b, c) => `${a} games · rating ${b}${c ? ' · on a streak' : ''}`],
  [/^(vinta|patta|persa)( · precisione (\d+)%)?$/, (m, a, b, c) => `${{ vinta: 'won', patta: 'drawn', persa: 'lost' }[a]}${c ? ` · accuracy ${c}%` : ''}`],
  [/^(\d+) mosse$/, '$1 moves'], [/^(\d+) pt$/, '$1 pts'],
  [/^(In attesa dell’amico|Hai vinto|Hai perso|Patta|Tocca a te|Tocca all’avversario) · (\d+) mosse$/, (m, a, b) => `${tr(a)} · ${b} moves`],
  [/^Già giocata oggi · (vinta in (\d+) mosse|patta|persa)$/, (m, a, b) => `Already played today · ${b ? `won in ${b} moves` : a === 'patta' ? 'drawn' : 'lost'}`],
  [/^Il prossimo torneo inizia sabato · (.+)$/, 'The next tournament starts Saturday · $1'], [/^fino a domenica a mezzanotte · (.+)$/, 'until Sunday midnight · $1'],
  [/^Invito (\w{6})$/, 'Invite $1'], [/^Gioca come (.+)$/, 'Play as $1'], [/^Sei (.+)$/, 'You are $1'],
  [/^Quale mossa ha giocato (.+)\? Mossa del campione 3 punti, alternativa equivalente 2\.$/, 'Which move did $1 play? The champion’s move scores 3, an equally good alternative 2.'],
  [/^Anche (\S+) va bene\. (.+) ha giocato (\S+)\.$/, '$1 works too. $2 played $3.'], [/^(.+) ha giocato (\S+)$/, '$1 played $2'],
  [/^(\S+) è proprio la mossa giocata\.( (.+))?$/, (m, a, b, c) => `${a} is exactly the move played.${c ? ' ' + tr(c) : ''}`],
  [/^La tua (\S+) era meno forte\. Guarda la mossa giusta sulla scacchiera\.$/, 'Your $1 was weaker. See the right move on the board.'],
  [/^Fine della partita · (.+)$/, 'End of game · $1'], [/^Ti sto allenando su: (.+)$/, (m, a) => 'Training you on: ' + a.split(', ').map((x) => MOTIF[x] || op(x)).join(', ')],
  [/^(.+) · (\d+)$/, (m, a, b) => (MOTIF[a] ? `${MOTIF[a]} · ${b}` : m)],
  [/^(Scacco matto|Abbandono|Patta|Stallo|Ripetizione di posizione|Materiale insufficiente|Sfida del giorno) · (.+)$/, (m, a, b) => `${tr(a)} · ${op(tr(b))}`],
  [/^Trova la mossa migliore · (\w+)$/, (m, a) => `Find the best move · ${PH[a] || a}`],
  [/^contro (.+)$/, 'vs $1'],
  [/^(.+) – (Duca di Brunswick e Conte Isouard|Amatore)$/, (m, a, b) => `${a} – ${EXACT[b]}`], [/^Bentornato, (.+)$/, 'Welcome back, $1'],
  // Spiegazioni degli errori
  [/^Qui c’era lo scacco matto in (\d+): (\S+)\.$/, 'There was mate in $1 here: $2.'],
  [/^Questa mossa permette all’avversario di darti scacco matto in (\d+)\. Era meglio (\S+)\.$/, 'This move lets your opponent mate you in $1. $2 was better.'],
  [/^Il tuo (\w+) in (\w\d) è (appena mosso|rimasto senza difesa): l’avversario può prenderlo con (\S+)\. Era meglio (\S+)\.$/,
    (m, p, s, w, r, b) => `Your ${pc(p)} on ${s} ${w === 'appena mosso' ? 'was just moved there and' : 'was left undefended and'} can be taken with ${r}. ${b} was better.`],
  [/^Potevi catturare il (\w+) in (\w\d) con (\S+)\.$/, (m, p, s, b) => `You could have taken the ${pc(p)} on ${s} with ${b}.`],
  [/^Con (\S+) davi scacco e prendevi l’iniziativa\.$/, '$1 gave check and took the initiative.'],
  [/^Questa mossa peggiora la tua posizione\. La mossa migliore era (\S+)\.$/, 'This move worsens your position. The best move was $1.'],
  [/^(\S+) è la mossa migliore\.$/, '$1 is the best move.'],
  [/^(Tu|Avversario): (\S+)$/, (m, a, b) => `${a === 'Tu' ? 'You' : 'Opponent'}: ${b}`],
  [/^(Hai vinto|Hai perso|Patta) a Scacco Matto( con precisione (\d+)%)?\. Gioca anche tu:$/, (m, a, b, c) => `${tr(a)} on Scacco Matto${c ? ` with ${c}% accuracy` : ''}. Play too:`],
  [/^(.+) ti sfida a scacchi su Scacco Matto\. Apri il link per giocare \(codice (\w+)\):$/, '$1 challenges you to chess on Scacco Matto. Open the link to play (code $2):'],
  // Etichette di accessibilità delle case
  [/^(\w\d), (\w+) (bianco|nero)$/, (m, s, p, c) => `${s}, ${c === 'bianco' ? 'white' : 'black'} ${pc(p)}`], [/^(\w\d), vuota$/, '$1, empty'],
  [/^Ho rigiocato "(.+)" al posto di (.+) su Scacco Matto: (\d+)%\. Prova anche tu:$/, (m, a, b, c) => `I replayed “${tr(a)}” as ${b} on Scacco Matto: ${c}%. Try it:`],
];

const cache = new Map();
export function tr(text) {
  if (!text) return text;
  const key = text.trim();
  if (!key) return text;
  if (cache.has(key)) return text.replace(key, cache.get(key));
  let out = EXACT[key];
  if (out === undefined && OPEN[key]) out = OPEN[key];
  if (out === undefined && MOTIF[key]) out = MOTIF[key];
  if (out === undefined) {
    for (const [re, rep] of PATTERNS) { if (re.test(key)) { out = key.replace(re, rep); break; } }
  }
  if (out === undefined) out = key;
  cache.set(key, out);
  return text.replace(key, out);
}

const ATTRS = ['placeholder', 'aria-label', 'title'];
const done = new WeakMap();
function translateNode(n) {
  if (n.nodeType === 3) {
    const v = n.nodeValue;
    if (done.get(n) === v) return;
    const t = tr(v);
    if (t !== v) n.nodeValue = t;
    done.set(n, n.nodeValue);
    return;
  }
  if (n.nodeType !== 1 || n.closest('[data-noi18n]')) return;
  for (const a of ATTRS) if (n.hasAttribute(a)) { const v = n.getAttribute(a); const t = tr(v); if (t !== v) n.setAttribute(a, t); }
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let c = w.nextNode();
  while (c) {
    if (c.nodeType === 3) translateNode(c);
    else for (const a of ATTRS) if (c.hasAttribute(a)) { const v = c.getAttribute(a); const t = tr(v); if (t !== v) c.setAttribute(a, t); }
    c = w.nextNode();
  }
}

export function startI18n() {
  const lang = getLang();
  document.documentElement.lang = lang;
  if (lang !== 'en') return;
  document.title = tr(document.title);
  translateNode(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') translateNode(m.target);
      else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v) { const t = tr(v); if (t !== v) m.target.setAttribute(m.attributeName, t); } }
      else m.addedNodes.forEach(translateNode);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// Testi usati fuori dal DOM (condivisione)
export const t = (s) => (getLang() === 'en' ? tr(s) : s);
