import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Color, GameOutcome, UciMove } from '@/core/chess';
import type { BotId, EngineId } from '@/core/engine';
import type { OpeningName } from '@/core/openings/types';
import type { PositionEval } from '@/core/review/review';
import { createId } from '@/lib/id';
import { persistStorage } from '@/lib/storage';

export type GameMode = 'bot' | 'local';

export type SavedGame = {
  id: string;
  mode: GameMode;
  /** Side the user plays against the bot. For local games: the side at the bottom at start. */
  playerColor: Color;
  engineId?: EngineId;
  /** Which bot (strength level) the user plays, for Stockfish games. */
  botId?: BotId;
  /** How many engine hints the user asked for in this game. */
  hintsUsed?: number;
  moves: UciMove[];
  san: string[];
  /** Deepest named opening reached (from the opening book). */
  opening?: OpeningName;
  /** Engine evaluations for the game review, saved as they are computed (`evals[ply]`, ply 0 = start). */
  review?: SavedReview;
  outcome: GameOutcome | null;
  createdAt: number;
  updatedAt: number;
};

export type SavedReview = { depth: number; evals: (PositionEval | null)[] };

export type NewGameOptions = {
  mode: GameMode;
  playerColor: Color;
  engineId?: EngineId;
  botId?: BotId;
};

type GamesState = {
  games: Record<string, SavedGame>;
  createGame: (options: NewGameOptions) => string;
  pushMove: (id: string, uci: UciMove, san: string) => void;
  undoMoves: (id: string, plies: number) => void;
  finishGame: (id: string, outcome: GameOutcome) => void;
  countHint: (id: string) => void;
  setOpening: (id: string, opening: OpeningName | undefined) => void;
  saveReview: (id: string, review: SavedReview) => void;
  deleteGame: (id: string) => void;
  clearHistory: () => void;
};

const MAX_STORED_GAMES = 200;

export const useGames = create<GamesState>()(
  persist(
    (set) => ({
      games: {},
      createGame: ({ mode, playerColor, engineId, botId }) => {
        const now = Date.now();
        const game: SavedGame = {
          id: createId(),
          mode,
          playerColor,
          engineId,
          botId,
          moves: [],
          san: [],
          outcome: null,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ games: prune({ ...s.games, [game.id]: game }) }));
        return game.id;
      },
      pushMove: (id, uci, san) =>
        set((s) =>
          update(s.games, id, (g) => (g.outcome ? g : { ...g, moves: [...g.moves, uci], san: [...g.san, san] })),
        ),
      undoMoves: (id, plies) =>
        set((s) =>
          update(s.games, id, (g) =>
            g.outcome || plies <= 0
              ? g
              : {
                  ...g,
                  moves: g.moves.slice(0, Math.max(0, g.moves.length - plies)),
                  san: g.san.slice(0, Math.max(0, g.san.length - plies)),
                },
          ),
        ),
      finishGame: (id, outcome) => set((s) => update(s.games, id, (g) => (g.outcome ? g : { ...g, outcome }))),
      countHint: (id) =>
        set((s) => update(s.games, id, (g) => (g.outcome ? g : { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 }))),
      setOpening: (id, opening) =>
        set((s) => update(s.games, id, (g) => (g.opening?.name === opening?.name ? g : { ...g, opening }), false)),
      saveReview: (id, review) => set((s) => update(s.games, id, (g) => ({ ...g, review }), false)),
      deleteGame: (id) =>
        set((s) => {
          const { [id]: _removed, ...rest } = s.games;
          return { games: rest };
        }),
      clearHistory: () => set({ games: {} }),
    }),
    {
      name: 'chessmate.games',
      version: 1,
      storage: persistStorage,
      partialize: (s) => ({ games: s.games }),
    },
  ),
);

function update(
  games: Record<string, SavedGame>,
  id: string,
  fn: (g: SavedGame) => SavedGame,
  touch = true,
): Pick<GamesState, 'games'> | Record<string, never> {
  const game = games[id];
  if (!game) return {};
  const next = fn(game);
  if (next === game) return {};
  return { games: { ...games, [id]: touch ? { ...next, updatedAt: Date.now() } : next } };
}

/** Keep storage bounded: drop the oldest finished games beyond the limit. */
function prune(games: Record<string, SavedGame>): Record<string, SavedGame> {
  const list = Object.values(games);
  if (list.length <= MAX_STORED_GAMES) return games;
  const finished = list.filter((g) => g.outcome).sort((a, b) => a.updatedAt - b.updatedAt);
  const drop = new Set(finished.slice(0, list.length - MAX_STORED_GAMES).map((g) => g.id));
  return Object.fromEntries(list.filter((g) => !drop.has(g.id)).map((g) => [g.id, g]));
}

/* ---------- selectors ---------- */

export function sortedGames(games: Record<string, SavedGame>): SavedGame[] {
  return Object.values(games).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function latestUnfinished(games: Record<string, SavedGame>): SavedGame | undefined {
  return sortedGames(games).find((g) => !g.outcome);
}

export type PlayerStats = { played: number; wins: number; draws: number; losses: number };

/** Stats count only finished games against the bot (local games have no "you"). */
export function botStats(games: Record<string, SavedGame>): PlayerStats {
  const stats: PlayerStats = { played: 0, wins: 0, draws: 0, losses: 0 };
  for (const g of Object.values(games)) {
    if (g.mode !== 'bot' || !g.outcome) continue;
    stats.played += 1;
    if (!g.outcome.winner) stats.draws += 1;
    else if (g.outcome.winner === g.playerColor) stats.wins += 1;
    else stats.losses += 1;
  }
  return stats;
}

/** True once persisted games are loaded, so screens do not flash "not found" on launch. */
export function useGamesHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useGames.persist.onFinishHydration(onChange),
    () => useGames.persist.hasHydrated(),
  );
}
