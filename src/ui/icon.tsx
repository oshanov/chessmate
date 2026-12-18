import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme, type ThemeColor } from '@/theme';

/** SF Symbol names used in the app. Each one has a Material Symbol twin for Android and web. */
const MATERIAL = {
  'arrow.clockwise': 'refresh',
  'arrow.counterclockwise': 'rotate_left',
  'arrow.triangle.branch': 'account_tree',
  'arrow.up.arrow.down': 'swap_vert',
  'arrow.uturn.backward': 'undo',
  book: 'menu_book',
  'checkerboard.rectangle': 'grid_view',
  checkmark: 'check',
  'chevron.left': 'chevron_left',
  'chevron.right': 'chevron_right',
  'backward.end': 'first_page',
  'forward.end': 'last_page',
  forward: 'fast_forward',
  'chart.xyaxis.line': 'show_chart',
  'circle.grid.3x3': 'grid_on',
  clock: 'schedule',
  cpu: 'memory',
  crown: 'crown',
  'chart.bar': 'bar_chart',
  'dial.medium': 'speed',
  'equal.circle.fill': 'balance',
  flag: 'flag',
  'flag.fill': 'flag',
  gearshape: 'settings',
  globe: 'language',
  graduationcap: 'school',
  'graduationcap.fill': 'school',
  hammer: 'construction',
  'doc.text': 'description',
  house: 'home',
  'house.fill': 'home',
  'info.circle': 'info',
  'iphone.radiowaves.left.and.right': 'smartphone',
  lightbulb: 'lightbulb',
  link: 'link',
  magnifyingglass: 'search',
  'person.2': 'group',
  'person.2.fill': 'group',
  'person.badge.shield.checkmark': 'verified_user',
  'person.crop.circle': 'person',
  'person.crop.circle.fill': 'person',
  'person.fill': 'person',
  'play.fill': 'play_arrow',
  plus: 'add',
  puzzlepiece: 'extension',
  'square.dashed': 'check_box_outline_blank',
  'textformat.abc': 'text_fields',
  timer: 'timer',
  trash: 'delete',
  'trophy.fill': 'emoji_events',
} as const satisfies Record<string, Extract<SymbolViewProps['name'], object>['web']>;

export type IconName = keyof typeof MATERIAL;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ThemeColor;
  tint?: string;
  weight?: Extract<SymbolViewProps['weight'], string>;
};

/** SF Symbol on iOS, Material Symbol on Android and web. Tinted from the theme by default. */
export function Icon({ name, size = 20, color = 'text', tint, weight = 'semibold' }: IconProps) {
  const theme = useTheme();
  const material = MATERIAL[name];
  return (
    <SymbolView
      name={{ ios: name, android: material, web: material }}
      size={size}
      weight={weight}
      tintColor={tint ?? theme[color]}
      style={{ width: size, height: size }}
    />
  );
}
