# Bots and calibration

Ratings next to bot names are approximate. Levels 5–7 show the `UCI_Elo` they ask Stockfish for; Stockfish
calibrated that scale against other engines (CCRL Blitz), not against people. Levels 1–4 are below Stockfish's
1320 floor, so their ratings are derived from how they score against the level above, anchored to level 5 (1500).
None of these numbers is a measured human rating.

| Level | Bot | Shown | How it plays |
| --- | --- | --- | --- |
| 1 | Pip | ≈ 250 | depth 1, all moves as candidates, temperature 300 cp |
| 2 | Rosa | ≈ 550 | depth 1, all moves as candidates, temperature 130 cp |
| 3 | Milo | ≈ 950 | depth 2, 20 candidates, temperature 115 cp |
| 4 | Aiko | ≈ 1300 | depth 2, 20 candidates, temperature 60 cp |
| 5 | Viktor | ≈ 1500 | `UCI_Elo` 1500 |
| 6 | Selin | ≈ 1800 | `UCI_Elo` 1800 |
| 7 | Rustam | ≈ 2200 | `UCI_Elo` 2200 |
| 8 | Stockfish | Max | no handicap, up to 800k nodes / 3 s |

"Temperature": the bot picks among the engine's candidate moves at random with weight `exp(-loss / temperature)`,
where `loss` is how many centipawns a move gives away compared with the best one (`src/core/engine/weakened.ts`).

## Opening book

Since Phase 2.5 the bots open from a book (`book` in `src/core/engine/bots.ts`, data and build in the README):

| Level | Bot | Book depth (plies) | Skips book moves losing more than | Main-line preference (weight power) |
| --- | --- | --- | --- | --- |
| 1–3 | Pip, Rosa, Milo | 4, 6, 8 | 150 cp | 1 |
| 4 | Aiko | 10 | 150 cp | 1.2 |
| 5–6 | Viktor, Selin | 12, 16 | 80 cp | 1.5 |
| 7–8 | Rustam, Stockfish | 20, 24 | 40 cp | 2 |

The calibration below was run before the book existed and without it (`scripts/calibrate.ts` asks the engine for
every move). The book only covers the first moves, so it should change the ladder little, but this is not measured.

## Calibration run (2026-12-18, `npm run calibrate -- --games 50`)

Neighbouring levels, 50 games each, colours alternating, Stockfish 19 lite single-threaded in Node. Target: the
stronger bot scores 65–90%.

| Pair (stronger first) | Wins | Draws | Losses | Score | Elo gap |
| --- | --- | --- | --- | --- | --- |
| Rosa vs Pip | 39 | 9 | 2 | 87% | ≈ 330 |
| Milo vs Rosa | 45 | 1 | 4 | 91% | ≈ 400 |
| Aiko vs Milo | 44 | 0 | 6 | 88% | ≈ 350 |
| Viktor vs Aiko | 35 | 5 | 10 | 75% | ≈ 190 |
| Selin vs Viktor | 37 | 2 | 11 | 76% | ≈ 200 |
| Rustam vs Selin | 37 | 5 | 8 | 79% | ≈ 230 |
| Stockfish vs Rustam | 50 | 0 | 0 | 100% | — |

Notes:

- Milo vs Rosa is 1 point over the target. With 50 games the margin of error is about ±8 points, and repeat runs with
  nearby settings gave 81–96%, so further tuning would chase noise. The jump from depth 1 to depth 2 is the main
  source of the large steps at the bottom of the ladder.
- Stockfish at full strength is not meant to be a ladder step: nothing a human can beat sits within 90% of it.
  A bot around 2600 (`UCI_Elo`) would fill the gap if that is ever wanted.
- Selin vs Viktor (76%) is smaller than Stockfish's own scale suggests (300 Elo ≈ 85%), another sign that the
  `UCI_Elo` numbers are only rough.
