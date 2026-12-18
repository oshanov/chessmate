# ChessMate

Chess web app (mobile-first, also works on desktop) built with Expo (SDK 58), React Native Web and TypeScript.
The same code still runs as an iOS/Android app in Expo Go.

## Run

```bash
npm install
npm run web           # dev server, open http://localhost:8081 (or your PC's IP on a phone in the same Wi-Fi)
npx expo start        # native: scan the QR code with Expo Go
```

## Build the website

```bash
npm run build:web     # static site in dist/ (single-page app)
npx serve dist -s     # preview the build locally (-s = send every path to index.html)
```

`dist/` can be hosted on any static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages).
The host must send unknown paths such as `/game/abc` to `index.html`; `public/_redirects` does this on
Netlify and Cloudflare Pages.

The site is an installable web app (PWA): `public/manifest.webmanifest` and `public/icons/`.
On iPhone: Safari > Share > Add to Home Screen. On Android/desktop Chrome: Install app.
Game data is stored in the browser (localStorage) on each device.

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
                  (tabs)/_layout.web.tsx = bottom tab bar for the website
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
