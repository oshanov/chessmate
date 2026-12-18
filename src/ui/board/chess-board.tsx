import { Fragment, memo, type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Line, Polygon } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import {
  ALL_SQUARES,
  isLightSquare,
  pointToSquare,
  squareToGrid,
  type BoardPiece,
  type Color,
  type Square,
} from '@/core/chess';
import { useBoardTheme } from '@/theme';

import { PieceImage } from './piece';

export type BoardAnimation = {
  /** Changes for every new animated move (e.g. the ply number). */
  key: string;
  moves: { from: Square; to: Square }[];
};

export type BoardArrow = { from: Square; to: Square; color?: string };

export type ChessBoardProps = {
  size: number;
  position: Partial<Record<Square, BoardPiece>>;
  orientation: Color;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  /** A queued premove, highlighted until it is played or cancelled. */
  premove?: { from: Square; to: Square } | null;
  /** Right click on the board (web): cancels a premove, as on Lichess. */
  onCancel?: () => void;
  checkSquare?: Square | null;
  /** Arrows drawn over the pieces (e.g. an engine hint). */
  arrows?: readonly BoardArrow[];
  /** Animate these piece moves (omit for moves the user dragged). */
  animation?: BoardAnimation | null;
  /** Interaction. When `interactive` is false the board is a static diagram. */
  interactive?: boolean;
  selected?: Square | null;
  /** Legal destinations for a piece; used for hints and drop validation. */
  getTargets?: (from: Square) => Square[];
  /** Whether the user may pick up the piece on this square right now. */
  canSelect?: (square: Square) => boolean;
  onSelect?: (square: Square | null) => void;
  onMove?: (from: Square, to: Square, via: 'tap' | 'drag') => void;
};

const ANIMATION_MS = 180;
/**
 * Browser-only: stop the page from scrolling, zooming or selecting text while a piece is tapped or dragged
 * (otherwise a drag on a phone scrolls the page instead of moving the piece).
 */
const WEB_BOARD_STYLE =
  Platform.OS === 'web'
    ? ({ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', cursor: 'pointer' } as unknown as ViewStyle)
    : null;
const DRAG_LIFT = 1.15;

export const ChessBoard = memo(function ChessBoard({
  size,
  position,
  orientation,
  showCoordinates = true,
  showLegalMoves = true,
  lastMove,
  premove,
  onCancel,
  checkSquare,
  arrows,
  animation,
  interactive = false,
  selected = null,
  getTargets,
  canSelect,
  onSelect,
  onMove,
}: ChessBoardProps) {
  const theme = useBoardTheme();
  const sq = size / 8;

  const targets = useMemo(
    () => (selected && getTargets ? new Set(getTargets(selected)) : new Set<Square>()),
    [selected, getTargets],
  );

  /* ---------- right click (web) ---------- */
  const boardRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !onCancel) return;
    // On the web a View's ref is its DOM element.
    const node = boardRef.current as unknown as HTMLElement | null;
    if (!node?.addEventListener) return;
    const handler = (e: Event) => {
      e.preventDefault();
      onCancel();
    };
    node.addEventListener('contextmenu', handler);
    return () => node.removeEventListener('contextmenu', handler);
  }, [onCancel]);

  /* ---------- gesture handling ---------- */
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const touch = useRef<{ square: Square | null; wasSelected: boolean; canDrag: boolean }>({
    square: null,
    wasSelected: false,
    canDrag: false,
  });
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragging = useSharedValue(false);

  const handleDown = useCallback(
    (x: number, y: number) => {
      const square = pointToSquare(x, y, size, orientation);
      touch.current = { square, wasSelected: false, canDrag: false };
      if (!square) return;
      if (selected && targets.has(square)) {
        onMove?.(selected, square, 'tap');
        return;
      }
      if (canSelect?.(square)) {
        touch.current = { square, wasSelected: selected === square, canDrag: true };
        onSelect?.(square);
      } else {
        onSelect?.(null);
      }
    },
    [size, orientation, selected, targets, canSelect, onSelect, onMove],
  );

  const handleDragStart = useCallback(() => {
    if (touch.current.canDrag && touch.current.square) setDragFrom(touch.current.square);
  }, []);

  const handleUp = useCallback(
    (x: number, y: number, dragged: boolean) => {
      const from = touch.current.square;
      const { canDrag, wasSelected } = touch.current;
      setDragFrom(null);
      if (!from || !canDrag) return;
      if (dragged) {
        const to = pointToSquare(x, y, size, orientation);
        if (to && to !== from && getTargets?.(from).includes(to)) onMove?.(from, to, 'drag');
      } else if (wasSelected) {
        onSelect?.(null);
      }
    },
    [size, orientation, getTargets, onMove, onSelect],
  );

  const threshold = sq * 0.15;
  const pan = usePanGesture({
    enabled: interactive,
    minDistance: 0,
    shouldCancelWhenOutside: false,
    onBegin: (e) => {
      'worklet';
      dragX.value = e.x;
      dragY.value = e.y;
      dragging.value = false;
      scheduleOnRN(handleDown, e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      dragX.value = e.x;
      dragY.value = e.y;
      if (!dragging.value && Math.hypot(e.translationX, e.translationY) > threshold) {
        dragging.value = true;
        scheduleOnRN(handleDragStart);
      }
    },
    onFinalize: (e) => {
      'worklet';
      const wasDragging = dragging.value;
      dragging.value = false;
      scheduleOnRN(handleUp, e.x, e.y, wasDragging && !e.canceled);
    },
  });

  const ghostStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dragX.value - (sq * DRAG_LIFT) / 2 },
      { translateY: dragY.value - sq * DRAG_LIFT * 0.85 },
    ],
  }));

  /* ---------- rendering ---------- */
  const animatedTo = useMemo(() => {
    const map = new Map<Square, Square>();
    animation?.moves.forEach((m) => map.set(m.to, m.from));
    return map;
  }, [animation]);

  const squares = useMemo(
    () =>
      ALL_SQUARES.map((square) => {
        const { col, row } = squareToGrid(square, orientation);
        return (
          <View
            key={square}
            style={{
              position: 'absolute',
              left: col * sq,
              top: row * sq,
              width: sq,
              height: sq,
              backgroundColor: isLightSquare(square) ? theme.light : theme.dark,
            }}
          />
        );
      }),
    [orientation, sq, theme],
  );

  const highlight = (square: Square | null | undefined, color: string, key: string) => {
    if (!square) return null;
    const { col, row } = squareToGrid(square, orientation);
    return (
      <View
        key={key}
        pointerEvents="none"
        style={{ position: 'absolute', left: col * sq, top: row * sq, width: sq, height: sq, backgroundColor: color }}
      />
    );
  };

  const coordinates = showCoordinates
    ? ALL_SQUARES.flatMap((square) => {
        const { col, row } = squareToGrid(square, orientation);
        const labels = [];
        const color = isLightSquare(square) ? theme.dark : theme.light;
        const fontSize = Math.max(8, sq * 0.2);
        if (col === 0) {
          labels.push(
            <Animated.Text key={`r${square}`} style={[styles.coord, { left: 2, top: row * sq + 1, color, fontSize }]}>
              {square[1]}
            </Animated.Text>,
          );
        }
        if (row === 7) {
          labels.push(
            <Animated.Text
              key={`f${square}`}
              style={[
                styles.coord,
                { left: (col + 1) * sq - fontSize * 0.75, top: size - fontSize * 1.3, color, fontSize },
              ]}>
              {square[0]}
            </Animated.Text>,
          );
        }
        return labels;
      })
    : null;

  const hints = showLegalMoves
    ? [...targets].map((square) => {
        const { col, row } = squareToGrid(square, orientation);
        const occupied = !!position[square];
        return (
          <View
            key={`h${square}`}
            pointerEvents="none"
            style={[styles.hintCell, { left: col * sq, top: row * sq, width: sq, height: sq }]}>
            {occupied ? (
              <View
                style={{
                  width: sq,
                  height: sq,
                  borderRadius: sq / 2,
                  borderWidth: sq * 0.08,
                  borderColor: theme.hint,
                }}
              />
            ) : (
              <View style={{ width: sq * 0.3, height: sq * 0.3, borderRadius: sq, backgroundColor: theme.hint }} />
            )}
          </View>
        );
      })
    : null;

  const pieces = (Object.entries(position) as [Square, BoardPiece][]).map(([square, piece]) => {
    const from = animatedTo.get(square);
    const key = from && animation ? `${square}:${animation.key}` : `${square}:${piece.color}${piece.type}`;
    return (
      <BoardPieceView
        key={key}
        square={square}
        piece={piece}
        orientation={orientation}
        sq={sq}
        animateFrom={from}
        dimmed={dragFrom === square}
      />
    );
  });

  const ghostPiece = dragFrom ? position[dragFrom] : undefined;

  return (
    <GestureDetector gesture={pan}>
      <View
        ref={boardRef}
        style={[styles.board, WEB_BOARD_STYLE, { width: size, height: size }]}
        accessibilityLabel="Chess board"
        accessibilityRole={interactive ? 'adjustable' : 'image'}>
        {squares}
        {theme && lastMove ? highlight(lastMove.from, theme.lastMove, 'lmf') : null}
        {theme && lastMove ? highlight(lastMove.to, theme.lastMove, 'lmt') : null}
        {premove ? highlight(premove.from, PREMOVE_COLOR, 'pmf') : null}
        {premove ? highlight(premove.to, PREMOVE_COLOR, 'pmt') : null}
        {highlight(selected, theme.selected, 'sel')}
        {checkSquare ? (
          <View
            pointerEvents="none"
            style={[
              styles.check,
              {
                left: squareToGrid(checkSquare, orientation).col * sq,
                top: squareToGrid(checkSquare, orientation).row * sq,
                width: sq,
                height: sq,
                borderRadius: sq / 2,
                shadowColor: theme.check,
                backgroundColor: theme.check,
              },
            ]}
          />
        ) : null}
        {coordinates}
        {pieces}
        {hints}
        {arrows?.length ? <BoardArrows arrows={arrows} orientation={orientation} size={size} /> : null}
        {ghostPiece ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.ghost, { width: sq * DRAG_LIFT, height: sq * DRAG_LIFT }, ghostStyle]}>
            <PieceImage piece={ghostPiece} size={sq * DRAG_LIFT} />
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
});

const ARROW_COLOR = 'rgba(21, 120, 27, 0.8)';
/** Premove squares: a cool red, distinct from the yellow-green last move and selection on every board theme. */
const PREMOVE_COLOR = 'rgba(200, 50, 60, 0.45)';

function BoardArrows({
  arrows,
  orientation,
  size,
}: {
  arrows: readonly BoardArrow[];
  orientation: Color;
  size: number;
}) {
  const sq = size / 8;
  const stroke = sq * 0.18;
  const head = sq * 0.42;
  return (
    <Svg pointerEvents="none" width={size} height={size} style={styles.arrows}>
      {arrows.map(({ from, to, color = ARROW_COLOR }) => {
        const a = squareToGrid(from, orientation);
        const b = squareToGrid(to, orientation);
        const x1 = (a.col + 0.5) * sq;
        const y1 = (a.row + 0.5) * sq;
        const x2 = (b.col + 0.5) * sq;
        const y2 = (b.row + 0.5) * sq;
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const ux = (x2 - x1) / len;
        const uy = (y2 - y1) / len;
        // The line stops where the head starts; the head's tip sits a little before the target centre.
        const tipX = x2 - ux * sq * 0.1;
        const tipY = y2 - uy * sq * 0.1;
        const baseX = tipX - ux * head;
        const baseY = tipY - uy * head;
        const px = -uy * head * 0.55;
        const py = ux * head * 0.55;
        return (
          <Fragment key={`${from}${to}`}>
            <Line x1={x1} y1={y1} x2={baseX} y2={baseY} stroke={color} strokeWidth={stroke} strokeLinecap="round" />
            <Polygon points={`${tipX},${tipY} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}`} fill={color} />
          </Fragment>
        );
      })}
    </Svg>
  );
}

function BoardPieceView({
  square,
  piece,
  orientation,
  sq,
  animateFrom,
  dimmed,
}: {
  square: Square;
  piece: BoardPiece;
  orientation: Color;
  sq: number;
  animateFrom?: Square;
  dimmed: boolean;
}) {
  const { col, row } = squareToGrid(square, orientation);
  const start = animateFrom ? squareToGrid(animateFrom, orientation) : null;
  const tx = useSharedValue(start ? (start.col - col) * sq : 0);
  const ty = useSharedValue(start ? (start.row - row) * sq : 0);

  useEffect(() => {
    tx.value = withTiming(0, { duration: ANIMATION_MS });
    ty.value = withTiming(0, { duration: ANIMATION_MS });
  }, [tx, ty]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.piece,
        {
          left: col * sq,
          top: row * sq,
          width: sq,
          height: sq,
          opacity: dimmed ? 0.35 : 1,
          zIndex: animateFrom ? 2 : 1,
        },
        style,
      ]}>
      <PieceImage piece={piece} size={sq} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  board: { position: 'relative', overflow: 'visible' },
  coord: { position: 'absolute', fontWeight: '700' },
  hintCell: { position: 'absolute', alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  piece: { position: 'absolute' },
  check: {
    position: 'absolute',
    opacity: 0.55,
    shadowOpacity: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  ghost: { position: 'absolute', left: 0, top: 0, zIndex: 10 },
  arrows: { position: 'absolute', left: 0, top: 0, zIndex: 4 },
});
