import type { Color, GameEndReason, GameOutcome } from '@/core/chess';

const REASONS: Record<GameEndReason, string> = {
  checkmate: 'Checkmate',
  stalemate: 'Stalemate',
  'insufficient-material': 'Insufficient material',
  'threefold-repetition': 'Threefold repetition',
  'fifty-move-rule': 'Fifty-move rule',
  resignation: 'Resignation',
};

export function formatReason(reason: GameEndReason): string {
  return REASONS[reason];
}

export const colorName = (c: Color) => (c === 'w' ? 'White' : 'Black');

/** Headline for a finished game from the perspective of `viewer` (null = neutral). */
export function outcomeTitle(outcome: GameOutcome, viewer: Color | null): string {
  if (!outcome.winner) return 'Draw';
  if (viewer === null) return `${colorName(outcome.winner)} wins`;
  return outcome.winner === viewer ? 'You won' : 'You lost';
}

export function formatRelativeDate(timestamp: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / minute)} min ago`;
  if (diff < day) return `${Math.floor(diff / hour)} h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)} d ago`;
  return new Date(timestamp).toLocaleDateString();
}
