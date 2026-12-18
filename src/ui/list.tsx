import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Radius, Spacing, useTheme, type ThemeColor } from '@/theme';

import { Icon, type IconName } from './icon';
import { AppText } from './text';

/** Grouped list section in the iOS "inset grouped" style. */
export function ListSection({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="footnote" color="textSecondary" style={styles.sectionTitle}>
          {title.toUpperCase()}
        </AppText>
      ) : null}
      <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
      {footer ? (
        <AppText variant="footnote" color="textTertiary" style={styles.sectionFooter}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: ThemeColor;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  last?: boolean;
};

export function ListRow({
  title,
  subtitle,
  icon,
  iconColor = 'accent',
  value,
  right,
  onPress,
  chevron,
  destructive,
  disabled,
  last,
}: RowProps) {
  const theme = useTheme();
  const content = (
    <View
      style={[styles.row, !last && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
      {icon ? (
        <View style={styles.iconBox}>
          <Icon name={icon} size={18} color={destructive ? 'danger' : iconColor} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <AppText color={destructive ? 'danger' : disabled ? 'textTertiary' : 'text'}>{title}</AppText>
        {subtitle ? (
          <AppText variant="footnote" color="textSecondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? <AppText color="textSecondary">{value}</AppText> : null}
      {right}
      {chevron ? <Icon name="chevron.right" size={13} color="textTertiary" /> : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => pressed && { backgroundColor: theme.surfaceMuted }}>
      {content}
    </Pressable>
  );
}

export function SwitchRow({
  title,
  subtitle,
  icon,
  value,
  onValueChange,
  last,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  value: boolean;
  onValueChange: (v: boolean) => void;
  last?: boolean;
}) {
  const theme = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      icon={icon}
      last={last}
      right={
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ true: theme.accent }}
          accessibilityLabel={title}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.xs + 2 },
  sectionTitle: { paddingHorizontal: Spacing.lg, letterSpacing: 0.3 },
  sectionFooter: { paddingHorizontal: Spacing.lg },
  group: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 48,
    paddingVertical: Spacing.sm + 2,
    paddingRight: Spacing.lg,
    marginLeft: Spacing.lg,
  },
  iconBox: { width: 24, alignItems: 'center' },
  rowText: { flex: 1, gap: 1 },
});
