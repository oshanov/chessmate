import { describe, expect, it } from '@jest/globals';
import { Chess } from 'chess.js';

import { START_FEN, parseUci } from '@/core/chess';
import { EngineAbortedError, EngineNoMoveError, MockEngine, createEngine, getEngineInfo } from '@/core/engine';

describe('MockEngine', () => {
  it('returns a legal move', async () => {
    const engine = new MockEngine({ minDelayMs: 0, maxDelayMs: 0 });
    await engine.init();
    for (let i = 0; i < 20; i += 1) {
      const { move } = await engine.getMove({ fen: START_FEN });
      expect(() => new Chess(START_FEN).move(parseUci(move))).not.toThrow();
    }
  });

  it('is deterministic with an injected random source', async () => {
    const engine = new MockEngine({ random: () => 0, minDelayMs: 0, maxDelayMs: 0 });
    const first = new Chess(START_FEN).moves({ verbose: true })[0]!;
    await expect(engine.getMove({ fen: START_FEN })).resolves.toEqual({ move: `${first.from}${first.to}` });
  });

  it('rejects when aborted', async () => {
    const engine = new MockEngine({ minDelayMs: 1000, maxDelayMs: 1000 });
    const controller = new AbortController();
    const promise = engine.getMove({ fen: START_FEN, signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toBeInstanceOf(EngineAbortedError);
  });

  it('rejects when there is no legal move', async () => {
    const engine = new MockEngine({ minDelayMs: 0, maxDelayMs: 0 });
    await expect(engine.getMove({ fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' })).rejects.toBeInstanceOf(EngineNoMoveError);
  });

  it('is labelled as a placeholder, never as AI', () => {
    expect(createEngine().info.isPlaceholder).toBe(true);
    expect(getEngineInfo().capabilities).toEqual({ strength: false, analysis: false });
  });
});
