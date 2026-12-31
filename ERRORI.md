# Registro errori (da rileggere prima di ogni lavoro)

| Data | Errore | Causa | Regola |
|---|---|---|---|
| 2026-12-30 | Casa a1 chiara sulla scacchiera | Condizione colore invertita | Testare a1 scura / h1 chiara |
| 2026-12-30 | Scroll orizzontale su smartphone | Griglia a 2 colonne forzata sotto 520 px | Le griglie di schede diventano 1 colonna sotto 760 px |
| 2026-12-30 | Endpoint /api/daily bloccato dal proxy di rete | Filtro esterno sul percorso | Usare /api/daily/ e testare sempre l'API pubblicata |
| 2026-12-30 | Test browser bloccati dalla CSP | wait_for_function usa eval | Contesto di test con bypass_csp |
| 2026-12-30 | Sito 404 dopo l'attivazione di Pages | Il repository si chiama Scacco-Matto (maiuscole) e l'indirizzo di Pages distingue maiuscole e minuscole | Leggere il nome esatto dal deployment prima di scrivere i link |
| 2026-12-30 | Grafica giudicata spenta e troppo classica | Ho seguito troppo l'estetica tradizionale degli scacchi (serif, travertino) | Partire da colori pieni e un carattere moderno; il tema degli scacchi si esprime nei contenuti, non nel vecchio stile |
| 2026-12-31 | Commenti agganciati alla mossa sbagliata | Confusione tra indice della semimossa e numero di mossa | Stampare la mossa di ogni nota e verificarla prima di pubblicare |
| 2026-12-31 | La lista mosse faceva scorrere tutta la pagina | scrollIntoView agisce anche sulla finestra | Scorrere solo il contenitore con scrollTop |
| 2026-12-31 | Chi invita non vedeva partire la partita | Il controllo periodico guardava solo il numero di mosse, non lo stato | Confrontare sempre stato + mosse |
| 2026-12-31 | Profili di prova rimasti nel database | Script di test interrotti prima della cancellazione | Pulire i dati di prova a fine test e controllare il database prima di chiudere |
| 2026-12-31 | Lo sconfitto non vedeva la fine della partita | Il server salva la mossa e chiude la partita in due passaggi; il controllo si fermava in mezzo | Continuare a controllare finché il server non conferma la fine |
| 2026-12-31 | Test browser in inglese per errore | Chromium di test ha lingua en-US e l’app sceglie l’inglese da sola | Fissare locale it-IT nei test |
