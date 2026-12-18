import { describe, expect, it } from '@jest/globals';

import { MATE_CP, parseBestMove, parseInfo, PvCollector, scoreToCp, winChance } from '@/core/engine/uci';

describe('parseInfo', () => {
  it('reads depth, multipv, score and pv', () => {
    expect(
      parseInfo(
        'info depth 12 seldepth 18 multipv 2 score cp -35 nodes 1000 nps 5 hashfull 3 time 9 pv e7e5 g1f3 b8c6',
      ),
    ).toEqual({ depth: 12, multipv: 2, scoreCp: -35, pv: ['e7e5', 'g1f3', 'b8c6'] });
  });

  it('reads mate scores and bounds', () => {
    expect(parseInfo('info depth 5 score mate -3 pv h7h8')).toMatchObject({ mate: -3, multipv: 1 });
    expect(parseInfo('info depth 9 score cp 20 lowerbound nodes 4 pv e2e4')).toMatchObject({ bound: 'lower' });
  });

  it('ignores lines without a pv or score', () => {
    expect(parseInfo('info string NNUE evaluation using nn-61e7af4bb97d.nnue')).toBeNull();
    expect(parseInfo('info depth 3 currmove e2e4 currmovenumber 1')).toBeNull();
    expect(parseInfo('bestmove e2e4')).toBeNull();
  });
});

describe('parseBestMove', () => {
  it('reads the move and handles no legal move', () => {
    expect(parseBestMove('bestmove e7e8q ponder a2a3')).toEqual({ move: 'e7e8q' });
    expect(parseBestMove('bestmove (none)')).toEqual({ move: null });
    expect(parseBestMove('info depth 1')).toBeNull();
  });
});

describe('PvCollector', () => {
  it('keeps the deepest exact line per multipv', () => {
    const c = new PvCollector();
    c.add(parseInfo('info depth 1 multipv 1 score cp 10 pv e2e4')!);
    c.add(parseInfo('info depth 1 multipv 2 score cp 5 pv d2d4')!);
    c.add(parseInfo('info depth 2 multipv 1 score cp 30 lowerbound pv c2c4')!);
    c.add(parseInfo('info depth 2 multipv 1 score cp 12 pv d2d4')!);
    expect(c.result().map((l) => l.pv[0])).toEqual(['d2d4', 'd2d4']);
    expect(c.depth).toBe(2);
  });
});

describe('scores', () => {
  it('orders mates above any centipawn score, nearer mates first', () => {
    expect(scoreToCp({ mate: 1 })).toBeGreaterThan(scoreToCp({ mate: 3 }));
    expect(scoreToCp({ mate: 3 })).toBeGreaterThan(5000);
    expect(scoreToCp({ mate: -2 })).toBeLessThan(scoreToCp({ mate: -5 }));
    expect(scoreToCp({ mate: 0 })).toBe(-MATE_CP);
  });

  it('maps centipawns to a win chance around 50%', () => {
    expect(winChance(0)).toBeCloseTo(0.5);
    expect(winChance(300)).toBeGreaterThan(0.7);
    expect(winChance(-300)).toBeLessThan(0.3);
    expect(winChance(MATE_CP)).toBeLessThan(1);
  });
});
