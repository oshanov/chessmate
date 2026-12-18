import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/lib/storage';
import type { BoardThemeId } from '@/theme/board-themes';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export type SettingsState = {
  colorScheme: ColorSchemePreference;
  boardTheme: BoardThemeId;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  highlightLastMove: boolean;
  haptics: boolean;
  autoQueen: boolean;
  set: <K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) => void;
  reset: () => void;
};

export type SettingsValues = Omit<SettingsState, 'set' | 'reset'>;

export const DEFAULT_SETTINGS: SettingsValues = {
  colorScheme: 'system',
  boardTheme: 'walnut',
  showCoordinates: true,
  showLegalMoves: true,
  highlightLastMove: true,
  haptics: true,
  autoQueen: false,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (key, value) => set({ [key]: value } as Partial<SettingsValues>),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    { name: 'chessmate.settings', version: 1, storage: persistStorage },
  ),
);
