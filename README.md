# ChessMate

iOS-first chess app built with Expo (SDK 58), React Native and TypeScript.

## Run

```bash
npm install
npx expo start        # scan the QR code with Expo Go on your iPhone
```

## Checks

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # expo lint
npm test              # jest (chess core, engine, stores)
```

## Structure

```
src/
  app/            routes only (Expo Router): (tabs)/ Home, Play, Learn, Profile; game/[id]; new-game; settings
  features/       screen-level building blocks per feature (game, home, play, profile)
  core/chess/     pure TypeScript chess helpers on top of chess.js (no React)
  core/engine/    EngineService interface + MockEngine (random legal moves, placeholder)
  ui/             design-system components; ui/board/ is the chess board
  theme/          color tokens, typography, spacing, board themes
  store/          zustand stores (settings, games) persisted with AsyncStorage
  lib/            small utilities
```

## Engine

`core/engine` defines `EngineService`. Phase 1 ships only `MockEngine`, which plays random legal
moves and is labelled as a test opponent in the UI. A real engine is added by implementing
`EngineService` and registering it in `core/engine/index.ts`. No Stockfish code is included yet.

## Third-party assets

Chess pieces: [Chessnut](https://github.com/LexLuengas/chessnut-pieces) by Alexis Luengas,
Apache License 2.0 (`src/ui/board/pieces/LICENSE-chessnut.txt`).
