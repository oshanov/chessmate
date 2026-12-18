import { StyleSheet, View } from 'react-native';

import { Card } from '@/ui/card';
import { Icon, type IconName } from '@/ui/icon';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

export function ModeCard({
  icon,
  title,
  description,
  onPress,
  badge,
}: {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
  badge?: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <Card onPress={onPress} accessibilityLabel={title} style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: theme.accentSoft }]}>
        <Icon name={icon} size={24} color="accent" />
      </View>
      <View style={styles.text}>
        <AppText variant="headline">{title}</AppText>
        <AppText variant="footnote" color="textSecondary">
          {description}
        </AppText>
        {badge}
      </View>
      <Icon name="chevron.right" size={14} color="textTertiary" />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  iconWrap: { width: 48, height: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 3 },
});
