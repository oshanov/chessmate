import type { UciMove } from '../chess/types';

/**
 * Engine abstraction. The app never talks to a concrete engine directly: screens use `EngineService`,
 * and `createEngine` picks the implementation (Stockfish in the browser, `MockEngine` elsewhere).
 */
export interface EngineService {
  readonly info: EngineInfo;
  /** Prepare the engine (load binaries, networks, …). Safe to call more than once. */
  init(): Promise<void>;
  /** Pick a move for the side to move in `fen`. Rejects with `EngineAbortedError` when aborted. */
  getMove(request: EngineMoveRequest): Promise<EngineMoveResult>;
  /** Evaluate a position at full strength. Only when `info.capabilities.analysis` is true. */
  analyse?(request: EngineAnalysisRequest): Promise<EngineAnalysis>;
  /** Release resources. The instance must not be used afterwards. */
  dispose(): void;
}

export type EngineInfo = {
  id: string;
  name: string;
  /** Plain-language description shown to the player. */
  description: string;
  /**
   * `true` for placeholder engines that do not evaluate positions.
   * The UI must label these honestly and never present them as AI.
   */
  isPlaceholder: boolean;
  capabilities: {
    /** Supports adjustable playing strength. */
    strength: boolean;
    /** Returns evaluations / principal variations. */
    analysis: boolean;
  };
};

/**
 * How strongly the engine plays one move.
 * - `weakened`: Stockfish searches `multiPv` candidate moves to `depth`, then the bot picks one at random,
 *   favouring better moves (see `pickWeakenedMove`). Used below Stockfish's own 1320 Elo floor.
 * - `elo`: Stockfish's built-in `UCI_LimitStrength` / `UCI_Elo`.
 * - `full`: no handicap.
 * `nodes` keeps strength the same on fast and slow devices; `maxTimeMs` caps thinking on slow ones.
 */
export type EngineStrength =
  | { kind: 'weakened'; depth: number; multiPv: number; temperatureCp: number }
  | { kind: 'elo'; elo: number; nodes: number; maxTimeMs: number }
  | { kind: 'full'; nodes: number; maxTimeMs: number };

export type EngineMoveRequest = {
  fen: string;
  /** Defaults to full strength. Ignored by engines without `capabilities.strength`. */
  strength?: EngineStrength;
  signal?: AbortSignal;
};

export type EngineMoveResult = {
  move: UciMove;
  /** Centipawns from the side to move's view, when the engine evaluates. */
  scoreCp?: number;
  /** Mate in N (positive = side to move mates). */
  mate?: number;
};

export type EngineAnalysisRequest = {
  fen: string;
  depth: number;
  /** Number of best lines to return (default 1). */
  multiPv?: number;
  signal?: AbortSignal;
};

export type EngineLine = {
  /** Scores are from the side to move's point of view. */
  scoreCp?: number;
  mate?: number;
  pv: UciMove[];
};

export type EngineAnalysis = {
  depth: number;
  /** Best line first. Empty when the side to move has no legal move. */
  lines: EngineLine[];
};

export class EngineAbortedError extends Error {
  constructor() {
    super('Engine request aborted');
    this.name = 'EngineAbortedError';
  }
}

export class EngineNoMoveError extends Error {
  constructor(fen: string) {
    super(`No legal moves in position: ${fen}`);
    this.name = 'EngineNoMoveError';
  }
}

/** The engine could not be started or stopped answering, even after a restart. */
export class EngineFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EngineFailedError';
  }
}
