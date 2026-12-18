import { router, Stack } from 'expo-router';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { opposite } from '@/core/chess';
import { getEngineInfo } from '@/core/engine';
import { useGames, type SavedGame } from '@/store/games';
import { useSettings } from '@/store/settings';
import { ChessBoard, PromotionPicker } from '@/ui/board';
import { Icon, type IconName } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { MaxContentWidth, Spacing, useTheme } from '@/theme';

import { GameOverCard } from './game-over-card';
import { MoveList } from './move-list';
import { PlayerBar } from './player-bar';
import { useChessGame } from './use-chess-game';

const MAX_BOARD = 600;

export function GameScreen({ game }: { game: SavedGame }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const showCoordinates = useSettings((s) => s.showCoordinates);
  const showLegalMoves = useSettings((s) => s.showLegalMoves);
  const highlightLastMove = useSettings((s) => s.highlightLastMove);
  const createGame = useGames((s) => s.createGame);

  const g = useChessGame(game);
  const boardSize = Math.floor(Math.min(width, height * 0.58, MAX_BOARD) / 8) * 8;

  const isBot = game.mode === 'bot';
  const engineName = isBot ? getEngineInfo(game.engineId).name : null;
  const top = opposite(g.orientation);
  const bottom = g.orientation;

  const nameFor = (color: typeof top) => {
    if (!isBot) return color === 'w' ? 'White' : 'Black';
    return color === game.playerColor ? 'You' : engineName!;
  };
  const iconFor = (color: typeof top): IconName => (isBot && color !== game.playerColor ? 'cpu' : 'person.fill');
  const advantageFor = (color: typeof top) => (color === 'w' ? g.material.balance : -g.material.balance);

  const confirmResign = () =>
    Alert.alert('Resign this game?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Resign', style: 'destructive', onPress: g.resign },
    ]);

  const rematch = () => {
    const id = createGame({
      mode: game.mode,
      playerColor: isBot ? opposite(game.playerColor) : 'w',
      engineId: game.engineId,
    });
    router.replace({ pathname: '/game/[id]', params: { id } });
  };

  const title = isBot ? `vs ${engineName}` : 'Pass & Play';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title }} />
      <View style={styles.content}>
        <PlayerBar
          name={nameFor(top)}
          subtitle={isBot ? (top === 'w' ? 'White' : 'Black') : undefined}
          icon={iconFor(top)}
          color={top}
          captured={g.material.captured[top]}
          advantage={advantageFor(top)}
          active={!g.outcome && g.turn === top}
          thinking={g.thinking && g.botColor === top}
        />
        <View style={[styles.boardWrap, { width: boardSize, height: boardSize }]}>
          <ChessBoard
            size={boardSize}
            position={g.position}
            orientation={g.orientation}
            showCoordinates={showCoordinates}
            showLegalMoves={showLegalMoves}
            lastMove={highlightLastMove ? g.lastMove : null}
            checkSquare={g.checkSquare}
            animation={g.animation}
            interactive={g.userCanMove && !g.promotion}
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
          subtitle={isBot ? (bottom === 'w' ? 'White' : 'Black') : undefined}
          icon={iconFor(bottom)}
          color={bottom}
          captured={g.material.captured[bottom]}
          advantage={advantageFor(bottom)}
          active={!g.outcome && g.turn === bottom}
          thinking={g.thinking && g.botColor === bottom}
        />
        <MoveList san={g.san} />
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.sm }]}>
        {g.outcome ? (
          <GameOverCard
            outcome={g.outcome}
            viewer={isBot ? game.playerColor : null}
            onRematch={rematch}
            onNewGame={() => router.replace({ pathname: '/new-game', params: { mode: game.mode } })}
          />
        ) : (
          <View style={[styles.toolbar, { borderColor: theme.border }]}>
            <ToolbarButton icon="arrow.up.arrow.down" label="Flip" onPress={g.flip} />
            <ToolbarButton icon="arrow.uturn.backward" label="Takeback" onPress={g.undo} disabled={!g.canUndo} />
            <ToolbarButton icon="flag" label="Resign" onPress={confirmResign} />
          </View>
        )}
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
  toolButton: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: 12,
    minWidth: 80,
  },
});
