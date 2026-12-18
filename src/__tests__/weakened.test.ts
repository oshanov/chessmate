import { describe, expect, it } from '@jest/globals';

import { BOTS } from '@/core/engine/bots';
import { pickWeakenedMove } from '@/core/engine/weakened';

/** Deterministic pseudo-random sequence (LCG). */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const CANDIDATES = [
  { move: 'e2e4', scoreCp: 40 },
  { move: 'd2d4', scoreCp: 30 },
  { move: 'g2g4', scoreCp: -150 },
  { move: 'f2f3', mate: -2 },
];

function shareOfBest(temperature: number): number {
  const random = seeded(7);
  let best = 0;
  for (let i = 0; i < 2000; i += 1) if (pickWeakenedMove(CANDIDATES, temperature, random) === 'e2e4') best += 1;
  return best / 2000;
}

describe('pickWeakenedMove', () => {
  it('plays the best move at temperature 0 or with one candidate', () => {
    expect(pickWeakenedMove(CANDIDATES, 0)).toBe('e2e4');
    expect(pickWeakenedMove([{ move: 'a2a3', scoreCp: -900 }], 100)).toBe('a2a3');
  });

  it('picks the best move more often when the temperature is lower', () => {
    expect(shareOfBest(20)).toBeGreaterThan(shareOfBest(200));
    expect(shareOfBest(200)).toBeGreaterThan(0.3);
  });

  it('almost never walks into a mate it has seen', () => {
    const random = seeded(3);
    for (let i = 0; i < 2000; i += 1) expect(pickWeakenedMove(CANDIDATES, 500, random)).not.toBe('f2f3');
  });

  it('throws without candidates', () => {
    expect(() => pickWeakenedMove([], 100)).toThrow();
  });
});

describe('BOTS', () => {
  it('are ordered by level with increasing ratings', () => {
    BOTS.forEach((bot, i) => expect(bot.level).toBe(i + 1));
    const ratings = BOTS.map((b) => b.rating ?? Infinity);
    expect([...ratings].sort((a, b) => a - b)).toEqual(ratings);
    expect(new Set(BOTS.map((b) => b.id)).size).toBe(BOTS.length);
  });

  it('use Stockfish UCI_Elo only inside its supported 1320–3190 range', () => {
    for (const bot of BOTS) {
      if (bot.strength.kind === 'elo') {
        expect(bot.strength.elo).toBeGreaterThanOrEqual(1320);
        expect(bot.strength.elo).toBeLessThanOrEqual(3190);
      }
    }
  });
});
