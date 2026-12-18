import { describe, expect, it } from '@jest/globals';
import {
  getOutcome,
  groupMoves,
  isPromotionMove,
  legalTargets,
  materialSummary,
  pointToSquare,
  replay,
  resignationOutcome,
  squareToGrid,
  toUci,
} from '@/core/chess';
import { Chess } from 'chess.js';

describe('squares', () => {
  it('maps squares to the grid for both orientations', () => {
    expect(squareToGrid('a8', 'w')).toEqual({ col: 0, row: 0 });
    expect(squareToGrid('h1', 'w')).toEqual({ col: 7, row: 7 });
    expect(squareToGrid('a8', 'b')).toEqual({ col: 7, row: 7 });
    expect(squareToGrid('h1', 'b')).toEqual({ col: 0, row: 0 });
  });

  it('converts touch points to squares', () => {
    expect(pointToSquare(5, 5, 320, 'w')).toBe('a8');
    expect(pointToSquare(315, 315, 320, 'w')).toBe('h1');
    expect(pointToSquare(5, 5, 320, 'b')).toBe('h1');
    expect(pointToSquare(-1, 5, 320, 'w')).toBeNull();
    expect(pointToSquare(321, 5, 320, 'w')).toBeNull();
  });
});

describe('game helpers', () => {
  it('replays UCI moves and detects checkmate', () => {
    const chess = replay(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(getOutcome(chess)).toEqual({ result: '0-1', reason: 'checkmate', winner: 'b' });
  });

  it('throws on an illegal move during replay', () => {
    expect(() => replay(['e2e5'])).toThrow();
  });

  it('detects stalemate and insufficient material', () => {
    expect(getOutcome(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))?.reason).toBe('stalemate');
    expect(getOutcome(new Chess('8/8/8/4k3/8/8/8/4K3 w - - 0 1'))?.reason).toBe('insufficient-material');
  });

  it('returns null for an ongoing game', () => {
    expect(getOutcome(replay(['e2e4']))).toBeNull();
  });

  it('builds resignation outcomes', () => {
    expect(resignationOutcome('w')).toEqual({ result: '0-1', reason: 'resignation', winner: 'b' });
  });

  it('lists legal targets and recognises promotions', () => {
    const start = replay([]);
    expect(legalTargets(start, 'e2').sort()).toEqual(['e3', 'e4']);
    const promo = new Chess('8/4P3/8/8/8/8/8/k6K w - - 0 1');
    expect(isPromotionMove(promo, 'e7', 'e8')).toBe(true);
    expect(isPromotionMove(start, 'e2', 'e4')).toBe(false);
  });

  it('formats UCI with promotion', () => {
    expect(toUci({ from: 'e7', to: 'e8', promotion: 'q' })).toBe('e7e8q');
    expect(toUci({ from: 'e2', to: 'e4' })).toBe('e2e4');
  });

  it('summarises material and captured pieces', () => {
    // 1.e4 d5 2.exd5 Qxd5: each side lost a pawn.
    const chess = replay(['e2e4', 'd7d5', 'e4d5', 'd8d5']);
    const m = materialSummary(chess);
    expect(m.balance).toBe(0);
    expect(m.captured.w).toEqual(['p']);
    expect(m.captured.b).toEqual(['p']);
  });

  it('groups SAN into numbered moves', () => {
    expect(groupMoves(['e4', 'e5', 'Nf3'])).toEqual([
      { number: 1, white: 'e4', black: 'e5' },
      { number: 2, white: 'Nf3', black: undefined },
    ]);
  });
});
