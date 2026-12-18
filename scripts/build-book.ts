/// <reference types="node" />
/**
 * Builds src/core/openings/opening-book.json from the Lichess opening list (data/chess-openings/*.tsv, CC0).
 *
 * - Every named line contributes its moves to the book; a move's weight is the number of named lines through it.
 * - Every position is evaluated once by Stockfish (lite, single thread) at a fixed depth, so each book move gets
 *   `lossCp`: how much worse it is than the best move. Bots skip moves that lose too much for their level.
 *
 *   npm run build:book                  # depth 14, one engine per CPU core
 *   npm run build:book -- --depth 10    # faster, rougher
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';

import { Chess } from 'chess.js';

import { toUci } from '../src/core/chess/game';
import { STOCKFISH_INFO } from '../src/core/engine';
import { scoreToCp } from '../src/core/engine/uci';
import { UciEngine } from '../src/core/engine/uci-engine';
import { positionKey } from '../src/core/openings/book';
import type { BookData, BookMove } from '../src/core/openings/types';

import { createNodeTransport } from './node-transport';

const SOURCE = 'lichess-org/chess-openings@48a8c0e733facfdc9a3723fe882e51ec28014074';
const DATA_DIR = join(__dirname, '..', 'data', 'chess-openings');
const OUT = join(__dirname, '..', 'src', 'core', 'openings', 'opening-book.json');

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const depth = Number(arg('depth') ?? 14);

/** key -> uci -> { weight, childKey } */
const edges = new Map<string, Map<string, { weight: number; child: string }>>();
const names: BookData['names'] = {};
/** key -> a full FEN for the engine. */
const fens = new Map<string, string>();

for (const file of readdirSync(DATA_DIR)
  .filter((f) => f.endsWith('.tsv'))
  .sort()) {
  const rows = readFileSync(join(DATA_DIR, file), 'utf8').trim().split('\n').slice(1);
  for (const row of rows) {
    const [eco, name, pgn] = row.split('\t') as [string, string, string];
    const chess = new Chess();
    const sans = pgn.split(/\s+/).filter((t) => !/^\d+\.+$/.test(t));
    for (const san of sans) {
      const key = positionKey(chess.fen());
      fens.set(key, chess.fen());
      const move = chess.move(san);
      const child = positionKey(chess.fen());
      const uci = toUci(move);
      const out = edges.get(key) ?? new Map();
      const prev = out.get(uci);
      out.set(uci, { weight: (prev?.weight ?? 0) + 1, child });
      edges.set(key, out);
    }
    const key = positionKey(chess.fen());
    fens.set(key, chess.fen());
    // Several lines can reach one position; the first (most general) name wins.
    names[key] ??= [eco, name];
  }
}

async function evaluateAll(): Promise<Map<string, number>> {
  const queue = [...fens.entries()];
  const total = queue.length;
  const scores = new Map<string, number>();
  const workers = Math.max(1, cpus().length);
  let done = 0;
  await Promise.all(
    Array.from({ length: workers }, async () => {
      const engine = new UciEngine(STOCKFISH_INFO, createNodeTransport, { hashMb: 32 });
      try {
        for (let item = queue.pop(); item; item = queue.pop()) {
          const [key, fen] = item;
          const { lines } = await engine.analyse({ fen, depth });
          // No line = mate or stalemate on the board; the opening list has neither, but stay safe.
          scores.set(key, lines[0] ? scoreToCp(lines[0]) : 0);
          done += 1;
          if (done % 250 === 0) process.stdout.write(`  ${done}/${total}\n`);
        }
      } finally {
        engine.dispose();
      }
    }),
  );
  return scores;
}

async function main() {
  console.log(`${edges.size} positions with book moves, ${fens.size} positions in all, depth ${depth}`);
  const scores = await evaluateAll();
  const moves: BookData['moves'] = {};
  for (const key of [...edges.keys()].sort()) {
    const best = scores.get(key)!;
    const list: BookMove[] = [...edges.get(key)!.entries()]
      .map(([uci, { weight, child }]): BookMove => {
        // The child's score is from the opponent's view, so this move scores -child for us.
        const loss = Math.max(0, Math.round(best + scores.get(child)!));
        return [uci, weight, Math.min(loss, 9999)];
      })
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    moves[key] = list;
  }
  const sortedNames = Object.fromEntries(Object.entries(names).sort(([a], [b]) => a.localeCompare(b)));
  const data: BookData = { meta: { source: SOURCE, depth }, moves, names: sortedNames };
  writeFileSync(OUT, `${JSON.stringify(data)}\n`);
  console.log(`Wrote ${OUT}`);
}

void main();
