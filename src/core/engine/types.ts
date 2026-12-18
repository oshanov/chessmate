import type { UciMove } from '@/core/chess';

/**
 * Engine abstraction. The app never talks to a concrete engine directly:
 * Phase 1 ships `MockEngine`; a real engine (native Stockfish, WASM, server, …)
 * can be added later by implementing this interface, without touching UI code.
 */
export interface EngineService {
  readonly info: EngineInfo;
  /** Prepare the engine (load binaries, networks, …). Safe to call more than once. */
  init(): Promise<void>;
  /** Pick a move for the side to move in `fen`. Rejects with `EngineAbortedError` when aborted. */
  getMove(request: EngineMoveRequest): Promise<EngineMoveResult>;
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

export type EngineMoveRequest = {
  fen: string;
  /** Soft limit on thinking time, ms. */
  movetimeMs?: number;
  /** 0..20 (Stockfish-style "Skill Level"); ignored when unsupported. */
  skill?: number;
  signal?: AbortSignal;
};

export type EngineMoveResult = {
  move: UciMove;
  /** Centipawns from the side to move's view, when the engine evaluates. */
  scoreCp?: number;
  /** Mate in N (positive = side to move mates). */
  mate?: number;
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
