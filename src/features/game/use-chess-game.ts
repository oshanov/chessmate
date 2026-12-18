import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  checkedKingSquare,
  getOutcome,
  isPromotionMove,
  legalTargets,
  materialSummary,
  opposite,
  piecesBySquare,
  replay,
  resignationOutcome,
  toUci,
  type Color,
  type Promotion,
  type Square,
} from '@/core/chess';
import { createEngine, EngineAbortedError, type EngineService } from '@/core/engine';
import { useGames, type SavedGame } from '@/store/games';
import { useSettings } from '@/store/settings';
import type { BoardAnimation } from '@/ui/board';

export type PendingPromotion = { from: Square; to: Square };

/**
 * All game logic for one saved game: replaying moves, selection, promotion,
 * engine turns, undo/resign and game-over detection. UI components stay dumb.
 */
export function useChessGame(game: SavedGame) {
  const pushMove = useGames((s) => s.pushMove);
  const undoMoves = useGames((s) => s.undoMoves);
  const finishGame = useGames((s) => s.finishGame);
  const haptics = useSettings((s) => s.haptics);
  const autoQueen = useSettings((s) => s.autoQueen);

  const chess = useMemo(() => replay(game.moves), [game.moves]);
  const turn = chess.turn();
  const history = useMemo(() => chess.history({ verbose: true }), [chess]);
  const last = history.at(-1);

  const isBot = game.mode === 'bot';
  const botColor: Color | null = isBot ? opposite(game.playerColor) : null;
  const over = game.outcome !== null;
  const userCanMove = !over && (!isBot || turn === game.playerColor);

  // Selection and pending promotion belong to one position (ply); they reset automatically after a move.
  const ply = game.moves.length;
  const [selection, setSelection] = useState<{ ply: number; square: Square | null }>({ ply, square: null });
  const [pending, setPending] = useState<{ ply: number; promotion: PendingPromotion | null }>({ ply, promotion: null });
  const selected = selection.ply === ply ? selection.square : null;
  const promotion = pending.ply === ply ? pending.promotion : null;
  const setSelected = useCallback((square: Square | null) => setSelection({ ply, square }), [ply]);
  const setPromotion = useCallback((p: PendingPromotion | null) => setPending({ ply, promotion: p }), [ply]);
  const [orientation, setOrientation] = useState<Color>(game.playerColor);
  const [animation, setAnimation] = useState<BoardAnimation | null>(null);
  const animationSeq = useRef(0);

  // Natural game end (mate, stalemate, draws).
  useEffect(() => {
    if (over) return;
    const outcome = getOutcome(chess);
    if (outcome) {
      finishGame(game.id, outcome);
      if (haptics) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [chess, over, finishGame, game.id, haptics]);

  const commitMove = useCallback(
    (from: Square, to: Square, promo: Promotion | undefined, animate: boolean) => {
      const move = chess.move({ from, to, promotion: promo });
      // `chess` is derived from the store; undo locally and let the store drive state.
      chess.undo();
      const moves: BoardAnimation['moves'] = [{ from, to }];
      if (move.isKingsideCastle() || move.isQueensideCastle()) {
        const rank = move.color === 'w' ? '1' : '8';
        moves.push(
          move.isKingsideCastle()
            ? { from: `h${rank}` as Square, to: `f${rank}` as Square }
            : { from: `a${rank}` as Square, to: `d${rank}` as Square },
        );
      }
      // A dragged piece is already where the finger dropped it: animate only the castling rook.
      const animated = animate ? moves : moves.slice(1);
      animationSeq.current += 1;
      setAnimation(animated.length ? { key: String(animationSeq.current), moves: animated } : null);
      pushMove(game.id, toUci(move), move.san);
      if (haptics) {
        void Haptics.impactAsync(
          move.isCapture() ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
        );
      }
    },
    [chess, game.id, pushMove, haptics],
  );

  /* ---------- engine ---------- */
  const engineRef = useRef<EngineService | null>(null);
  useEffect(() => {
    if (!isBot) return;
    const engine = createEngine(game.engineId);
    engineRef.current = engine;
    void engine.init();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [isBot, game.engineId]);

  const fen = chess.fen();
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || over || turn !== botColor) return;
    const controller = new AbortController();
    engine
      .getMove({ fen, signal: controller.signal })
      .then(({ move }) => {
        const from = move.slice(0, 2) as Square;
        const to = move.slice(2, 4) as Square;
        const promo = (move[4] as Promotion | undefined) ?? undefined;
        commitMove(from, to, promo, true);
      })
      .catch((err: unknown) => {
        if (!(err instanceof EngineAbortedError)) console.warn('[engine]', err);
      });
    return () => controller.abort();
    // commitMove changes with every ply; fen already captures that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, over, turn, botColor]);

  /* ---------- user interaction ---------- */
  const getTargets = useCallback((from: Square) => legalTargets(chess, from), [chess]);

  const canSelect = useCallback(
    (square: Square) => {
      if (!userCanMove) return false;
      const piece = chess.get(square);
      return !!piece && piece.color === turn;
    },
    [chess, turn, userCanMove],
  );

  const onMove = useCallback(
    (from: Square, to: Square, via: 'tap' | 'drag') => {
      if (!userCanMove) return;
      if (isPromotionMove(chess, from, to)) {
        if (autoQueen) commitMove(from, to, 'q', via === 'tap');
        else setPromotion({ from, to });
        return;
      }
      commitMove(from, to, undefined, via === 'tap');
    },
    [chess, userCanMove, autoQueen, commitMove, setPromotion],
  );

  const choosePromotion = useCallback(
    (piece: Promotion) => {
      if (!promotion) return;
      commitMove(promotion.from, promotion.to, piece, false);
    },
    [promotion, commitMove],
  );

  /** Takeback: against the bot, return to the player's last turn. */
  const canUndo = !over && game.moves.length > 0 && (!isBot || game.moves.length >= (game.playerColor === 'w' ? 1 : 2));
  const undo = useCallback(() => {
    if (!canUndo) return;
    setAnimation(null);
    if (!isBot) return undoMoves(game.id, 1);
    // Bot to move (thinking): drop only the player's last move. Otherwise drop bot + player moves.
    undoMoves(game.id, turn === botColor ? 1 : 2);
  }, [canUndo, isBot, undoMoves, game.id, turn, botColor]);

  const resign = useCallback(() => {
    if (over) return;
    const resigning = isBot ? game.playerColor : turn;
    finishGame(game.id, resignationOutcome(resigning));
  }, [over, isBot, game.playerColor, game.id, turn, finishGame]);

  const flip = useCallback(() => setOrientation((o) => opposite(o)), []);

  return {
    chess,
    position: useMemo(() => piecesBySquare(chess), [chess]),
    material: useMemo(() => materialSummary(chess), [chess]),
    turn,
    lastMove: last ? { from: last.from, to: last.to } : null,
    checkSquare: checkedKingSquare(chess),
    san: game.san,
    outcome: game.outcome,
    orientation,
    selected,
    promotion,
    /** The engine is working whenever it is the bot's turn in a live game. */
    thinking: !over && turn === botColor,
    animation,
    userCanMove,
    canUndo,
    botColor,
    setSelected,
    getTargets,
    canSelect,
    onMove,
    choosePromotion,
    cancelPromotion: () => setPromotion(null),
    undo,
    resign,
    flip,
  };
}
