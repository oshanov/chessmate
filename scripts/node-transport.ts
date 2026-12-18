/// <reference types="node" />
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';

import type { UciTransport } from '../src/core/engine/uci-engine';

const require = createRequire(import.meta.url);

/**
 * Same lite single-threaded Stockfish build as the website, run as a Node child process speaking UCI over
 * stdin/stdout (for calibration and smoke tests).
 */
export function createNodeTransport(): UciTransport {
  const { findEngine } = require('stockfish') as { findEngine: (flavor: string) => string };
  const child = spawn(process.execPath, [findEngine('lite-single')], { stdio: ['pipe', 'pipe', 'inherit'] });
  const transport: UciTransport = {
    onLine: null,
    onError: null,
    send: (command) => child.stdin.write(`${command}\n`),
    terminate: () => {
      child.stdin.end();
      child.kill();
    },
  };
  createInterface({ input: child.stdout }).on('line', (line) => transport.onLine?.(line));
  child.on('error', (err) => transport.onError?.(err));
  child.on('exit', (code, sig) => {
    if (sig !== 'SIGTERM' && code !== 0) transport.onError?.(new Error(`Engine exited with ${code ?? sig}`));
  });
  return transport;
}
