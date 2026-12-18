import type { UciMove } from '../chess/types';

import {
  EngineAbortedError,
  EngineFailedError,
  EngineNoMoveError,
  type EngineAnalysis,
  type EngineAnalysisRequest,
  type EngineInfo,
  type EngineMoveRequest,
  type EngineMoveResult,
  type EngineService,
  type EngineStrength,
} from './types';
import { parseBestMove, parseInfo, PvCollector, type UciInfo } from './uci';
import { pickWeakenedMove } from './weakened';

/** A running UCI engine process: a web worker in the browser, a WASM module in Node. */
export interface UciTransport {
  send(command: string): void;
  /** Called for every output line. Set once, right after creation. */
  onLine: ((line: string) => void) | null;
  /** Called when the engine crashes or fails to load. */
  onError: ((error: Error) => void) | null;
  terminate(): void;
}

export type UciEngineOptions = {
  /** Injected for deterministic tests. Defaults to Math.random. */
  random?: () => number;
  /** How long to wait for the engine to start (load WASM, answer `uci`). */
  startTimeoutMs?: number;
  /** Extra time allowed on top of a search's own limit before the engine is considered stuck. */
  stallTimeoutMs?: number;
  /** Transposition table size in MB. */
  hashMb?: number;
};

type SearchResult = { best: UciMove | null; lines: UciInfo[]; depth: number };

const FULL: EngineStrength = { kind: 'full', nodes: 1_000_000, maxTimeMs: 3000 };

/**
 * `EngineService` on top of any UCI engine (Stockfish).
 *
 * - One search at a time: requests wait in a queue, so a late `bestmove` never lands in the wrong position.
 * - Abort sends `stop` and still waits for the engine's `bestmove` before the next request starts.
 * - If the engine crashes or stops answering, it is restarted once and the request is retried.
 */
export class UciEngine implements EngineService {
  private transport: UciTransport | null = null;
  private starting: Promise<void> | null = null;
  private handler: ((line: string) => void) | null = null;
  private failure: ((error: Error) => void) | null = null;
  private readonly sent = new Map<string, string>();
  private queue: Promise<unknown> = Promise.resolve();
  private disposed = false;

  private readonly random: () => number;
  private readonly startTimeoutMs: number;
  private readonly stallTimeoutMs: number;
  private readonly hashMb: number;

  constructor(
    readonly info: EngineInfo,
    private readonly createTransport: () => UciTransport,
    options: UciEngineOptions = {},
  ) {
    this.random = options.random ?? Math.random;
    this.startTimeoutMs = options.startTimeoutMs ?? 20_000;
    this.stallTimeoutMs = options.stallTimeoutMs ?? 10_000;
    this.hashMb = options.hashMb ?? 16;
  }

  init(): Promise<void> {
    return this.enqueue(() => this.ensureStarted());
  }

  getMove({ fen, strength = FULL, signal }: EngineMoveRequest): Promise<EngineMoveResult> {
    return this.enqueue(async () => {
      let result: SearchResult;
      switch (strength.kind) {
        case 'weakened':
          result = await this.search(
            fen,
            { UCI_LimitStrength: 'false', MultiPV: String(strength.multiPv) },
            `go depth ${strength.depth}`,
            0,
            signal,
          );
          break;
        case 'elo':
          result = await this.search(
            fen,
            { UCI_LimitStrength: 'true', UCI_Elo: String(strength.elo), MultiPV: '1' },
            `go nodes ${strength.nodes} movetime ${strength.maxTimeMs}`,
            strength.maxTimeMs,
            signal,
          );
          break;
        case 'full':
          result = await this.search(
            fen,
            { UCI_LimitStrength: 'false', MultiPV: '1' },
            `go nodes ${strength.nodes} movetime ${strength.maxTimeMs}`,
            strength.maxTimeMs,
            signal,
          );
          break;
      }
      if (!result.best) throw new EngineNoMoveError(fen);

      let move = result.best;
      if (strength.kind === 'weakened') {
        const candidates = result.lines.map((l) => ({ move: l.pv[0]!, scoreCp: l.scoreCp, mate: l.mate }));
        if (candidates.length > 0) move = pickWeakenedMove(candidates, strength.temperatureCp, this.random);
      }
      const line = result.lines.find((l) => l.pv[0] === move);
      return { move, scoreCp: line?.scoreCp, mate: line?.mate };
    });
  }

  analyse({ fen, depth, multiPv = 1, signal }: EngineAnalysisRequest): Promise<EngineAnalysis> {
    return this.enqueue(async () => {
      const result = await this.search(
        fen,
        { UCI_LimitStrength: 'false', MultiPV: String(multiPv) },
        `go depth ${depth}`,
        0,
        signal,
      );
      return {
        depth: result.depth,
        lines: result.lines.map((l) => ({ scoreCp: l.scoreCp, mate: l.mate, pv: l.pv })),
      };
    });
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
  }

  /* ---------- internals ---------- */

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(() => {
      if (this.disposed) throw new EngineAbortedError();
      return job();
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private stop(): void {
    const t = this.transport;
    this.transport = null;
    this.starting = null;
    this.handler = null;
    this.failure = null;
    this.sent.clear();
    if (t) {
      t.onLine = null;
      t.onError = null;
      t.terminate();
    }
  }

  private ensureStarted(): Promise<void> {
    if (!this.starting) {
      this.starting = this.start().catch((err: unknown) => {
        this.stop();
        throw err;
      });
    }
    return this.starting;
  }

  private async start(): Promise<void> {
    const t = this.createTransport();
    this.transport = t;
    t.onLine = (text) => {
      for (const line of text.split('\n')) if (line) this.handler?.(line);
    };
    t.onError = (error) => this.failure?.(error);
    await this.exchange('uci', (l) => l === 'uciok', this.startTimeoutMs);
    t.send(`setoption name Hash value ${this.hashMb}`);
    t.send('ucinewgame');
    await this.exchange('isready', (l) => l === 'readyok', this.startTimeoutMs);
  }

  /** Send a command and resolve when a line matches `done`. Rejects on crash or timeout. */
  private exchange(
    command: string,
    done: (line: string) => boolean,
    timeoutMs: number,
    onLine?: (line: string) => void,
  ): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const t = this.transport;
      if (!t) return reject(new EngineFailedError('Engine is not running'));
      const timer = setTimeout(() => finish(new EngineFailedError(`Engine did not answer "${command}"`)), timeoutMs);
      const finish = (error: Error | null, line?: string) => {
        clearTimeout(timer);
        this.handler = null;
        this.failure = null;
        if (error) reject(error);
        else resolve(line!);
      };
      this.handler = (line) => {
        onLine?.(line);
        if (done(line)) finish(null, line);
      };
      this.failure = (error) => finish(error);
      t.send(command);
    });
  }

  private async search(
    fen: string,
    options: Record<string, string>,
    go: string,
    limitMs: number,
    signal: AbortSignal | undefined,
  ): Promise<SearchResult> {
    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) throw new EngineAbortedError();
      try {
        return await this.searchOnce(fen, options, go, limitMs, signal);
      } catch (err) {
        if (err instanceof EngineAbortedError) throw err;
        // Crash or no answer: start a fresh engine and try once more.
        this.stop();
        if (signal?.aborted) throw new EngineAbortedError();
        if (attempt >= 1) {
          throw err instanceof EngineFailedError ? err : new EngineFailedError(String(err));
        }
      }
    }
  }

  private async searchOnce(
    fen: string,
    options: Record<string, string>,
    go: string,
    limitMs: number,
    signal: AbortSignal | undefined,
  ): Promise<SearchResult> {
    await this.ensureStarted();
    if (signal?.aborted) throw new EngineAbortedError();
    const t = this.transport!;
    for (const [name, value] of Object.entries(options)) {
      if (this.sent.get(name) === value) continue;
      t.send(`setoption name ${name} value ${value}`);
      this.sent.set(name, value);
    }
    t.send(`position fen ${fen}`);

    const collector = new PvCollector();
    let aborted = false;
    const onAbort = () => {
      aborted = true;
      this.transport?.send('stop');
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const line = await this.exchange(
        go,
        (l) => l.startsWith('bestmove'),
        limitMs + this.stallTimeoutMs + (limitMs === 0 ? 20_000 : 0),
        (l) => {
          const info = parseInfo(l);
          if (info) collector.add(info);
        },
      );
      if (aborted) throw new EngineAbortedError();
      return { best: parseBestMove(line)?.move ?? null, lines: collector.result(), depth: collector.depth };
    } finally {
      signal?.removeEventListener('abort', onAbort);
    }
  }
}
