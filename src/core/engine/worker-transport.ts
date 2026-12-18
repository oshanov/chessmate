import type { UciTransport } from './uci-engine';

/** Path of the Stockfish build copied into `public/engine/` by `scripts/copy-engine.mjs`. */
export const STOCKFISH_WORKER_URL = '/engine/stockfish-19-lite-single.js';

/** Run a UCI engine in a browser web worker, so the page stays responsive while it thinks. */
export function createWorkerTransport(url: string = STOCKFISH_WORKER_URL): UciTransport {
  const worker = new Worker(url);
  const transport: UciTransport = {
    onLine: null,
    onError: null,
    send: (command) => worker.postMessage(command),
    terminate: () => worker.terminate(),
  };
  worker.onmessage = (event: MessageEvent) => transport.onLine?.(String(event.data));
  worker.onerror = (event: ErrorEvent) => {
    event.preventDefault();
    transport.onError?.(new Error(event.message || 'Engine worker failed to load'));
  };
  return transport;
}

/** True where Stockfish can run: a browser with web workers and WebAssembly. */
export function canRunStockfish(): boolean {
  return typeof Worker !== 'undefined' && typeof WebAssembly === 'object';
}
