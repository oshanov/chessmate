import { Text, type TextProps, type TextStyle } from 'react-native';

import { Typography, useTheme, type ThemeColor, type TypographyVariant } from '@/theme';

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ThemeColor;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
  tabular?: boolean;
};

export function AppText({ variant = 'body', color = 'text', align, weight, tabular, style, ...rest }: AppTextProps) {
  const theme = useTheme();
  return (
    <Text
      {...rest}
      style={[
        Typography[variant],
        { color: theme[color] },
        align ? { textAlign: align } : null,
        weight ? { fontWeight: weight } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}
