import type { BookPolicy } from '../openings/types';

import type { EngineStrength } from './types';

export type BotId = 'pip' | 'rosa' | 'milo' | 'aiko' | 'viktor' | 'selin' | 'rustam' | 'max';

export type BotProfile = {
  id: BotId;
  /** 1 = weakest. */
  level: number;
  name: string;
  /**
   * Approximate rating the bot aims for, shown as "≈ 1200". It is a target checked only against the other
   * bots (see scripts/calibrate.ts), not a measured human rating. `null` = full strength.
   */
  rating: number | null;
  description: string;
  strength: EngineStrength;
  /** Opening book use: how deep, how sound the moves must be, how strongly main lines are preferred. */
  book: BookPolicy;
  /** The bot waits at least this long (ms, random in range) before moving, so weak bots do not snap back. */
  thinkMs: readonly [number, number];
};

/**
 * Levels 1–4 sit below Stockfish's own 1320 Elo floor, so they use the `weakened` picker.
 * Levels 5–7 use Stockfish's UCI_Elo (calibrated by Stockfish against engines, not people).
 * Ratings of levels 1–4 are derived from their measured scores against the level above (see docs/bots.md),
 * anchored to level 5's UCI_Elo 1500; levels 5–7 show their UCI_Elo. Tuned with `npm run calibrate`.
 */
export const BOTS: readonly BotProfile[] = [
  {
    id: 'pip',
    level: 1,
    name: 'Pip',
    rating: 250,
    description: 'Just learned how the pieces move. Leaves pieces hanging and often misses yours.',
    strength: { kind: 'weakened', depth: 1, multiPv: 40, temperatureCp: 300 },
    book: { maxPly: 4, maxLossCp: 150, sharpness: 1 },
    thinkMs: [700, 1600],
  },
  {
    id: 'rosa',
    level: 2,
    name: 'Rosa',
    rating: 550,
    description: 'Knows to grab free pieces, but blunders a lot.',
    strength: { kind: 'weakened', depth: 1, multiPv: 40, temperatureCp: 130 },
    book: { maxPly: 6, maxLossCp: 150, sharpness: 1 },
    thinkMs: [700, 1600],
  },
  {
    id: 'milo',
    level: 3,
    name: 'Milo',
    rating: 950,
    description: 'A club beginner. Sees simple tactics, still makes clear mistakes.',
    strength: { kind: 'weakened', depth: 2, multiPv: 20, temperatureCp: 115 },
    book: { maxPly: 8, maxLossCp: 150, sharpness: 1 },
    thinkMs: [700, 1600],
  },
  {
    id: 'aiko',
    level: 4,
    name: 'Aiko',
    rating: 1300,
    description: 'Solid and patient. Punishes loose pieces.',
    strength: { kind: 'weakened', depth: 2, multiPv: 20, temperatureCp: 60 },
    book: { maxPly: 10, maxLossCp: 150, sharpness: 1.2 },
    thinkMs: [700, 1600],
  },
  {
    id: 'viktor',
    level: 5,
    name: 'Viktor',
    rating: 1500,
    description: 'An experienced club player with a feel for attack.',
    strength: { kind: 'elo', elo: 1500, nodes: 100_000, maxTimeMs: 1500 },
    book: { maxPly: 12, maxLossCp: 80, sharpness: 1.5 },
    thinkMs: [500, 1200],
  },
  {
    id: 'selin',
    level: 6,
    name: 'Selin',
    rating: 1800,
    description: 'Strong club player. Few mistakes, good endgames.',
    strength: { kind: 'elo', elo: 1800, nodes: 100_000, maxTimeMs: 1500 },
    book: { maxPly: 16, maxLossCp: 80, sharpness: 1.5 },
    thinkMs: [500, 1200],
  },
  {
    id: 'rustam',
    level: 7,
    name: 'Rustam',
    rating: 2200,
    description: 'Master level. You need a real plan to win.',
    strength: { kind: 'elo', elo: 2200, nodes: 100_000, maxTimeMs: 1500 },
    book: { maxPly: 20, maxLossCp: 40, sharpness: 2 },
    thinkMs: [500, 1200],
  },
  {
    id: 'max',
    level: 8,
    name: 'Stockfish',
    rating: null,
    description: 'Stockfish at full strength. Far stronger than any human player.',
    strength: { kind: 'full', nodes: 800_000, maxTimeMs: 3000 },
    book: { maxPly: 24, maxLossCp: 40, sharpness: 2 },
    thinkMs: [400, 800],
  },
];

export const DEFAULT_BOT_ID: BotId = 'milo';

export function getBot(id: BotId | undefined): BotProfile {
  return BOTS.find((b) => b.id === id) ?? BOTS.find((b) => b.id === DEFAULT_BOT_ID)!;
}

export function formatBotRating(bot: BotProfile): string {
  return bot.rating === null ? 'Max' : `≈ ${bot.rating}`;
}
