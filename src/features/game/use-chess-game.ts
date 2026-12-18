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
  premoveTargets,
  replay,
  resolvePremove,
  resignationOutcome,
  START_FEN,
  toUci,
  type Color,
  type Premove,
  type Promotion,
  type Square,
} from '@/core/chess';
import {
  createEngine,
  EngineAbortedError,
  getBot,
  scoreToCp,
  type BotProfile,
  type EngineLine,
  type EngineService,
} from '@/core/engine';
import { findOpening, loadBook, pickBookMove, type BookData } from '@/core/openings';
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
  const showEvalBar = useSettings((s) => s.showEvalBar);
  const premovesEnabled = useSettings((s) => s.premoves);
  const countHint = useGames((s) => s.countHint);

  const chess = useMemo(() => replay(game.moves), [game.moves]);
  const turn = chess.turn();
  const history = useMemo(() => chess.history({ verbose: true }), [chess]);
  const last = history.at(-1);

  const isBot = game.mode === 'bot';
  /** Stockfish bot profile; `null` for the random test engine and local games. */
  const bot = isBot && game.engineId === 'stockfish' ? getBot(game.botId) : null;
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
  const [engineError, setEngineError] = useState<string | null>(null);
  /** Bumped by "Try again" after an engine failure, to re-run the bot's turn. */
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    if (!isBot) return;
    const engine = createEngine(game.engineId);
    engineRef.current = engine;
    engine.init().catch((err: unknown) => {
      if (!(err instanceof EngineAbortedError)) setEngineError(engineErrorMessage(err));
    });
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
    const started = Date.now();
    const [minThink, maxThink] = bot?.thinkMs ?? [0, 0];
    const thinkFor = minThink + Math.random() * (maxThink - minThink);
    setEngineError(null);
    chooseBotMove(engine, fen, ply, bot, controller.signal)
      .then(async (move) => {
        await wait(thinkFor - (Date.now() - started), controller.signal);
        const from = move.slice(0, 2) as Square;
        const to = move.slice(2, 4) as Square;
        const promo = (move[4] as Promotion | undefined) ?? undefined;
        commitMove(from, to, promo, true);
      })
      .catch((err: unknown) => {
        if (err instanceof EngineAbortedError) return;
        console.warn('[engine]', err);
        setEngineError(engineErrorMessage(err));
      });
    return () => controller.abort();
    // commitMove changes with every ply; fen already captures that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, over, turn, botColor, retryKey]);

  /* ---------- opening name ---------- */
  const book = useBook();
  const setOpening = useGames((s) => s.setOpening);
  const opening = useMemo(
    () => (book ? findOpening(book, [START_FEN, ...history.map((m) => m.after)]) : null),
    [book, history],
  );
  useEffect(() => {
    if (book && opening?.name !== game.opening?.name) setOpening(game.id, opening ?? undefined);
  }, [book, opening, game.opening?.name, game.id, setOpening]);

  const retryEngine = useCallback(() => {
    setEngineError(null);
    setRetryKey((k) => k + 1);
  }, []);

  /* ---------- hint ---------- */
  const canAnalyse = !!bot;
  const [hint, setHint] = useState<{ ply: number; move: { from: Square; to: Square } | null; loading: boolean }>({
    ply: -1,
    move: null,
    loading: false,
  });
  const hintController = useRef<AbortController | null>(null);
  useEffect(() => () => hintController.current?.abort(), [ply]);

  const requestHint = useCallback(() => {
    const engine = engineRef.current;
    if (!engine?.analyse || !canAnalyse || !userCanMove) return;
    if (hint.ply === ply && (hint.loading || hint.move)) return;
    hintController.current?.abort();
    const controller = new AbortController();
    hintController.current = controller;
    setHint({ ply, move: null, loading: true });
    countHint(game.id);
    engine
      .analyse({ fen, depth: HINT_DEPTH, signal: controller.signal })
      .then(({ lines }) => {
        const best = lines[0]?.pv[0];
        setHint({
          ply,
          move: best ? { from: best.slice(0, 2) as Square, to: best.slice(2, 4) as Square } : null,
          loading: false,
        });
      })
      .catch((err: unknown) => {
        setHint({ ply, move: null, loading: false });
        if (!(err instanceof EngineAbortedError)) setEngineError(engineErrorMessage(err));
      });
  }, [canAnalyse, userCanMove, hint, ply, fen, countHint, game.id]);

  const hintMove = hint.ply === ply ? hint.move : null;
  const hintLoading = hint.ply === ply && hint.loading;

  /* ---------- evaluation bar ---------- */
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const evalWanted = showEvalBar && canAnalyse && !over && turn !== botColor;
  useEffect(() => {
    const engine = engineRef.current;
    if (!evalWanted || !engine?.analyse) return;
    const controller = new AbortController();
    const side = turn;
    engine
      .analyse({ fen, depth: EVAL_DEPTH, signal: controller.signal })
      .then(({ lines }) => {
        if (lines[0]) setEvaluation(toWhiteEvaluation(lines[0], side));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [evalWanted, fen, turn]);

  /* ---------- premove ---------- */
  const position = useMemo(() => piecesBySquare(chess), [chess]);
  /** While the bot thinks, the player may queue one move; it is played as soon as it is their turn, if legal. */
  const canPremove = isBot && premovesEnabled && !over && turn === botColor;
  // Like the selection, a premove belongs to the position it was made in (the bot's turn, `ply`). It is played in
  // the next position (ply + 1) and is stale after that, or after a takeback, without any state reset.
  const [queued, setQueued] = useState<{ ply: number; move: Premove } | null>(null);
  const setPremove = useCallback((move: Premove | null) => setQueued(move ? { ply, move } : null), [ply]);
  const premove = canPremove && queued?.ply === ply ? queued.move : null;

  useEffect(() => {
    if (!queued || queued.ply !== ply - 1 || over || !premovesEnabled || turn !== game.playerColor) return;
    const move = resolvePremove(chess, queued.move, game.playerColor);
    if (!move) return;
    // Let the bot's move finish animating first.
    const timer = setTimeout(() => commitMove(move.from, move.to, move.promotion, true), PREMOVE_DELAY_MS);
    return () => clearTimeout(timer);
    // Runs once per position: queueing or cancelling a premove must not trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, over]);

  /* ---------- user interaction ---------- */
  const getTargets = useCallback(
    (from: Square) => (userCanMove ? legalTargets(chess, from) : canPremove ? premoveTargets(position, from) : []),
    [chess, userCanMove, canPremove, position],
  );

  const canSelect = useCallback(
    (square: Square) => {
      const piece = chess.get(square);
      if (userCanMove) return !!piece && piece.color === turn;
      return canPremove && !!piece && piece.color === game.playerColor;
    },
    [chess, turn, userCanMove, canPremove, game.playerColor],
  );

  const select = useCallback(
    (square: Square | null) => {
      // Tapping an empty square (or anything that cannot be picked up) cancels a queued premove.
      if (square === null) setPremove(null);
      setSelected(square);
    },
    [setSelected, setPremove],
  );

  const onMove = useCallback(
    (from: Square, to: Square, via: 'tap' | 'drag') => {
      if (!userCanMove && canPremove) {
        setPremove({ from, to });
        setSelected(null);
        return;
      }
      if (!userCanMove) return;
      if (isPromotionMove(chess, from, to)) {
        if (autoQueen) commitMove(from, to, 'q', via === 'tap');
        else setPromotion({ from, to });
        return;
      }
      commitMove(from, to, undefined, via === 'tap');
    },
    [chess, userCanMove, canPremove, autoQueen, commitMove, setPromotion, setSelected, setPremove],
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
    setQueued(null);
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
    position,
    material: useMemo(() => materialSummary(chess), [chess]),
    turn,
    lastMove: last ? { from: last.from, to: last.to } : null,
    checkSquare: checkedKingSquare(chess),
    san: game.san,
    opening,
    outcome: game.outcome,
    orientation,
    selected,
    promotion,
    /** The engine is working whenever it is the bot's turn in a live game. */
    thinking: !over && turn === botColor && !engineError,
    engineError,
    retryEngine,
    bot,
    canHint: canAnalyse && userCanMove && !hintLoading,
    hintLoading,
    hintArrow: hintMove,
    requestHint,
    evaluation: showEvalBar && canAnalyse ? evaluation : null,
    animation,
    userCanMove,
    canPremove,
    premove,
    cancelPremove: () => setPremove(null),
    canUndo,
    botColor,
    setSelected: select,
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

const HINT_DEPTH = 14;
/** Slightly longer than the board's move animation (180 ms). */
const PREMOVE_DELAY_MS = 200;
const EVAL_DEPTH = 12;

/** Evaluation from White's point of view, for the evaluation bar. */
export type Evaluation = { cp: number; mate?: number };

function toWhiteEvaluation(line: EngineLine, sideToMove: Color): Evaluation {
  const sign = sideToMove === 'w' ? 1 : -1;
  return {
    cp: sign * scoreToCp(line),
    mate: line.mate === undefined ? undefined : sign * line.mate,
  };
}

/** The opening book, once loaded (`null` while loading or if it failed to load). */
function useBook(): BookData | null {
  const [book, setBook] = useState<BookData | null>(null);
  useEffect(() => {
    let live = true;
    loadBook()
      .then((b) => live && setBook(b))
      .catch((err: unknown) => console.warn('[book]', err));
    return () => {
      live = false;
    };
  }, []);
  return book;
}

/**
 * The bot's move: from the opening book while the bot is within its book depth and the position is known,
 * otherwise from the engine. A book that fails to load only means the engine plays the opening too.
 */
async function chooseBotMove(
  engine: EngineService,
  fen: string,
  ply: number,
  bot: BotProfile | null,
  signal: AbortSignal,
): Promise<string> {
  if (bot) {
    const book = await loadBook().catch(() => null);
    if (signal.aborted) throw new EngineAbortedError();
    const move = book ? pickBookMove(book, fen, ply, bot.book) : null;
    if (move) return move;
  }
  const { move } = await engine.getMove({ fen, strength: bot?.strength, signal });
  return move;
}

function engineErrorMessage(err: unknown): string {
  console.warn('[engine]', err);
  return 'The chess engine stopped responding.';
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new EngineAbortedError());
    if (ms <= 0) return resolve();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new EngineAbortedError());
      },
      { once: true },
    );
  });
}
