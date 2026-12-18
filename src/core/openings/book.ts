import type { UciMove } from '../chess/types';

import type { BookData, BookPolicy, OpeningName } from './types';

/**
 * Book lookup key: the first four FEN fields (pieces, side to move, castling, en passant).
 * Move counters are dropped so transpositions find the same entry.
 */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

/**
 * Picks a book move for the position, or `null` when the bot should think for itself:
 * the position is not in the book, the bot is past its book depth, or every book move is too weak for it.
 */
export function pickBookMove(
  book: BookData,
  fen: string,
  ply: number,
  policy: BookPolicy,
  random: () => number = Math.random,
): UciMove | null {
  if (ply >= policy.maxPly) return null;
  const entries = book.moves[positionKey(fen)];
  if (!entries) return null;
  const candidates = entries
    .filter(([, , loss]) => loss <= policy.maxLossCp)
    .map(([move, weight]) => ({ move, w: Math.pow(weight, policy.sharpness) }));
  const total = candidates.reduce((sum, c) => sum + c.w, 0);
  if (total <= 0) return null;
  let r = random() * total;
  for (const c of candidates) {
    r -= c.w;
    if (r < 0) return c.move;
  }
  return candidates.at(-1)!.move;
}

/** The deepest named opening among `fens` (positions of a game, in order), if any. */
export function findOpening(book: BookData, fens: readonly string[]): OpeningName | null {
  for (let i = fens.length - 1; i >= 0; i -= 1) {
    const hit = book.names[positionKey(fens[i]!)];
    if (hit) return { eco: hit[0], name: hit[1] };
  }
  return null;
}

/** True when `move` is a book move in the position `fen`. */
export function isBookMove(book: BookData, fen: string, move: UciMove): boolean {
  return book.moves[positionKey(fen)]?.some(([m]) => m === move) ?? false;
}
