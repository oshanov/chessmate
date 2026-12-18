import type { Color, UciMove } from '../chess/types';
import { scoreToCp } from '../engine/uci';

/**
 * Engine evaluation of one position, from White's point of view.
 * `best` is the engine's first choice there (absent in finished positions).
 */
export type PositionEval = { cp: number; mate?: number; best?: UciMove };

export type Judgement = 'book' | 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export type ReviewedMove = {
  ply: number;
  color: Color;
  uci: UciMove;
  san: string;
  judgement: Judgement;
  /** Mover's chance to win (0–100) before and after the move. */
  winBefore: number;
  winAfter: number;
  /** 0–100, Lichess formula. */
  accuracy: number;
  /** The engine's move in the position before, when the played move was worse than it. */
  best?: UciMove;
};

export type SideSummary = {
  /** Mean of the per-move accuracies; `null` with no moves. */
  accuracy: number | null;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
};

export type GameReview = { moves: ReviewedMove[]; summary: Record<Color, SideSummary> };

/** Loss of winning chance, in percentage points, from which a move gets each label (Lichess thresholds). */
export const JUDGEMENT_THRESHOLDS = { inaccuracy: 5, mistake: 10, blunder: 15 } as const;

const CP_CEILING = 1000;

/** White's chance to win (0–100) from an evaluation, Lichess's logistic model. Mates count as ±1000 cp. */
export function winPercent(e: Pick<PositionEval, 'cp' | 'mate'>): number {
  const cp = Math.max(-CP_CEILING, Math.min(CP_CEILING, scoreToCp({ scoreCp: e.cp, mate: e.mate })));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/** Accuracy (0–100) of a move that took the mover's winning chance from `before` to `after` (Lichess formula). */
export function moveAccuracy(before: number, after: number): number {
  if (after >= before) return 100;
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411;
  // Lichess adds one point for the engine's own uncertainty.
  return Math.max(0, Math.min(100, raw + 1));
}

export function judge(lossPercent: number): Exclude<Judgement, 'book' | 'best'> {
  if (lossPercent >= JUDGEMENT_THRESHOLDS.blunder) return 'blunder';
  if (lossPercent >= JUDGEMENT_THRESHOLDS.mistake) return 'mistake';
  if (lossPercent >= JUDGEMENT_THRESHOLDS.inaccuracy) return 'inaccuracy';
  return 'good';
}

/**
 * Labels every move of a game. `evals[i]` is the evaluation of the position after `i` plies
 * (so `evals.length === moves.length + 1`); missing evaluations end the review early.
 * `isBookMove(ply)` says whether move `ply` (0-based) is in the opening book.
 */
export function reviewGame(
  moves: readonly UciMove[],
  san: readonly string[],
  evals: readonly (PositionEval | null | undefined)[],
  isBookMove: (ply: number) => boolean = () => false,
): GameReview {
  const reviewed: ReviewedMove[] = [];
  let stillBook = true;
  for (let ply = 0; ply < moves.length; ply += 1) {
    const before = evals[ply];
    const after = evals[ply + 1];
    if (!before || !after) break;
    const color: Color = ply % 2 === 0 ? 'w' : 'b';
    const sign = color === 'w' ? 1 : -1;
    const winBefore = sign === 1 ? winPercent(before) : 100 - winPercent(before);
    const winAfter = sign === 1 ? winPercent(after) : 100 - winPercent(after);
    const uci = moves[ply]!;
    stillBook = stillBook && isBookMove(ply);
    const loss = winBefore - winAfter;
    const judgement: Judgement = stillBook ? 'book' : uci === before.best ? 'best' : judge(loss);
    reviewed.push({
      ply,
      color,
      uci,
      san: san[ply] ?? uci,
      judgement,
      winBefore,
      winAfter,
      accuracy: moveAccuracy(winBefore, winAfter),
      best: judgement !== 'book' && judgement !== 'best' && before.best ? before.best : undefined,
    });
  }
  return { moves: reviewed, summary: { w: summarise(reviewed, 'w'), b: summarise(reviewed, 'b') } };
}

function summarise(moves: readonly ReviewedMove[], color: Color): SideSummary {
  const mine = moves.filter((m) => m.color === color);
  const count = (j: Judgement) => mine.filter((m) => m.judgement === j).length;
  return {
    accuracy: mine.length ? mine.reduce((sum, m) => sum + m.accuracy, 0) / mine.length : null,
    inaccuracies: count('inaccuracy'),
    mistakes: count('mistake'),
    blunders: count('blunder'),
  };
}
