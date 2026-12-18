import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { piecesBySquare, replay } from '@/core/chess';
import { describeGame } from '@/features/profile/game-history-list';
import type { SavedGame } from '@/store/games';
import { ChessBoard } from '@/ui/board';
import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

const PREVIEW = 112;

export function ContinueCard({ game }: { game: SavedGame }) {
  const theme = useTheme();
  const chess = useMemo(() => replay(game.moves), [game.moves]);
  const position = useMemo(() => piecesBySquare(chess), [chess]);
  const { title, subtitle } = describeGame(game);
  const yourTurn = game.mode === 'local' || chess.turn() === game.playerColor;
  const open = () => router.push({ pathname: '/game/[id]', params: { id: game.id } });

  return (
    <Card onPress={open} accessibilityLabel={`Continue game ${title}`} style={styles.card}>
      <View style={styles.preview}>
        <ChessBoard size={PREVIEW} position={position} orientation={game.playerColor} showCoordinates={false} />
      </View>
      <View style={styles.body}>
        <AppText variant="caption" color="accent" weight="700">
          {yourTurn ? 'YOUR MOVE' : 'OPPONENT TO MOVE'}
        </AppText>
        <AppText variant="headline">{title}</AppText>
        <AppText variant="footnote" color="textSecondary" numberOfLines={2}>
          {subtitle}
        </AppText>
        {/* Visual call to action: the whole card is the button (no nested pressables). */}
        <View style={[styles.cta, { backgroundColor: theme.accent }]}>
          <Icon name="play.fill" size={14} color="onAccent" />
          <AppText variant="subhead" weight="600" color="onAccent">
            Continue
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'center' },
  preview: { borderRadius: Radius.sm, overflow: 'hidden' },
  body: { flex: 1, gap: Spacing.xs },
  cta: {
    marginTop: Spacing.sm,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
});
