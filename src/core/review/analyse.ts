import type { Chess } from 'chess.js';

import { parseUci, replay } from '../chess/game';
import type { UciMove } from '../chess/types';
import { EngineAbortedError, type EngineService } from '../engine/types';
import { MATE_CP } from '../engine/uci';

import type { PositionEval } from './review';

/** Search depth per position. Changing it invalidates saved reviews (they store the depth). */
export const REVIEW_DEPTH = 12;

/**
 * Evaluates every position of a game in order (start position, then after each move), skipping those already
 * in `known`. Calls `onEval` after each one so the UI can fill in progressively. Rejects with `EngineAbortedError`.
 */
export async function analyseGame({
  engine,
  moves,
  known = [],
  depth = REVIEW_DEPTH,
  signal,
  onEval,
}: {
  engine: EngineService;
  moves: readonly UciMove[];
  known?: readonly (PositionEval | null | undefined)[];
  depth?: number;
  signal?: AbortSignal;
  onEval: (ply: number, evaluation: PositionEval) => void;
}): Promise<void> {
  if (!engine.analyse) throw new Error('This engine cannot analyse positions');
  const chess = replay([]);
  for (let ply = 0; ply <= moves.length; ply += 1) {
    if (ply > 0) chess.move(parseUci(moves[ply - 1]!));
    if (known[ply]) continue;
    if (signal?.aborted) throw new EngineAbortedError();
    const final = finalEval(chess);
    if (final) {
      onEval(ply, final);
      continue;
    }
    const { lines } = await engine.analyse({ fen: chess.fen(), depth, signal });
    const line = lines[0];
    const sign = chess.turn() === 'w' ? 1 : -1;
    onEval(ply, {
      cp: sign * (line?.scoreCp ?? 0),
      mate: line?.mate === undefined ? undefined : sign * line.mate,
      best: line?.pv[0],
    });
  }
}

/** Evaluation of a finished position, where the engine has nothing to search. */
function finalEval(chess: Chess): PositionEval | null {
  if (chess.isCheckmate()) return { cp: chess.turn() === 'w' ? -MATE_CP : MATE_CP };
  if (chess.isStalemate() || chess.isInsufficientMaterial()) return { cp: 0 };
  return null;
}
