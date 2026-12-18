export type BoardThemeId = 'walnut' | 'slate' | 'forest' | 'sand';

export type BoardTheme = {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  /** Overlay for the last move's from/to squares. */
  lastMove: string;
  /** Overlay for the selected square. */
  selected: string;
  /** Dot / ring that marks a legal destination. */
  hint: string;
  /** Radial glow behind a king in check. */
  check: string;
};

export const BoardThemes: Record<BoardThemeId, BoardTheme> = {
  walnut: {
    id: 'walnut',
    name: 'Walnut',
    light: '#F0D9B5',
    dark: '#B58863',
    lastMove: 'rgba(205, 210, 106, 0.55)',
    selected: 'rgba(20, 85, 30, 0.45)',
    hint: 'rgba(20, 30, 20, 0.28)',
    check: 'rgba(230, 40, 30, 0.85)',
  },
  slate: {
    id: 'slate',
    name: 'Slate',
    light: '#DEE3E6',
    dark: '#8CA2AD',
    lastMove: 'rgba(155, 199, 0, 0.42)',
    selected: 'rgba(20, 85, 120, 0.45)',
    hint: 'rgba(10, 30, 50, 0.28)',
    check: 'rgba(230, 40, 30, 0.85)',
  },
  forest: {
    id: 'forest',
    name: 'Forest',
    light: '#E6E9D8',
    dark: '#7D9965',
    lastMove: 'rgba(240, 220, 90, 0.5)',
    selected: 'rgba(30, 60, 20, 0.45)',
    hint: 'rgba(20, 35, 15, 0.3)',
    check: 'rgba(230, 40, 30, 0.85)',
  },
  sand: {
    id: 'sand',
    name: 'Sand',
    light: '#F3E7D3',
    dark: '#C9A879',
    lastMove: 'rgba(120, 180, 220, 0.45)',
    selected: 'rgba(60, 100, 160, 0.45)',
    hint: 'rgba(40, 30, 20, 0.28)',
    check: 'rgba(230, 40, 30, 0.85)',
  },
};

export const BoardThemeList = Object.values(BoardThemes);
