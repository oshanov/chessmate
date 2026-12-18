import type { UciMove } from '../chess/types';

/** One book move: UCI move, weight (number of named lines through it), loss in centipawns versus the best move. */
export type BookMove = readonly [move: UciMove, weight: number, lossCp: number];

/** Compiled opening book (`npm run build:book`). Keys are `positionKey(fen)`. */
export type BookData = {
  /** Source revision of lichess-org/chess-openings and the Stockfish depth used for `lossCp`. */
  meta: { source: string; depth: number };
  moves: Record<string, readonly BookMove[]>;
  /** Named positions: [ECO code, opening name]. */
  names: Record<string, readonly [eco: string, name: string]>;
};

/** How a bot uses the book. */
export type BookPolicy = {
  /** The bot plays from the book only while fewer than this many plies have been played. */
  maxPly: number;
  /** Book moves losing more than this (centipawns, per Stockfish) are skipped. */
  maxLossCp: number;
  /** Weights are raised to this power: higher = sticks to main lines. */
  sharpness: number;
};

export type OpeningName = { eco: string; name: string };
