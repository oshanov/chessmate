import { Pressable, StyleSheet, View } from 'react-native';

import type { Color, Promotion } from '@/core/chess';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

import { PieceImage } from './piece';

const OPTIONS: Promotion[] = ['q', 'r', 'b', 'n'];
const NAMES: Record<Promotion, string> = { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' };

/** Overlay shown on top of the board while the player chooses a promotion piece. */
export function PromotionPicker({
  color,
  size,
  onPick,
  onCancel,
}: {
  color: Color;
  size: number;
  onPick: (piece: Promotion) => void;
  onCancel: () => void;
}) {
  const theme = useTheme();
  const cell = Math.min(size / 5, 80);
  return (
    <Pressable
      accessibilityLabel="Cancel promotion"
      onPress={onCancel}
      style={[StyleSheet.absoluteFill, styles.backdrop, { backgroundColor: theme.overlay }]}>
      <View style={[styles.panel, { backgroundColor: theme.surface }]}>
        <AppText variant="headline" align="center">
          Promote to
        </AppText>
        <View style={styles.row}>
          {OPTIONS.map((p) => (
            <Pressable
              key={p}
              accessibilityRole="button"
              accessibilityLabel={NAMES[p]}
              onPress={() => onPick(p)}
              style={({ pressed }) => [
                styles.option,
                { width: cell, height: cell, backgroundColor: pressed ? theme.accentSoft : theme.surfaceMuted },
              ]}>
              <PieceImage piece={{ type: p, color }} size={cell * 0.85} />
            </Pressable>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  panel: { padding: Spacing.lg, borderRadius: Radius.lg, gap: Spacing.md },
  row: { flexDirection: 'row', gap: Spacing.sm },
  option: { borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
