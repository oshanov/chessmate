import { describe, expect, it } from '@jest/globals';

import { replay, START_FEN } from '@/core/chess';
import { BOTS } from '@/core/engine';
import { findOpening, pickBookMove, positionKey, type BookData } from '@/core/openings';
import book from '@/core/openings/opening-book.json';

const BOOK = book as unknown as BookData;

const fenAfter = (moves: string[]) => replay(moves).fen();

describe('positionKey', () => {
  it('ignores the move counters, so transpositions match', () => {
    expect(positionKey(START_FEN)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
  });
});

describe('pickBookMove', () => {
  const policy = { maxPly: 10, maxLossCp: 1000, sharpness: 1 };
  const tiny: BookData = {
    meta: { source: 'test', depth: 1 },
    moves: {
      [positionKey(START_FEN)]: [
        ['e2e4', 3, 0],
        ['d2d4', 1, 10],
        ['g2g4', 1, 300],
      ],
    },
    names: {},
  };

  it('picks moves in proportion to their weight', () => {
    expect(pickBookMove(tiny, START_FEN, 0, policy, () => 0)).toBe('e2e4');
    expect(pickBookMove(tiny, START_FEN, 0, policy, () => 0.7)).toBe('d2d4');
    expect(pickBookMove(tiny, START_FEN, 0, policy, () => 0.99)).toBe('g2g4');
  });

  it('skips moves that lose too much for the bot', () => {
    const strict = { ...policy, maxLossCp: 50 };
    for (const r of [0, 0.5, 0.79, 0.99]) {
      expect(pickBookMove(tiny, START_FEN, 0, strict, () => r)).not.toBe('g2g4');
    }
  });

  it('sharpness favours the main line', () => {
    const sharp = { ...policy, sharpness: 2 };
    // Weights 9, 1, 1: e4 takes the first 9/11 of the range.
    expect(pickBookMove(tiny, START_FEN, 0, sharp, () => 0.8)).toBe('e2e4');
  });

  it('stops at the bot book depth and in unknown positions', () => {
    expect(pickBookMove(tiny, START_FEN, 10, policy, () => 0)).toBeNull();
    expect(pickBookMove(tiny, fenAfter(['e2e4']), 1, policy, () => 0)).toBeNull();
  });
});

describe('compiled book', () => {
  it('gives every bot a legal, sound first move', () => {
    for (const bot of BOTS) {
      for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
        const move = pickBookMove(BOOK, START_FEN, 0, bot.book, () => r);
        expect(move).not.toBeNull();
        expect(() => replay([move!])).not.toThrow();
      }
    }
  });

  it('never lets strong bots open with a flank move', () => {
    const strong = BOTS.filter((b) => b.level >= 5);
    for (const bot of strong) {
      for (let i = 0; i < 50; i += 1) {
        const move = pickBookMove(BOOK, START_FEN, 0, bot.book, () => i / 50);
        expect(['e2e4', 'd2d4', 'c2c4', 'g1f3']).toContain(move);
      }
    }
  });

  it('only stores legal moves', () => {
    for (const [key, moves] of Object.entries(BOOK.moves).slice(0, 500)) {
      for (const [uci] of moves) {
        expect(() => replay([uci], `${key} 0 1`)).not.toThrow();
      }
    }
  });

  it('names openings, including by transposition', () => {
    expect(findOpening(BOOK, [START_FEN, fenAfter(['e2e4']), fenAfter(['e2e4', 'c7c5'])])?.name).toBe(
      'Sicilian Defense',
    );
    // 1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 and 1.c4 e6 2.Nc3 Nf6 3.d4 Bb4 reach the Nimzo-Indian.
    const viaEnglish = fenAfter(['c2c4', 'e7e6', 'b1c3', 'g8f6', 'd2d4', 'f8b4']);
    expect(findOpening(BOOK, [viaEnglish])?.name).toMatch(/^Nimzo-Indian Defense/);
  });
});

describe('lazy-loaded data files', () => {
  it('do not share a base name with a source file (Metro dev would serve the wrong module)', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { readdirSync } = require('node:fs') as typeof import('node:fs');
    const dir = `${__dirname}/../core/openings`;
    const files = readdirSync(dir);
    const sources = new Set(files.filter((f) => /\.tsx?$/.test(f)).map((f) => f.replace(/\.tsx?$/, '')));
    for (const json of files.filter((f) => f.endsWith('.json'))) {
      expect(sources.has(json.replace(/\.json$/, ''))).toBe(false);
    }
  });
});
