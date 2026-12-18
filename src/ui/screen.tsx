import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing, useTheme } from '@/theme';

import { AppText } from './text';

type ScreenProps = {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  /** Set when the screen has a native header (stack screens). */
  hasNativeHeader?: boolean;
};

/** Scrollable page with a large title, centered and width-limited for larger screens. */
export function Screen({ title, subtitle, headerRight, children, hasNativeHeader }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingTop: hasNativeHeader ? Spacing.lg : insets.top + Spacing.lg }]}>
      <View style={styles.inner}>
        {title ? (
          <View style={styles.header}>
            <View style={styles.headerText}>
              <AppText variant="largeTitle" accessibilityRole="header">
                {title}
              </AppText>
              {subtitle ? <AppText color="textSecondary">{subtitle}</AppText> : null}
            </View>
            {headerRight}
          </View>
        ) : null}
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxxl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.xl },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  headerText: { flex: 1, gap: Spacing.xs },
});
