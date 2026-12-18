import { Chess } from 'chess.js';

import { parseUci } from '@/core/chess';
import { MATE_CP } from '@/core/engine';
import type { Judgement, PositionEval } from '@/core/review';

export const JUDGEMENT_INFO: Record<Judgement, { label: string; symbol: string; color: string }> = {
  book: { label: 'Book move', symbol: '', color: '#8A8478' },
  best: { label: 'Best move', symbol: '', color: '#2F8F5B' },
  good: { label: 'Good move', symbol: '', color: '#2F8F5B' },
  inaccuracy: { label: 'Inaccuracy', symbol: '?!', color: '#D4A017' },
  mistake: { label: 'Mistake', symbol: '?', color: '#E07B39' },
  blunder: { label: 'Blunder', symbol: '??', color: '#D3453A' },
};

/** "+0.4", "−1.2", "M3" (White mates in 3), "−M3", "#" (checkmate on the board). White's point of view. */
export function formatEval(e: PositionEval): string {
  if (Math.abs(e.cp) >= MATE_CP) return e.cp > 0 ? '1-0 #' : '0-1 #';
  if (e.mate !== undefined) return e.mate > 0 ? `M${e.mate}` : `−M${Math.abs(e.mate)}`;
  const pawns = e.cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : '−'}${Math.abs(pawns).toFixed(1)}`;
}

/** SAN of a UCI move in a position, or the UCI text if it does not apply. */
export function sanOf(fen: string, uci: string): string {
  try {
    return new Chess(fen).move(parseUci(uci)).san;
  } catch {
    return uci;
  }
}

/** "12." for White's move at ply 22, "12…" for Black's at ply 23. */
export function moveNumber(ply: number): string {
  return `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '…'}`;
}
