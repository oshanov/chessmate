import { StyleSheet, View } from 'react-native';

import type { PlayerStats } from '@/store/games';
import { Card } from '@/ui/card';
import { AppText } from '@/ui/text';
import { Spacing, useTheme, type ThemeColor } from '@/theme';

export function StatsRow({ stats }: { stats: PlayerStats }) {
  const theme = useTheme();
  const items: { label: string; value: number; color: ThemeColor }[] = [
    { label: 'Played', value: stats.played, color: 'text' },
    { label: 'Won', value: stats.wins, color: 'accent' },
    { label: 'Drawn', value: stats.draws, color: 'textSecondary' },
    { label: 'Lost', value: stats.losses, color: 'danger' },
  ];
  return (
    <Card padded={false} style={styles.card}>
      {items.map((item, i) => (
        <View
          key={item.label}
          style={[styles.cell, i > 0 && { borderLeftColor: theme.border, borderLeftWidth: StyleSheet.hairlineWidth }]}
          accessible
          accessibilityLabel={`${item.label}: ${item.value}`}>
          <AppText variant="title2" color={item.color} tabular>
            {item.value}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {item.label}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: Spacing.md, gap: 2 },
});
