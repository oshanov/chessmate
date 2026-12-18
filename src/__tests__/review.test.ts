import { describe, expect, it } from '@jest/globals';

import { MATE_CP } from '@/core/engine';
import { judge, moveAccuracy, reviewGame, winPercent, type PositionEval } from '@/core/review';

describe('winPercent', () => {
  it('is 50 for an equal position and symmetric', () => {
    expect(winPercent({ cp: 0 })).toBeCloseTo(50);
    expect(winPercent({ cp: 300 }) + winPercent({ cp: -300 })).toBeCloseTo(100);
  });

  it('matches the Lichess curve', () => {
    // 50 + 50 * (2 / (1 + exp(-0.00368208 * 100)) - 1) ≈ 59.1
    expect(winPercent({ cp: 100 })).toBeCloseTo(59.1, 1);
  });

  it('caps mates and huge scores at ±1000 cp', () => {
    expect(winPercent({ cp: 0, mate: 3 })).toBeCloseTo(winPercent({ cp: 1000 }));
    expect(winPercent({ cp: -MATE_CP })).toBeCloseTo(winPercent({ cp: -1000 }));
  });
});

describe('moveAccuracy', () => {
  it('is 100 when the move loses nothing', () => {
    expect(moveAccuracy(60, 60)).toBe(100);
    expect(moveAccuracy(60, 70)).toBe(100);
  });

  it('falls with the lost winning chance', () => {
    expect(moveAccuracy(60, 55)).toBeGreaterThan(moveAccuracy(60, 40));
    expect(moveAccuracy(90, 10)).toBeLessThan(5);
  });
});

describe('judge', () => {
  it('uses the Lichess thresholds', () => {
    expect(judge(4.9)).toBe('good');
    expect(judge(5)).toBe('inaccuracy');
    expect(judge(10)).toBe('mistake');
    expect(judge(15)).toBe('blunder');
  });
});

describe('reviewGame', () => {
  const moves = ['e2e4', 'e7e5', 'd1h5', 'g7g6'];
  const san = ['e4', 'e5', 'Qh5', 'g6'];
  const evals: PositionEval[] = [
    { cp: 20, best: 'e2e4' },
    { cp: 30, best: 'e7e5' },
    { cp: 25, best: 'g1f3' },
    { cp: -10, best: 'b8c6' },
    { cp: 900, best: 'h5e5' },
  ];

  it("labels book, best, good and blunder moves from the mover's point of view", () => {
    const { moves: reviewed } = reviewGame(moves, san, evals, (ply) => ply < 2);
    expect(reviewed.map((m) => m.judgement)).toEqual(['book', 'book', 'good', 'blunder']);
    expect(reviewed[3]!.best).toBe('b8c6');
    expect(reviewed[3]!.color).toBe('b');
  });

  it('marks the engine move as best and gives it full accuracy', () => {
    const { moves: reviewed } = reviewGame(moves, san, evals);
    expect(reviewed[0]!.judgement).toBe('best');
    expect(reviewed[0]!.accuracy).toBe(100);
  });

  it('summarises each side', () => {
    const { summary } = reviewGame(moves, san, evals);
    expect(summary.b.blunders).toBe(1);
    expect(summary.w.blunders).toBe(0);
    expect(summary.w.accuracy!).toBeGreaterThan(summary.b.accuracy!);
  });

  it('stops at the first missing evaluation', () => {
    expect(reviewGame(moves, san, [evals[0]!, evals[1]!, null]).moves).toHaveLength(1);
  });

  it('stays out of the book once a move leaves it', () => {
    const { moves: reviewed } = reviewGame(moves, san, evals, (ply) => ply !== 1);
    expect(reviewed[2]!.judgement).not.toBe('book');
  });
});
