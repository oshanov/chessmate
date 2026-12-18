import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEFAULT_BOT_ID, type BotId } from '@/core/engine/bots';
import { persistStorage } from '@/lib/storage';
import type { BoardThemeId } from '@/theme/board-themes';
import { DEFAULT_PIECE_SET, type PieceSetId } from '@/ui/board/pieces/sets';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export type SettingsState = {
  colorScheme: ColorSchemePreference;
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  highlightLastMove: boolean;
  haptics: boolean;
  autoQueen: boolean;
  /** Let the player queue one move while the bot is thinking. */
  premoves: boolean;
  /** Evaluation bar next to the board in games against bots. Off by default: it gives the game away. */
  showEvalBar: boolean;
  /** Bot picked last time on the New game screen. */
  lastBotId: BotId;
  set: <K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) => void;
  reset: () => void;
};

export type SettingsValues = Omit<SettingsState, 'set' | 'reset'>;

export const DEFAULT_SETTINGS: SettingsValues = {
  colorScheme: 'system',
  boardTheme: 'walnut',
  pieceSet: DEFAULT_PIECE_SET,
  showCoordinates: true,
  showLegalMoves: true,
  highlightLastMove: true,
  haptics: true,
  autoQueen: false,
  premoves: true,
  showEvalBar: false,
  lastBotId: DEFAULT_BOT_ID,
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
