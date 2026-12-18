import { useColorScheme } from 'react-native';

import { BoardThemes } from './board-themes';
import { Palette, type ColorScheme } from './tokens';

import { useSettings } from '@/store/settings';

/**
 * Current color scheme. The user's preference is applied app-wide through
 * `Appearance.setColorScheme` (see the root layout), so the
 * native tab bar, headers and this hook always agree.
 */
export function useScheme(): ColorScheme {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useTheme() {
  const scheme = useScheme();
  return Palette[scheme];
}

export function useBoardTheme() {
  const id = useSettings((s) => s.boardTheme);
  return BoardThemes[id] ?? BoardThemes.walnut;
}
