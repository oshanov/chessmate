import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, useTheme } from '@/theme';

import { AppText } from './text';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'accent' | 'warning' }) {
  const theme = useTheme();
  const bg = tone === 'accent' ? theme.accentSoft : theme.surfaceMuted;
  const fg = tone === 'accent' ? 'accent' : tone === 'warning' ? 'warning' : 'textSecondary';
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <AppText variant="caption" color={fg} weight="600">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
});
