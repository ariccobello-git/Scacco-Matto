# Scacco Matto

Scacchi nel browser con un avversario che cresce insieme a te, ti spiega gli errori e ti allena sui punti deboli. Community con classifica, sfida del giorno e traguardi. Gratis, senza pubblicità e senza tracciamento.

**Gioca:** https://ariccobello-git.github.io/scacco-matto/

## Come funziona

- **Livello adattivo**: un punteggio Elo calcolato dal server dopo ogni partita classificata; l’avversario gioca circa 70 punti sopra di te, si ammorbidisce dopo tre sconfitte e alza il livello dopo tre vittorie.
- **Gioco umano**: Stockfish 17.1 (WebAssembly, sul dispositivo) valuta più mosse; il bot ne sceglie una con probabilità che dipende dal livello e sbaglia di più nelle posizioni complicate.
- **Punti deboli**: ogni errore viene classificato per fase e per tipo e diventa un esercizio; col nero l’avversario ti porta nell’apertura dove fai meno punti.
- **Revisione**: precisione, andamento della partita e spiegazione in italiano dei tre momenti chiave.

## Struttura

| Cartella | Contenuto |
|---|---|
| `docs/` | Sito statico pubblicato su GitHub Pages |
| `worker/` | API su Cloudflare Workers + database D1 (giurisdizione UE) |
| `tests/` | Test di backend, motore, posizioni e browser |

## Privacy e sicurezza

Nessuna email o password: il profilo è un nome e un codice personale (sul server ne resta solo l’impronta). IP mai salvati in chiaro. Nessuna risorsa da domini esterni. Esportazione e cancellazione dei dati dall’app. Vedi `docs/privacy.html`.

## Test

```
npm install
node tests/worker.test.mjs     # regole e validazione partite
node tests/daily.test.mjs      # posizioni della sfida del giorno (Stockfish)
node tests/coach.test.mjs      # bot umano e revisione
node tests/api.test.mjs        # API pubblicate
python3 tests/e2e.py           # browser, 6 risoluzioni, chiaro e scuro
```

## Licenze

Codice sotto GPL-3.0 (necessaria per Stockfish). Stockfish.js © Nathan Rugg e autori di Stockfish (GPL-3.0). chess.js © Jeff Hlywa (BSD-2). Pezzi “cburnett” di Colin M.L. Burnett (CC BY-SA 3.0 / GPL). Font Fraunces e Instrument Sans (SIL OFL).
