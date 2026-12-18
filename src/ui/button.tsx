import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { Radius, Spacing, useTheme } from '@/theme';
import { useSettings } from '@/store/settings';

import { Icon, type IconName } from './icon';
import { AppText } from './text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'lg';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  loading,
  fullWidth,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const haptics = useSettings((s) => s.haptics);

  const palette = {
    primary: { bg: theme.accent, pressed: theme.accentPressed, fg: 'onAccent' as const },
    secondary: { bg: theme.surfaceMuted, pressed: theme.border, fg: 'text' as const },
    ghost: { bg: 'transparent', pressed: theme.surfaceMuted, fg: 'accent' as const },
    danger: { bg: theme.dangerSoft, pressed: theme.border, fg: 'danger' as const },
  }[variant];

  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={() => {
        if (haptics) void Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        { backgroundColor: pressed ? palette.pressed : palette.bg, opacity: inactive ? 0.5 : 1 },
        fullWidth && styles.fullWidth,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={theme[palette.fg]} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={size === 'lg' ? 18 : 16} color={palette.fg} /> : null}
          <AppText variant={size === 'lg' ? 'headline' : 'subhead'} weight="600" color={palette.fg}>
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  md: { minHeight: 44 },
  lg: { minHeight: 54, borderRadius: Radius.lg },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
