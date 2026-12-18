import { Platform } from 'react-native';

/** Base spacing scale (points). */
export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/** Max width of content on wide screens (keeps the UI responsive on large phones / iPad). */
export const MaxContentWidth = 640;

export const Fonts = {
  sans: Platform.select({ ios: 'System', default: 'sans-serif' }),
  rounded: Platform.select({ ios: 'ui-rounded', default: 'sans-serif' }),
  mono: Platform.select({ ios: 'ui-monospace', default: 'monospace' }),
} as const;

export const Typography = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const;

export type TypographyVariant = keyof typeof Typography;

const light = {
  background: '#F4F2EE',
  surface: '#FFFFFF',
  surfaceMuted: '#ECE9E3',
  border: '#E0DCD4',
  text: '#1B1A17',
  textSecondary: '#6B675F',
  textTertiary: '#9A958B',
  accent: '#2F8F5B',
  accentPressed: '#267A4C',
  accentSoft: '#DCEFE3',
  onAccent: '#FFFFFF',
  danger: '#C8463D',
  dangerSoft: '#F7E1DE',
  warning: '#B7791F',
  overlay: 'rgba(0,0,0,0.4)',
};

const dark: typeof light = {
  background: '#141412',
  surface: '#1F1E1B',
  surfaceMuted: '#2A2925',
  border: '#34332E',
  text: '#F3F1EC',
  textSecondary: '#AAA59B',
  textTertiary: '#77736A',
  accent: '#4CB57A',
  accentPressed: '#3E9D68',
  accentSoft: '#1F3A2A',
  onAccent: '#0E1F15',
  danger: '#E2665C',
  dangerSoft: '#3A211F',
  warning: '#E0A44A',
  overlay: 'rgba(0,0,0,0.6)',
};

export const Palette = { light, dark };
export type ColorScheme = keyof typeof Palette;
export type ThemeColors = typeof light;
export type ThemeColor = keyof ThemeColors;
