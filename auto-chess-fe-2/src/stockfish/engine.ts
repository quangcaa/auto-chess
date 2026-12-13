/*!
 * Stockfish.js (http://github.com/nmrugg/stockfish.js)
 * License: GPL
 */

/*
 * Description of the universal chess interface (UCI)  https://gist.github.com/aliostad/f4470274f39d29b788c1b09519e67372/
 */

export default class Engine {
  private worker = new Worker("/stockfish.js");
  private pending = false;

  constructor() {
    this.worker.postMessage("uci");
    this.worker.postMessage("isready");
  }

  get thinking() {
    return this.pending;
  }

  evaluatePosition(fen: string, depth: number, onMove: (move: string) => void) {
    if (this.pending) return;
    this.pending = true;
    this.worker.onmessage = ({ data }) => {
      const bestMove = String(data).match(/^bestmove\s+(\S+)/)?.[1];
      if (!bestMove) return;

      this.worker.onmessage = null;
      this.pending = false;
      if (bestMove !== "(none)" && bestMove !== "0000") onMove(bestMove);
    };
    this.worker.postMessage(`position fen ${fen}`);
    this.worker.postMessage(`go depth ${Math.min(depth, 24)}`);
  }

  terminate() {
    this.worker.onmessage = null;
    this.worker.terminate();
  }
}
