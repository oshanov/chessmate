import { router, Stack, useNavigation } from 'expo-router';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { opposite } from '@/core/chess';
import { formatBotRating, getEngineInfo, isStockfishAvailable } from '@/core/engine';
import { confirmAction } from '@/lib/confirm';
import { useGames, type SavedGame } from '@/store/games';
import { useSettings } from '@/store/settings';
import { ChessBoard, PromotionPicker } from '@/ui/board';
import { Icon, type IconName } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { MaxContentWidth, Spacing, useTheme } from '@/theme';

import { EVAL_BAR_HEIGHT, EvalBar } from './eval-bar';
import { GameOverCard } from './game-over-card';
import { MoveList } from './move-list';
import { PlayerBar } from './player-bar';
import { useChessGame } from './use-chess-game';

const MAX_BOARD = 600;
const MAX_BOARD_WIDE = 720;
/** From this window width the game uses two columns: board on the left, moves and actions on the right. */
const WIDE_BREAKPOINT = 900;
const SIDE_PANEL = 360;
/** Rough height of the stack header + two player bars + padding, used to fit the board in wide layout. */
const WIDE_CHROME_HEIGHT = 64 + 2 * 56 + 32;

export function GameScreen({ game }: { game: SavedGame }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const showCoordinates = useSettings((s) => s.showCoordinates);
  const showLegalMoves = useSettings((s) => s.showLegalMoves);
  const highlightLastMove = useSettings((s) => s.highlightLastMove);
  const showEvalBar = useSettings((s) => s.showEvalBar);
  const createGame = useGames((s) => s.createGame);

  const g = useChessGame(game);
  const navigation = useNavigation();
  const wide = width >= WIDE_BREAKPOINT;
  const evalShown = showEvalBar && !!g.bot;
  const boardSize = wide
    ? Math.floor(
        Math.min(
          height - WIDE_CHROME_HEIGHT - (evalShown ? EVAL_BAR_HEIGHT : 0),
          width - SIDE_PANEL - 3 * Spacing.xl,
          MAX_BOARD_WIDE,
        ) / 8,
      ) * 8
    : Math.floor(Math.min(width, height * 0.58, MAX_BOARD) / 8) * 8;

  const isBot = game.mode === 'bot';
  const engineName = isBot ? (g.bot?.name ?? getEngineInfo(game.engineId).name) : null;
  const top = opposite(g.orientation);
  const bottom = g.orientation;

  const nameFor = (color: typeof top) => {
    if (!isBot) return color === 'w' ? 'White' : 'Black';
    return color === game.playerColor ? 'You' : engineName!;
  };
  const iconFor = (color: typeof top): IconName => (isBot && color !== game.playerColor ? 'cpu' : 'person.fill');
  const subtitleFor = (color: typeof top) => {
    if (!isBot) return undefined;
    const side = color === 'w' ? 'White' : 'Black';
    return g.bot && color !== game.playerColor ? `${formatBotRating(g.bot)} · ${side}` : side;
  };
  const advantageFor = (color: typeof top) => (color === 'w' ? g.material.balance : -g.material.balance);

  const confirmResign = () =>
    confirmAction({ title: 'Resign this game?', confirmLabel: 'Resign', onConfirm: g.resign });

  const rematch = () => {
    const id = createGame({
      mode: game.mode,
      playerColor: isBot ? opposite(game.playerColor) : 'w',
      engineId: game.engineId,
      botId: game.botId,
    });
    router.replace({ pathname: '/game/[id]', params: { id } });
  };

  const title = isBot ? `vs ${engineName}` : 'Pass & Play';
  // On the web a game can be opened from a link or after a page reload, with no screen to go back to.
  const headerLeft =
    Platform.OS === 'web' && !navigation.canGoBack()
      ? () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Home"
            onPress={() => router.replace('/')}
            style={styles.homeButton}>
            <Icon name="house" size={22} color="text" />
          </Pressable>
        )
      : undefined;

  const boardColumn = (
    <View style={wide ? { width: boardSize } : undefined}>
      <PlayerBar
        name={nameFor(top)}
        subtitle={subtitleFor(top)}
        icon={iconFor(top)}
        color={top}
        captured={g.material.captured[top]}
        advantage={advantageFor(top)}
        active={!g.outcome && g.turn === top}
        thinking={g.thinking && g.botColor === top}
      />
      {evalShown ? <EvalBar evaluation={g.evaluation} orientation={g.orientation} width={boardSize} /> : null}
      <View style={[styles.boardWrap, { width: boardSize, height: boardSize }]}>
        <ChessBoard
          size={boardSize}
          position={g.position}
          orientation={g.orientation}
          showCoordinates={showCoordinates}
          showLegalMoves={showLegalMoves}
          lastMove={highlightLastMove ? g.lastMove : null}
          premove={g.premove}
          onCancel={g.cancelPremove}
          checkSquare={g.checkSquare}
          arrows={g.hintArrow ? [g.hintArrow] : undefined}
          animation={g.animation}
          interactive={(g.userCanMove || g.canPremove) && !g.promotion}
          selected={g.selected}
          getTargets={g.getTargets}
          canSelect={g.canSelect}
          onSelect={g.setSelected}
          onMove={g.onMove}
        />
        {g.promotion ? (
          <PromotionPicker color={g.turn} size={boardSize} onPick={g.choosePromotion} onCancel={g.cancelPromotion} />
        ) : null}
      </View>
      <PlayerBar
        name={nameFor(bottom)}
        subtitle={subtitleFor(bottom)}
        icon={iconFor(bottom)}
        color={bottom}
        captured={g.material.captured[bottom]}
        advantage={advantageFor(bottom)}
        active={!g.outcome && g.turn === bottom}
        thinking={g.thinking && g.botColor === bottom}
      />
    </View>
  );

  const engineProblem = g.engineError ? (
    <View style={[styles.engineError, { backgroundColor: theme.surfaceMuted }]}>
      <AppText variant="footnote" style={styles.flex}>
        {g.engineError}
      </AppText>
      <Pressable accessibilityRole="button" onPress={g.retryEngine} style={styles.retry}>
        <AppText variant="footnote" color="accent" weight="700">
          Try again
        </AppText>
      </Pressable>
    </View>
  ) : null;

  const actions = g.outcome ? (
    <GameOverCard
      outcome={g.outcome}
      viewer={isBot ? game.playerColor : null}
      onRematch={rematch}
      onNewGame={() => router.replace({ pathname: '/new-game', params: { mode: game.mode } })}
      onReview={
        game.moves.length > 0 && isStockfishAvailable()
          ? () => router.push({ pathname: '/review/[id]', params: { id: game.id } })
          : undefined
      }
    />
  ) : (
    <View style={[styles.toolbar, { borderColor: theme.border }]}>
      <ToolbarButton icon="arrow.up.arrow.down" label="Flip" onPress={g.flip} />
      <ToolbarButton icon="arrow.uturn.backward" label="Takeback" onPress={g.undo} disabled={!g.canUndo} />
      {g.bot ? (
        <ToolbarButton
          icon="lightbulb"
          label={g.hintLoading ? 'Thinking…' : 'Hint'}
          onPress={g.requestHint}
          disabled={!g.canHint}
        />
      ) : null}
      <ToolbarButton icon="flag" label="Resign" onPress={confirmResign} />
    </View>
  );

  if (wide) {
    return (
      <View style={[styles.screen, styles.wideScreen, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title, headerLeft }} />
        {boardColumn}
        <View style={[styles.sidePanel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <MoveList san={g.san} opening={g.opening} />
          <View style={styles.sideActions}>
            {engineProblem}
            {actions}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title, headerLeft }} />
      <View style={styles.content}>
        {boardColumn}
        <MoveList san={g.san} opening={g.opening} />
      </View>
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.sm }]}>
        {engineProblem}
        {actions}
      </View>
    </View>
  );
}

function ToolbarButton({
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
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.toolButton,
        pressed && { backgroundColor: theme.surfaceMuted },
        { opacity: disabled ? 0.35 : 1 },
      ]}>
      <Icon name={icon} size={20} color="text" />
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  homeButton: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  wideScreen: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: Spacing.xl,
    padding: Spacing.xl,
  },
  sidePanel: {
    width: SIDE_PANEL,
    alignSelf: 'stretch',
    marginVertical: Spacing.sm,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sideActions: { flex: 1, justifyContent: 'flex-end', padding: Spacing.lg },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  boardWrap: { alignSelf: 'center' },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  toolbar: { flexDirection: 'row', justifyContent: 'space-around' },
  engineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 12,
    marginBottom: Spacing.md,
  },
  retry: { paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  flex: { flex: 1 },
  toolButton: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: 12,
    minWidth: 72,
  },
});
