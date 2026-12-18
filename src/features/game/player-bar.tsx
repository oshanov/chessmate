import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { Color, PieceSymbol } from '@/core/chess';
import { PieceImage } from '@/ui/board';
import { Icon, type IconName } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

type PlayerBarProps = {
  name: string;
  subtitle?: string;
  icon: IconName;
  color: Color;
  captured: Exclude<PieceSymbol, 'k'>[];
  /** Material advantage for this player in pawns (shown only when > 0). */
  advantage: number;
  active: boolean;
  thinking?: boolean;
};

export function PlayerBar({ name, subtitle, icon, color, captured, advantage, active, thinking }: PlayerBarProps) {
  const theme = useTheme();
  const opp: Color = color === 'w' ? 'b' : 'w';
  return (
    <View style={styles.bar} accessibilityLabel={`${name}${active ? ', to move' : ''}`}>
      <View
        style={[
          styles.avatar,
          { backgroundColor: theme.surfaceMuted, borderColor: active ? theme.accent : 'transparent' },
        ]}>
        <Icon name={icon} size={18} color="textSecondary" />
      </View>
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <AppText variant="headline" numberOfLines={1} style={styles.name}>
            {name}
          </AppText>
          {thinking ? <ActivityIndicator size="small" color={theme.textSecondary} /> : null}
        </View>
        <View style={styles.captured}>
          {captured.length === 0 && subtitle ? (
            <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : (
            captured.map((type, i) => (
              <View key={`${type}${i}`} style={styles.capturedPiece}>
                <PieceImage piece={{ type, color: opp }} size={16} />
              </View>
            ))
          )}
          {advantage > 0 ? (
            <AppText variant="footnote" color="textSecondary" tabular style={styles.adv}>
              +{advantage}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={[styles.turnDot, { backgroundColor: active ? theme.accent : 'transparent' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flexShrink: 1 },
  captured: { flexDirection: 'row', alignItems: 'center', minHeight: 18, flexWrap: 'wrap' },
  capturedPiece: { marginRight: -5 },
  adv: { marginLeft: Spacing.sm },
  turnDot: { width: 8, height: 8, borderRadius: 4 },
});
