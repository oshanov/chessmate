import { StyleSheet, View } from 'react-native';

import type { Color, GameOutcome } from '@/core/chess';
import { formatReason, outcomeTitle } from '@/lib/format';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { Spacing } from '@/theme';

export function GameOverCard({
  outcome,
  viewer,
  onRematch,
  onNewGame,
}: {
  outcome: GameOutcome;
  viewer: Color | null;
  onRematch: () => void;
  onNewGame: () => void;
}) {
  const won = viewer !== null && outcome.winner === viewer;
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Icon
          name={outcome.winner ? (won || viewer === null ? 'trophy.fill' : 'flag.fill') : 'equal.circle.fill'}
          size={26}
          color={won ? 'accent' : 'textSecondary'}
        />
        <View style={styles.text}>
          <AppText variant="title2">{outcomeTitle(outcome, viewer)}</AppText>
          <AppText color="textSecondary">
            {formatReason(outcome.reason)} · {outcome.result.replace('1/2-1/2', '½–½')}
          </AppText>
        </View>
      </View>
      <View style={styles.actions}>
        <Button title="Rematch" icon="arrow.clockwise" onPress={onRematch} style={styles.flex} />
        <Button title="New game" variant="secondary" icon="plus" onPress={onNewGame} style={styles.flex} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  text: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1 },
});
