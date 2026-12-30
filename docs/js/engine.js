// Stockfish nel browser (WebAssembly, un solo thread) con coda di richieste.
export class Engine {
  constructor(url = 'engine/stockfish.js') {
    this.url = url;
    this.queue = Promise.resolve();
    this.listeners = new Set();
    this.ready = null;
  }

  start() {
    if (this.ready) return this.ready;
    this.worker = new Worker(this.url);
    this.worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : '';
      for (const l of [...this.listeners]) l(line);
    };
    this.ready = (async () => {
      this.send('uci');
      await this.until((l) => l === 'uciok');
      this.send('setoption name Hash value 16');
      this.send('isready');
      await this.until((l) => l === 'readyok');
    })();
    return this.ready;
  }

  send(cmd) { this.worker.postMessage(cmd); }

  until(pred, onLine) {
    return new Promise((resolve) => {
      const f = (l) => {
        if (onLine) onLine(l);
        if (pred(l)) { this.listeners.delete(f); resolve(l); }
      };
      this.listeners.add(f);
    });
  }

  // Analizza una posizione. Restituisce le linee migliori ordinate (punteggi dal lato che muove).
  analyse(fen, { depth = 10, multipv = 1, movetime } = {}) {
    const job = async () => {
      await this.start();
      const lines = new Map();
      this.send('ucinewgame');
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send('position fen ' + fen);
      this.send(movetime ? `go depth ${depth} movetime ${movetime}` : `go depth ${depth}`);
      const best = await this.until((l) => l.startsWith('bestmove'), (l) => {
        if (!l.startsWith('info') || !l.includes(' pv ')) return;
        const mpv = Number((l.match(/ multipv (\d+)/) || [0, 1])[1]);
        const sc = l.match(/ score (cp|mate) (-?\d+)/);
        const pv = l.split(' pv ')[1].split(' ');
        if (!sc) return;
        const mate = sc[1] === 'mate' ? Number(sc[2]) : null;
        const cp = mate !== null ? (mate > 0 ? 10000 - mate * 10 : -10000 - mate * 10) : Number(sc[2]);
        lines.set(mpv, { move: pv[0], pv, cp, mate });
      });
      const out = [...lines.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      const bm = best.split(' ')[1];
      if (!out.length && bm && bm !== '(none)') out.push({ move: bm, pv: [bm], cp: 0, mate: null });
      return out;
    };
    const p = this.queue.then(job, job);
    this.queue = p.catch(() => {});
    return p;
  }
}
