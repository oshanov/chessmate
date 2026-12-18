import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme, type ThemeColor } from '@/theme';

export type IconName = Extract<SymbolViewProps['name'], string>;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ThemeColor;
  tint?: string;
  weight?: Extract<SymbolViewProps['weight'], string>;
};

/** SF Symbol icon (iOS). Tinted from the theme by default. */
export function Icon({ name, size = 20, color = 'text', tint, weight = 'semibold' }: IconProps) {
  const theme = useTheme();
  return (
    <SymbolView
      name={name}
      size={size}
      weight={weight}
      tintColor={tint ?? theme[color]}
      style={{ width: size, height: size }}
    />
  );
}
