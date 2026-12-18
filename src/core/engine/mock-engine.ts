import { Chess } from 'chess.js';

import { toUci } from '@/core/chess';

import {
  EngineAbortedError,
  EngineNoMoveError,
  type EngineInfo,
  type EngineMoveRequest,
  type EngineMoveResult,
  type EngineService,
} from './types';

export const MOCK_ENGINE_INFO: EngineInfo = {
  id: 'mock-random',
  name: 'Random Mover',
  description: 'Test opponent that plays random legal moves. It does not think and is not a real engine.',
  isPlaceholder: true,
  capabilities: { strength: false, analysis: false },
};

type MockEngineOptions = {
  /** Injected for deterministic tests. Defaults to Math.random. */
  random?: () => number;
  /** Artificial delay so moves do not appear instantly. */
  minDelayMs?: number;
  maxDelayMs?: number;
};

/**
 * Placeholder engine: plays a uniformly random legal move.
 * It does not evaluate positions and must be presented to users as such.
 */
export class MockEngine implements EngineService {
  readonly info: EngineInfo = MOCK_ENGINE_INFO;

  private readonly random: () => number;
  private readonly minDelayMs: number;
  private readonly maxDelayMs: number;
  private disposed = false;

  constructor(options: MockEngineOptions = {}) {
    this.random = options.random ?? Math.random;
    this.minDelayMs = options.minDelayMs ?? 350;
    this.maxDelayMs = options.maxDelayMs ?? 800;
  }

  async init(): Promise<void> {}

  async getMove({ fen, signal }: EngineMoveRequest): Promise<EngineMoveResult> {
    if (this.disposed) throw new Error('MockEngine used after dispose()');
    const moves = new Chess(fen).moves({ verbose: true });
    if (moves.length === 0) throw new EngineNoMoveError(fen);

    const pick = moves[Math.min(moves.length - 1, Math.floor(this.random() * moves.length))]!;
    const delay = this.minDelayMs + this.random() * (this.maxDelayMs - this.minDelayMs);
    await wait(delay, signal);
    return { move: toUci(pick) };
  }

  dispose(): void {
    this.disposed = true;
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new EngineAbortedError());
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new EngineAbortedError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
