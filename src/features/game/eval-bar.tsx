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
export function EvalBar({
  evaluation,
  orientation,
  width,
}: {
  /** `null` while the first evaluation is running: the bar shows an even position and no number. */
  evaluation: Evaluation | null;
  orientation: Color;
  width: number;
}) {
  const theme = useTheme();
  if (!evaluation) {
    return (
      <View style={[styles.row, { width }]}>
        <View style={[styles.track, { borderColor: theme.border }]} />
        <AppText variant="caption" color="textSecondary" style={styles.label}>
          …
        </AppText>
      </View>
    );
  }
  const white = evaluation.mate !== undefined ? (evaluation.mate > 0 ? 1 : 0) : winChance(evaluation.cp);
  const label = formatEvaluation(evaluation);
  return (
    <View style={[styles.row, { width }]} accessibilityRole="text" accessibilityLabel={`Evaluation ${label} for White`}>
      <View
        style={[
          styles.track,
          { borderColor: theme.border, flexDirection: orientation === 'w' ? 'row' : 'row-reverse' },
        ]}>
        <View style={{ width: `${Math.round(white * 1000) / 10}%`, backgroundColor: WHITE_SIDE }} />
      </View>
      <AppText variant="caption" tabular color="textSecondary" style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const WHITE_SIDE = '#ffffff';
const BLACK_SIDE = '#2b2b2b';
/** Height of the bar row, reserved by the game screen when the bar is on. */
export const EVAL_BAR_HEIGHT = 18;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, alignSelf: 'center', height: EVAL_BAR_HEIGHT },
  track: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: BLACK_SIDE,
  },
  label: { width: 40, textAlign: 'right' },
});
