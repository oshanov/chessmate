import type { Color, Square } from './types';

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;

/** All 64 squares, a8..h1 (white's view, top-left to bottom-right). */
export const ALL_SQUARES: Square[] = RANKS.slice()
  .reverse()
  .flatMap((rank) => FILES.map((file) => `${file}${rank}` as Square));

export function fileIndex(square: Square): number {
  return square.charCodeAt(0) - 97;
}

export function rankIndex(square: Square): number {
  return Number(square[1]) - 1;
}

/** Column/row of a square on screen (0,0 = top-left) for a given orientation. */
export function squareToGrid(square: Square, orientation: Color): { col: number; row: number } {
  const f = fileIndex(square);
  const r = rankIndex(square);
  return orientation === 'w' ? { col: f, row: 7 - r } : { col: 7 - f, row: r };
}

export function gridToSquare(col: number, row: number, orientation: Color): Square | null {
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  const f = orientation === 'w' ? col : 7 - col;
  const r = orientation === 'w' ? 7 - row : row;
  return `${FILES[f]}${RANKS[r]}` as Square;
}

/** Square under a point in board coordinates, or null if outside the board. */
export function pointToSquare(x: number, y: number, boardSize: number, orientation: Color): Square | null {
  const size = boardSize / 8;
  return gridToSquare(Math.floor(x / size), Math.floor(y / size), orientation);
}

export function isLightSquare(square: Square): boolean {
  return (fileIndex(square) + rankIndex(square)) % 2 === 1;
}
