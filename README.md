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
  app/            routes only (Expo Router): (tabs)/ Home, Play, Learn, Profile; game/[id]; review/[id]; new-game;
                  settings; about
                  (tabs)/_layout.web.tsx = bottom tab bar for the website
  features/       screen-level building blocks per feature (game, review, home, play, profile)
  core/chess/     pure TypeScript chess helpers on top of chess.js (no React), incl. premoves
  core/engine/    EngineService interface, Stockfish (UCI) engine, bots, MockEngine
  core/openings/  opening book and opening names (opening-book.json is generated, see below)
  core/review/    game review: per-move labels and accuracy from engine evaluations
  ui/             design-system components; ui/board/ is the chess board
  theme/          color tokens, typography, spacing, board themes
  store/          zustand stores (settings, games) persisted with AsyncStorage
  lib/            small utilities
```

## Engine and bots

Bots, hints and the evaluation bar use [Stockfish](https://github.com/official-stockfish/Stockfish) 19 compiled to
WebAssembly by [stockfish.js](https://github.com/nmrugg/stockfish.js) (npm package `stockfish`, pinned version, lite
single-threaded build, about 1.9 MB). `npm install` copies the engine files into `public/engine/`
(`scripts/copy-engine.mjs`); the folder is not committed. The engine runs in a web worker in the browser, so it needs
no special server headers. In Expo Go (no web workers) the app falls back to `MockEngine`, a random-move test
opponent that is labelled as such.

- `core/engine/uci-engine.ts`: `EngineService` on top of any UCI engine: one search at a time, abort with `stop`,
  restart after a crash.
- `core/engine/bots.ts`: the 8 bots. Levels 1–4 sit below Stockfish's own 1320 Elo floor and pick among the
  engine's candidate moves at random, favouring better ones (`weakened.ts`); levels 5–7 use Stockfish's `UCI_Elo`;
  level 8 is full strength.
- Ratings next to bot names are approximate targets. `npm run calibrate` plays neighbouring levels against each other
  (results in [docs/bots.md](docs/bots.md)); that checks the ladder is even, not that it matches human ratings.

## Opening book

Bots play their first moves from a book built from the [Lichess opening list](https://github.com/lichess-org/chess-openings)
(CC0, copied to `data/chess-openings/`). A move's weight is the number of named lines through it. Each bot has a book
depth (4 plies for Pip up to 24 for Stockfish), skips moves that lose too much for its level and, the stronger it is,
the more it sticks to main lines (`book` in `core/engine/bots.ts`). The same data names the opening during a game.

```bash
npm run build:book    # rebuilds src/core/openings/opening-book.json: every book position is scored by Stockfish (≈ 4 min)
```

The book (≈ 0.9 MB, ≈ 145 KB gzipped) is loaded on demand as its own chunk.

## Game review

`Review game` on a finished game analyses every position with Stockfish (depth 12, in the browser) and labels each
move with the Lichess thresholds on lost winning chance: inaccuracy ≥ 5, mistake ≥ 10, blunder ≥ 15 percentage
points. Accuracy per move uses the Lichess formula; a player's accuracy is the plain mean over their moves (Lichess
also weights by position volatility, so numbers are close to Lichess but not identical). Evaluations are saved with
the game, so a review continues where it stopped.

## Third-party assets

Chess engine: Stockfish and stockfish.js, GNU GPL v3 (`public/engine/COPYING.txt` after install).

Chess pieces (chosen in Settings), all GPL-compatible; the list with authors and licences is `PIECE_SETS` in
`src/ui/board/pieces/sets.ts` and the About screen:

- [Chessnut](https://github.com/LexLuengas/chessnut-pieces) by Alexis Luengas, Apache License 2.0
  (`src/ui/board/pieces/LICENSE-chessnut.txt`).
- Cburnett (Colin M. L. Burnett) and Merida (Armando Hernández Marroquín), GPL v2 or later; Mpchess (Maxime Chupin),
  GPL v3 or later; Celtic and Spatial (Maurizio Monge), MIT (`src/ui/board/pieces/LICENSE-chess-art-MIT.txt`).
  Taken from the [Lichess repository](https://github.com/lichess-org/lila/tree/master/public/piece) by
  `node scripts/build-pieces.mjs`. Sets under CC BY-NC-SA (California, Maestro, Cardinal, …) or "personal use only"
  terms (Alpha) are not GPL-compatible and must not be added.

Opening names and book: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0.

## License

ChessMate is free software under the GNU General Public License v3 or later (see `LICENSE`).
