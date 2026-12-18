import { StyleSheet, View } from 'react-native';

import { Badge } from '@/ui/badge';
import { Card } from '@/ui/card';
import { Icon, type IconName } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

/** Honest placeholder for a planned feature: not tappable, clearly marked. */
export function ComingSoonCard({ icon, title, description }: { icon: IconName; title: string; description: string }) {
  const theme = useTheme();
  return (
    <Card style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: theme.surfaceMuted }]}>
        <Icon name={icon} size={22} color="textSecondary" />
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <AppText variant="headline" color="textSecondary" style={styles.title}>
            {title}
          </AppText>
          <Badge label="Soon" />
        </View>
        <AppText variant="footnote" color="textTertiary">
          {description}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  iconWrap: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { flexShrink: 1 },
});
