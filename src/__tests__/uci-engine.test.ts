import { describe, expect, it } from '@jest/globals';

import {
  EngineAbortedError,
  EngineFailedError,
  EngineNoMoveError,
  STOCKFISH_INFO,
  UciEngine,
  type UciTransport,
} from '@/core/engine';

const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

type GoBehaviour = 'answer' | 'wait-for-stop' | 'crash' | 'silent' | 'no-move';

/** Scripted UCI engine. `behaviour` decides what happens on each `go`. */
class FakeTransport implements UciTransport {
  onLine: ((line: string) => void) | null = null;
  onError: ((error: Error) => void) | null = null;
  readonly log: string[] = [];
  terminated = false;
  private searching = false;

  constructor(
    private readonly behaviour: () => GoBehaviour,
    private readonly lines: string[] = ['info depth 8 multipv 1 score cp 25 pv e2e4 e7e5'],
    private readonly best = 'e2e4',
  ) {}

  send(command: string): void {
    this.log.push(command);
    const reply = (...out: string[]) => setTimeout(() => out.forEach((l) => this.onLine?.(l)), 0);
    if (command === 'uci') reply('id name Fake', 'uciok');
    else if (command === 'isready') reply('readyok');
    else if (command === 'stop' && this.searching) {
      this.searching = false;
      reply(`bestmove ${this.best}`);
    } else if (command.startsWith('go')) {
      const b = this.behaviour();
      if (b === 'answer') reply(...this.lines, `bestmove ${this.best}`);
      else if (b === 'no-move') reply('info depth 0 score mate 0', 'bestmove (none)');
      else if (b === 'wait-for-stop') this.searching = true;
      else if (b === 'crash') setTimeout(() => this.onError?.(new Error('boom')), 0);
    }
  }

  terminate(): void {
    this.terminated = true;
  }
}

function setup(behaviours: GoBehaviour[], lines?: string[], options = {}) {
  const transports: FakeTransport[] = [];
  let i = 0;
  const next = () => behaviours[Math.min(i++, behaviours.length - 1)]!;
  const engine = new UciEngine(
    STOCKFISH_INFO,
    () => {
      const t = new FakeTransport(next, lines);
      transports.push(t);
      return t;
    },
    { stallTimeoutMs: 50, startTimeoutMs: 200, ...options },
  );
  return { engine, transports };
}

describe('UciEngine', () => {
  it('starts the engine and returns its best move with the score', async () => {
    const { engine, transports } = setup(['answer']);
    await expect(engine.getMove({ fen: FEN })).resolves.toEqual({ move: 'e2e4', scoreCp: 25, mate: undefined });
    const log = transports[0]!.log;
    expect(log.slice(0, 2)).toEqual(['uci', 'setoption name Hash value 16']);
    expect(log).toContain('ucinewgame');
    expect(log).toContain(`position fen ${FEN}`);
    expect(log.at(-1)).toMatch(/^go nodes \d+ movetime \d+$/);
  });

  it('sets UCI_Elo for elo bots and does not resend unchanged options', async () => {
    const { engine, transports } = setup(['answer']);
    const strength = { kind: 'elo', elo: 1500, nodes: 1000, maxTimeMs: 100 } as const;
    await engine.getMove({ fen: FEN, strength });
    await engine.getMove({ fen: FEN, strength });
    const log = transports[0]!.log;
    expect(log.filter((l) => l === 'setoption name UCI_Elo value 1500')).toHaveLength(1);
    expect(log.filter((l) => l === 'setoption name UCI_LimitStrength value true')).toHaveLength(1);
    expect(log.filter((l) => l === 'go nodes 1000 movetime 100')).toHaveLength(2);
  });

  it('lets weakened bots choose among the candidate lines', async () => {
    const lines = [
      'info depth 2 multipv 1 score cp 50 pv e2e4',
      'info depth 2 multipv 2 score cp 40 pv d2d4',
      'info depth 2 multipv 3 score cp -300 pv f2f3',
    ];
    const { engine, transports } = setup(['answer'], lines, { random: () => 0.999 });
    const result = await engine.getMove({
      fen: FEN,
      strength: { kind: 'weakened', depth: 2, multiPv: 3, temperatureCp: 10_000 },
    });
    expect(result.move).toBe('f2f3');
    expect(result.scoreCp).toBe(-300);
    expect(transports[0]!.log).toContain('setoption name MultiPV value 3');
    expect(transports[0]!.log.at(-1)).toBe('go depth 2');
  });

  it('on abort sends stop and waits for bestmove before the next search', async () => {
    const { engine, transports } = setup(['wait-for-stop', 'answer']);
    const controller = new AbortController();
    const first = engine.getMove({ fen: FEN, signal: controller.signal });
    const second = engine.analyse!({ fen: FEN, depth: 5 });
    await new Promise((r) => setTimeout(r, 20));
    controller.abort();
    await expect(first).rejects.toBeInstanceOf(EngineAbortedError);
    await expect(second).resolves.toMatchObject({ depth: 8, lines: [{ scoreCp: 25, pv: ['e2e4', 'e7e5'] }] });
    const log = transports[0]!.log;
    const stop = log.indexOf('stop');
    expect(stop).toBeGreaterThan(-1);
    expect(log.indexOf('go depth 5')).toBeGreaterThan(stop);
    expect(transports).toHaveLength(1);
  });

  it('does not start a search that was aborted while waiting in the queue', async () => {
    const { engine, transports } = setup(['answer']);
    const controller = new AbortController();
    controller.abort();
    await expect(engine.getMove({ fen: FEN, signal: controller.signal })).rejects.toBeInstanceOf(EngineAbortedError);
    expect(transports).toHaveLength(0);
  });

  it('restarts a crashed engine once and retries', async () => {
    const { engine, transports } = setup(['crash', 'answer']);
    await expect(engine.getMove({ fen: FEN })).resolves.toMatchObject({ move: 'e2e4' });
    expect(transports).toHaveLength(2);
    expect(transports[0]!.terminated).toBe(true);
  });

  it('gives up with EngineFailedError when the engine stays silent', async () => {
    const { engine, transports } = setup(['silent']);
    await expect(
      engine.getMove({ fen: FEN, strength: { kind: 'full', nodes: 10, maxTimeMs: 10 } }),
    ).rejects.toBeInstanceOf(EngineFailedError);
    expect(transports).toHaveLength(2);
  });

  it('reports a position without legal moves', async () => {
    const { engine } = setup(['no-move']);
    await expect(engine.getMove({ fen: FEN })).rejects.toBeInstanceOf(EngineNoMoveError);
  });

  it('rejects requests after dispose', async () => {
    const { engine } = setup(['answer']);
    engine.dispose();
    await expect(engine.getMove({ fen: FEN })).rejects.toBeInstanceOf(EngineAbortedError);
  });
});
