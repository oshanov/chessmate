import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { groupMoves } from '@/core/chess';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

/** Horizontal SAN move list that follows the latest move. */
export function MoveList({ san }: { san: readonly string[] }) {
  const theme = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    ref.current?.scrollToEnd({ animated: true });
  }, [san.length]);

  const rows = groupMoves(san);
  const lastIndex = san.length - 1;

  return (
    <View style={[styles.wrap, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        accessibilityLabel="Moves">
        {rows.length === 0 ? (
          <AppText variant="subhead" color="textTertiary">
            No moves yet
          </AppText>
        ) : (
          rows.map((row) => (
            <View key={row.number} style={styles.pair}>
              <AppText variant="subhead" color="textTertiary" tabular>
                {row.number}.
              </AppText>
              <MoveChip text={row.white} current={(row.number - 1) * 2 === lastIndex} />
              {row.black ? <MoveChip text={row.black} current={(row.number - 1) * 2 + 1 === lastIndex} /> : null}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function MoveChip({ text, current }: { text: string; current: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.chip, current && { backgroundColor: theme.accentSoft }]}>
      <AppText variant="subhead" weight={current ? '700' : '500'} color={current ? 'accent' : 'text'}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
    alignItems: 'center',
    minHeight: 40,
  },
  pair: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  chip: { paddingHorizontal: Spacing.xs + 2, paddingVertical: 2, borderRadius: Radius.sm - 2 },
});
