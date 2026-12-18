import { useEffect, useMemo, useRef, useState } from 'react';

import { parseUci, replay } from '@/core/chess';
import { createEngine, EngineAbortedError, isStockfishAvailable } from '@/core/engine';
import { isBookMove, loadBook, type BookData } from '@/core/openings';
import { analyseGame, REVIEW_DEPTH, reviewGame, type PositionEval } from '@/core/review';
import { useGames, type SavedGame } from '@/store/games';

/** Save progress to storage every this many positions (and at the end). */
const SAVE_EVERY = 8;

export type ReviewStatus = 'unavailable' | 'running' | 'done' | 'failed';

/**
 * Runs (or resumes) the engine review of a finished game and derives the labels and accuracy from it.
 * Evaluations are stored on the game, so leaving and coming back continues where it stopped.
 */
export function useGameReview(game: SavedGame) {
  const saveReview = useGames((s) => s.saveReview);
  const total = game.moves.length + 1;
  const saved = game.review?.depth === REVIEW_DEPTH ? game.review.evals : [];
  const [evals, setEvals] = useState<(PositionEval | null)[]>(() => [...saved]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [book, setBook] = useState<BookData | null>(null);
  const latest = useRef(evals);

  useEffect(() => {
    let live = true;
    loadBook()
      .then((b) => live && setBook(b))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const available = isStockfishAvailable();
  const complete = evals.filter(Boolean).length >= total;

  useEffect(() => {
    if (!available || complete) return;
    const engine = createEngine('stockfish');
    const controller = new AbortController();
    const current = [...latest.current];
    let sinceSave = 0;
    const persist = () => saveReview(game.id, { depth: REVIEW_DEPTH, evals: [...current] });
    analyseGame({
      engine,
      moves: game.moves,
      known: current,
      signal: controller.signal,
      onEval: (ply, evaluation) => {
        current[ply] = evaluation;
        latest.current = current;
        setEvals([...current]);
        sinceSave += 1;
        if (sinceSave >= SAVE_EVERY) {
          sinceSave = 0;
          persist();
        }
      },
    })
      .then(persist)
      .catch((err: unknown) => {
        if (err instanceof EngineAbortedError) return;
        console.warn('[review]', err);
        setFailed(true);
      });
    return () => {
      controller.abort();
      if (sinceSave > 0) persist();
      engine.dispose();
    };
    // Restarted only by "Try again"; progress lives in `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available, game.id, attempt]);

  /** `fens[ply]` = position after `ply` moves. */
  const fens = useMemo(() => {
    const chess = replay([]);
    const out = [chess.fen()];
    for (const move of game.moves) {
      chess.move(parseUci(move));
      out.push(chess.fen());
    }
    return out;
  }, [game.moves]);

  const review = useMemo(
    () =>
      reviewGame(game.moves, game.san, evals, (ply) => (book ? isBookMove(book, fens[ply]!, game.moves[ply]!) : false)),
    [game.moves, game.san, evals, book, fens],
  );

  const status: ReviewStatus = !available ? 'unavailable' : failed ? 'failed' : complete ? 'done' : 'running';
  return {
    status,
    review,
    evals,
    fens,
    progress: { done: evals.filter(Boolean).length, total },
    retry: () => {
      setFailed(false);
      setAttempt((a) => a + 1);
    },
  };
}
