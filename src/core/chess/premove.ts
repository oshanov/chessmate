import type { Chess } from 'chess.js';

import { FILES, RANKS, fileIndex, rankIndex } from './squares';
import type { BoardPiece, Color, Promotion, Square } from './types';

const at = (f: number, r: number): Square | null =>
  f < 0 || f > 7 || r < 0 || r > 7 ? null : (`${FILES[f]}${RANKS[r]}` as Square);

const KNIGHT = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
] as const;
const ROOK_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const BISHOP_DIRS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/**
 * Squares a piece could premove to: every square it reaches by its movement pattern, ignoring the other pieces,
 * because the opponent's reply will change the position anyway (as on Lichess). Whether the move is legal is
 * checked only when it is played (`resolvePremove`).
 */
export function premoveTargets(position: Partial<Record<Square, BoardPiece>>, from: Square): Square[] {
  const piece = position[from];
  if (!piece) return [];
  const f = fileIndex(from);
  const r = rankIndex(from);
  const out: Square[] = [];
  const push = (s: Square | null) => {
    if (s) out.push(s);
  };
  const slide = (dirs: readonly (readonly [number, number])[]) => {
    for (const [df, dr] of dirs) {
      for (let i = 1; i < 8; i += 1) push(at(f + df * i, r + dr * i));
    }
  };
  switch (piece.type) {
    case 'p': {
      const dir = piece.color === 'w' ? 1 : -1;
      push(at(f, r + dir));
      if (r === (piece.color === 'w' ? 1 : 6)) push(at(f, r + 2 * dir));
      push(at(f - 1, r + dir));
      push(at(f + 1, r + dir));
      break;
    }
    case 'n':
      for (const [df, dr] of KNIGHT) push(at(f + df, r + dr));
      break;
    case 'b':
      slide(BISHOP_DIRS);
      break;
    case 'r':
      slide(ROOK_DIRS);
      break;
    case 'q':
      slide([...ROOK_DIRS, ...BISHOP_DIRS]);
      break;
    case 'k': {
      for (const [df, dr] of [...ROOK_DIRS, ...BISHOP_DIRS]) push(at(f + df, r + dr));
      const home = piece.color === 'w' ? 0 : 7;
      if (f === 4 && r === home) {
        const rook = (file: number) => {
          const p = position[at(file, home)!];
          return p?.type === 'r' && p.color === piece.color;
        };
        if (rook(7)) push(at(6, home));
        if (rook(0)) push(at(2, home));
      }
      break;
    }
  }
  return out;
}

export type Premove = { from: Square; to: Square };

/**
 * The move to play for a premove in the current position, or `null` if it is no longer legal
 * (or it is not `color`'s turn). Promotions always become a queen.
 */
export function resolvePremove(
  chess: Chess,
  premove: Premove,
  color: Color,
): { from: Square; to: Square; promotion?: Promotion } | null {
  if (chess.turn() !== color) return null;
  const move = chess.moves({ square: premove.from, verbose: true }).find((m) => m.to === premove.to);
  if (!move) return null;
  return move.promotion
    ? { from: premove.from, to: premove.to, promotion: 'q' }
    : { from: premove.from, to: premove.to };
}
