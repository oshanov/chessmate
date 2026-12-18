import { StyleSheet, View } from 'react-native';

import type { Color } from '@/core/chess';
import { winChance } from '@/core/engine';
import { AppText } from '@/ui/text';
import { Spacing, useTheme } from '@/theme';

import type { Evaluation } from './use-chess-game';

/** "+0.4", "−1.2", "M3" (White mates), "−M3" (Black mates). From White's point of view. */
export function formatEvaluation({ cp, mate }: Evaluation): string {
  if (mate !== undefined) return mate > 0 ? `M${mate}` : `−M${Math.abs(mate)}`;
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : '−'}${Math.abs(pawns).toFixed(1)}`;
}

/**
 * Thin horizontal evaluation bar above the board. The light part is White's share (chance to win, same
 * curve as Lichess), drawn from the left when White is at the bottom, from the right when the board is flipped.
 */
export function EvalBar({ evaluation, orientation, width }: { evaluation: Evaluation; orientation: Color; width: number }) {
  const theme = useTheme();
  const white = evaluation.mate !== undefined ? (evaluation.mate > 0 ? 1 : 0) : winChance(evaluation.cp);
  const label = formatEvaluation(evaluation);
  return (
    <View
      style={[styles.row, { width }]}
      accessibilityRole="text"
      accessibilityLabel={`Evaluation ${label} for White`}>
      <View style={[styles.track, { backgroundColor: '#3a3a3a', flexDirection: orientation === 'w' ? 'row' : 'row-reverse' }]}>
        <View style={{ width: `${Math.round(white * 1000) / 10}%`, backgroundColor: '#f2f2f2' }} />
      </View>
      <AppText variant="caption" tabular color="textSecondary" style={[styles.label, { color: theme.textSecondary }]}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, alignSelf: 'center', paddingBottom: 4 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  label: { width: 40, textAlign: 'right' },
});
