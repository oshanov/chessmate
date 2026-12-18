import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { checkedKingSquare, parseUci, piecesBySquare, replay, type Color } from '@/core/chess';
import { getBot, getEngineInfo } from '@/core/engine';
import type { ReviewedMove, SideSummary } from '@/core/review';
import type { SavedGame } from '@/store/games';
import { useSettings } from '@/store/settings';
import { ChessBoard } from '@/ui/board';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { Icon, type IconName } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { MaxContentWidth, Radius, Spacing, useTheme } from '@/theme';

import { EvalGraph } from './eval-graph';
import { formatEval, JUDGEMENT_INFO, moveNumber, sanOf } from './format';
import { useGameReview } from './use-game-review';

const WIDE_BREAKPOINT = 900;
const SIDE_PANEL = 380;
const MAX_BOARD = 560;

export function ReviewScreen({ game }: { game: SavedGame }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const showCoordinates = useSettings((s) => s.showCoordinates);
  const { status, review, evals, fens, progress, retry } = useGameReview(game);
  const last = game.moves.length;
  const [ply, setPly] = useState(0);
  const go = (p: number) => setPly(Math.max(0, Math.min(last, p)));

  // Arrow keys on a computer.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
      else if (e.key === 'ArrowRight') setPly((p) => Math.min(last, p + 1));
      else if (e.key === 'Home') setPly(0);
      else if (e.key === 'End') setPly(last);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last]);

  const wide = width >= WIDE_BREAKPOINT;
  const boardSize = wide
    ? Math.floor(Math.min(height - 120, width - SIDE_PANEL - 3 * Spacing.xl, MAX_BOARD) / 8) * 8
    : Math.floor(Math.min(width - 2 * Spacing.lg, height * 0.5, MAX_BOARD) / 8) * 8;

  const chess = useMemo(() => replay(game.moves.slice(0, ply)), [game.moves, ply]);
  const position = useMemo(() => piecesBySquare(chess), [chess]);
  const played = ply > 0 ? parseUci(game.moves[ply - 1]!) : null;
  const move: ReviewedMove | undefined = ply > 0 ? review.moves[ply - 1] : undefined;
  const bestArrow =
    move?.best && (move.judgement === 'inaccuracy' || move.judgement === 'mistake' || move.judgement === 'blunder')
      ? [{ ...parseUci(move.best), color: 'rgba(21, 120, 27, 0.8)' }]
      : undefined;

  const names = playerNames(game);
  const orientation: Color = game.mode === 'bot' ? game.playerColor : 'w';

  const board = (
    <View style={{ width: boardSize, height: boardSize }}>
      <ChessBoard
        size={boardSize}
        position={position}
        orientation={orientation}
        showCoordinates={showCoordinates}
        lastMove={played}
        checkSquare={checkedKingSquare(chess)}
        arrows={bestArrow}
      />
    </View>
  );

  const nav = (
    <View style={styles.nav}>
      <NavButton icon="backward.end" label="First move" onPress={() => go(0)} disabled={ply === 0} />
      <NavButton icon="chevron.left" label="Previous move" onPress={() => go(ply - 1)} disabled={ply === 0} />
      <NavButton icon="chevron.right" label="Next move" onPress={() => go(ply + 1)} disabled={ply === last} />
      <NavButton icon="forward.end" label="Last move" onPress={() => go(last)} disabled={ply === last} />
    </View>
  );

  const comment = (
    <Card style={styles.comment}>
      {ply === 0 ? (
        <AppText color="textSecondary">Start position. Step through the game with the arrows.</AppText>
      ) : (
        <MoveComment
          move={move}
          san={game.san[ply - 1]!}
          ply={ply - 1}
          bestSan={move?.best ? sanOf(fens[ply - 1]!, move.best) : undefined}
        />
      )}
      {evals[ply] ? (
        <AppText variant="footnote" color="textSecondary" tabular>
          Evaluation {formatEval(evals[ply]!)}
        </AppText>
      ) : null}
    </Card>
  );

  const progressView =
    status === 'running' ? (
      <View style={styles.progress} accessibilityLabel={`Analysing, ${progress.done} of ${progress.total} positions`}>
        <AppText variant="footnote" color="textSecondary" tabular>
          Analysing with Stockfish… {progress.done}/{progress.total}
        </AppText>
        <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
          <View
            style={[
              styles.fill,
              { backgroundColor: theme.accent, width: `${Math.round((100 * progress.done) / progress.total)}%` },
            ]}
          />
        </View>
      </View>
    ) : status === 'failed' ? (
      <View style={styles.progress}>
        <AppText variant="footnote" color="danger">
          The chess engine stopped responding.
        </AppText>
        <Button title="Try again" variant="secondary" onPress={retry} />
      </View>
    ) : status === 'unavailable' ? (
      <AppText variant="footnote" color="textSecondary">
        Game review needs Stockfish, which runs only in the browser version of ChessMate.
      </AppText>
    ) : null;

  const summary = (
    <Card style={styles.summary}>
      <SummaryColumn name={names.w} side="White" summary={review.summary.w} />
      <View style={[styles.divider, { backgroundColor: theme.border }]} />
      <SummaryColumn name={names.b} side="Black" summary={review.summary.b} />
    </Card>
  );

  const moveList = <ReviewMoves moves={review.moves} san={game.san} current={ply} onSelect={go} />;

  const graph = (
    <EvalGraph
      evals={evals.length ? padTo(evals, last + 1) : padTo([], last + 1)}
      moves={review.moves}
      current={ply}
      width={wide ? SIDE_PANEL - 2 * Spacing.lg : boardSize}
      onSelect={go}
    />
  );

  if (wide) {
    return (
      <View style={[styles.screen, styles.wideScreen, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Game review' }} />
        <View style={styles.boardColumn}>
          {board}
          {nav}
        </View>
        <ScrollView
          style={[styles.sidePanel, { backgroundColor: theme.surface, borderColor: theme.border }]}
          contentContainerStyle={styles.sideContent}>
          {progressView}
          {summary}
          {graph}
          {comment}
          {moveList}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.narrow}>
      <Stack.Screen options={{ title: 'Game review' }} />
      {board}
      {graph}
      {nav}
      {comment}
      {progressView}
      {summary}
      {moveList}
    </ScrollView>
  );
}

function padTo<T>(list: readonly (T | null)[], length: number): (T | null)[] {
  return Array.from({ length }, (_, i) => list[i] ?? null);
}

function playerNames(game: SavedGame): Record<Color, string> {
  if (game.mode !== 'bot') return { w: 'White', b: 'Black' };
  const bot = game.engineId === 'stockfish' ? getBot(game.botId).name : getEngineInfo(game.engineId).name;
  return game.playerColor === 'w' ? { w: 'You', b: bot } : { w: bot, b: 'You' };
}

function MoveComment({
  move,
  san,
  ply,
  bestSan,
}: {
  move: ReviewedMove | undefined;
  san: string;
  ply: number;
  bestSan?: string;
}) {
  if (!move) {
    return (
      <AppText weight="600">
        {moveNumber(ply)} {san}
      </AppText>
    );
  }
  const info = JUDGEMENT_INFO[move.judgement];
  return (
    <View style={styles.commentText}>
      <AppText weight="600">
        {moveNumber(ply)} {san}
        {info.symbol}{' '}
        <AppText weight="600" style={{ color: info.color }}>
          {info.label}
        </AppText>
      </AppText>
      {bestSan && bestSan !== san ? (
        <AppText variant="footnote" color="textSecondary">
          Best was {bestSan} (green arrow).
        </AppText>
      ) : null}
    </View>
  );
}

function SummaryColumn({ name, side, summary }: { name: string; side: string; summary: SideSummary }) {
  return (
    <View style={styles.summaryColumn}>
      <AppText weight="700" numberOfLines={1}>
        {name}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {side}
      </AppText>
      <AppText variant="title2" tabular>
        {summary.accuracy === null ? '–' : `${summary.accuracy.toFixed(0)}%`}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        accuracy
      </AppText>
      <View style={styles.counts}>
        <Count kind="inaccuracy" n={summary.inaccuracies} />
        <Count kind="mistake" n={summary.mistakes} />
        <Count kind="blunder" n={summary.blunders} />
      </View>
    </View>
  );
}

function Count({ kind, n }: { kind: 'inaccuracy' | 'mistake' | 'blunder'; n: number }) {
  const info = JUDGEMENT_INFO[kind];
  return (
    <AppText variant="footnote" tabular>
      <AppText variant="footnote" weight="700" style={{ color: info.color }}>
        {n}
      </AppText>{' '}
      {kind === 'inaccuracy' ? (n === 1 ? 'inaccuracy' : 'inaccuracies') : n === 1 ? kind : `${kind}s`}
    </AppText>
  );
}

function ReviewMoves({
  moves,
  san,
  current,
  onSelect,
}: {
  moves: readonly ReviewedMove[];
  san: readonly string[];
  current: number;
  onSelect: (ply: number) => void;
}) {
  const theme = useTheme();
  const rows: number[] = [];
  for (let i = 0; i < san.length; i += 2) rows.push(i);
  return (
    <Card padded={false} style={styles.moves}>
      {rows.map((i) => (
        <View key={i} style={[styles.moveRow, { borderColor: theme.border }]}>
          <AppText variant="subhead" color="textTertiary" tabular style={styles.moveNo}>
            {i / 2 + 1}.
          </AppText>
          {[i, i + 1].map((p) =>
            p < san.length ? (
              <MoveCell
                key={p}
                san={san[p]!}
                move={moves[p]}
                active={current === p + 1}
                onPress={() => onSelect(p + 1)}
              />
            ) : (
              <View key={p} style={styles.moveCell} />
            ),
          )}
        </View>
      ))}
    </Card>
  );
}

function MoveCell({
  san,
  move,
  active,
  onPress,
}: {
  san: string;
  move: ReviewedMove | undefined;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const info = move ? JUDGEMENT_INFO[move.judgement] : null;
  const marked = !!info?.symbol;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={info ? `${san}, ${info.label}` : san}
      onPress={onPress}
      style={[styles.moveCell, active && { backgroundColor: theme.accentSoft }]}>
      <AppText variant="subhead" weight={active ? '700' : '500'} style={marked ? { color: info!.color } : undefined}>
        {san}
        {info?.symbol}
      </AppText>
      {move?.judgement === 'book' ? <Icon name="book" size={12} color="textTertiary" /> : null}
    </Pressable>
  );
}

function NavButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.navButton,
        { backgroundColor: pressed ? theme.surfaceMuted : theme.surface, borderColor: theme.border },
        { opacity: disabled ? 0.35 : 1 },
      ]}>
      <Icon name={icon} size={22} color="text" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  wideScreen: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: Spacing.xl,
    padding: Spacing.xl,
  },
  boardColumn: { gap: Spacing.md },
  sidePanel: {
    width: SIDE_PANEL,
    flexGrow: 0,
    alignSelf: 'stretch',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sideContent: { padding: Spacing.lg, gap: Spacing.md },
  narrow: {
    padding: Spacing.lg,
    gap: Spacing.md,
    alignItems: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  nav: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'center' },
  navButton: {
    width: 56,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comment: { gap: Spacing.xs, alignSelf: 'stretch' },
  commentText: { gap: 2 },
  progress: { gap: Spacing.xs, alignSelf: 'stretch' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6 },
  summary: { flexDirection: 'row', alignSelf: 'stretch', gap: Spacing.md },
  summaryColumn: { flex: 1, gap: 2, alignItems: 'center' },
  divider: { width: StyleSheet.hairlineWidth },
  counts: { marginTop: Spacing.xs, alignItems: 'center' },
  moves: { alignSelf: 'stretch' },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
  },
  moveNo: { width: 36 },
  moveCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
  },
});
