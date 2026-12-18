import type { Color, PieceSymbol, Square } from 'chess.js';

export type { Color, PieceSymbol, Square };

/** A move in UCI-like long algebraic form, e.g. `e2e4`, `e7e8q`. */
export type UciMove = string;

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

export type GameEndReason =
  'checkmate' | 'stalemate' | 'insufficient-material' | 'threefold-repetition' | 'fifty-move-rule' | 'resignation';

export type GameOutcome = {
  result: GameResult;
  reason: GameEndReason;
  /** Winner color, `null` for a draw. */
  winner: Color | null;
};

export type BoardPiece = { type: PieceSymbol; color: Color };

export type Promotion = Exclude<PieceSymbol, 'p' | 'k'>;
