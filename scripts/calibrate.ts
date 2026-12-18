/// <reference types="node" />
/**
 * Bot ladder calibration: neighbouring bot levels play each other and the stronger one should score 65–90%.
 * This checks that the ladder is even. It does NOT measure human ratings.
 *
 *   npm run calibrate                      # every neighbouring pair, 100 games each, in parallel
 *   npm run calibrate -- --games 40        # fewer games (faster, less precise)
 *   npm run calibrate -- --pair milo,aiko  # one pair (used by the parallel runner)
 */
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';

import { getOutcome, replay } from '../src/core/chess/game';
import { BOTS, getBot, type BotId } from '../src/core/engine/bots';
import { STOCKFISH_INFO } from '../src/core/engine';
import { UciEngine } from '../src/core/engine/uci-engine';

import { createNodeTransport } from './node-transport';

const MAX_PLIES = 300;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

type Score = { a: BotId; b: BotId; games: number; aWins: number; bWins: number; draws: number };

async function playPair(aId: BotId, bId: BotId, games: number): Promise<Score> {
  const a = getBot(aId);
  const b = getBot(bId);
  const score: Score = { a: aId, b: bId, games, aWins: 0, bWins: 0, draws: 0 };
  for (let g = 0; g < games; g += 1) {
    const aWhite = g % 2 === 0;
    const white = new UciEngine(STOCKFISH_INFO, createNodeTransport);
    const black = new UciEngine(STOCKFISH_INFO, createNodeTransport);
    const moves: string[] = [];
    let winner: 'w' | 'b' | null = null;
    try {
      for (let ply = 0; ply < MAX_PLIES; ply += 1) {
        const chess = replay(moves);
        const outcome = getOutcome(chess);
        if (outcome) {
          winner = outcome.winner;
          break;
        }
        const side = chess.turn();
        const bot = (side === 'w') === aWhite ? a : b;
        const engine = side === 'w' ? white : black;
        const { move } = await engine.getMove({ fen: chess.fen(), strength: bot.strength });
        moves.push(move);
      }
    } finally {
      white.dispose();
      black.dispose();
    }
    if (winner === null) score.draws += 1;
    else if ((winner === 'w') === aWhite) score.aWins += 1;
    else score.bWins += 1;
  }
  return score;
}

function runChild(pair: [BotId, BotId], games: number): Promise<Score> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [...process.execArgv, process.argv[1]!, '--pair', pair.join(','), '--games', String(games), '--json'],
      { stdio: ['ignore', 'pipe', 'inherit'] },
    );
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.on('exit', (code) => (code === 0 ? resolve(JSON.parse(out.trim().split('\n').at(-1)!)) : reject(code)));
  });
}

function report(s: Score): string {
  const pct = ((s.bWins + s.draws / 2) / s.games) * 100;
  const ok = pct >= 65 && pct <= 90 ? 'ok' : 'OUT OF RANGE';
  return `${getBot(s.b).name} vs ${getBot(s.a).name}: +${s.bWins} =${s.draws} -${s.aWins} → ${pct.toFixed(0)}% (${ok})`;
}

async function main() {
  const games = Number(arg('games') ?? 100);
  const pair = arg('pair');
  if (pair) {
    const [a, b] = pair.split(',') as [BotId, BotId];
    const s = await playPair(a, b, games);
    console.log(process.argv.includes('--json') ? JSON.stringify(s) : report(s));
    return;
  }
  const pairs = BOTS.slice(1).map((b, i) => [BOTS[i]!.id, b.id] as [BotId, BotId]);
  const limit = Math.max(1, cpus().length);
  const results: Score[] = new Array(pairs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, pairs.length) }, async () => {
      while (next < pairs.length) {
        const i = next++;
        results[i] = await runChild(pairs[i]!, games);
        console.log(report(results[i]!));
      }
    }),
  );
  console.log('\nSummary (stronger bot first):');
  for (const s of results) console.log(report(s));
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});
