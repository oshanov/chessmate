import { MOCK_ENGINE_INFO, MockEngine } from './mock-engine';
import type { EngineInfo, EngineService } from './types';
import { UciEngine } from './uci-engine';
import { canRunStockfish, createWorkerTransport } from './worker-transport';

export * from './bots';
export * from './types';
export { MATE_CP, parseInfo, parseBestMove, scoreToCp, winChance } from './uci';
export { pickWeakenedMove } from './weakened';
export { UciEngine, type UciTransport } from './uci-engine';
export { MOCK_ENGINE_INFO, MockEngine };

export type EngineId = 'mock-random' | 'stockfish';

export const STOCKFISH_INFO: EngineInfo = {
  id: 'stockfish',
  name: 'Stockfish 19',
  description: 'Stockfish 19 (lite network) running in your browser. Free software under the GPL v3.',
  isPlaceholder: false,
  capabilities: { strength: true, analysis: true },
};

/** Whether real bots are available on this platform (the browser build). */
export function isStockfishAvailable(): boolean {
  return canRunStockfish();
}

/**
 * Single place where engine implementations are chosen; callers only depend on `EngineService`.
 * Stockfish runs in a web worker, so outside the browser (Expo Go) the random test engine is used.
 */
export function createEngine(id: EngineId = 'mock-random'): EngineService {
  if (id === 'stockfish' && canRunStockfish()) {
    return new UciEngine(STOCKFISH_INFO, () => createWorkerTransport());
  }
  return new MockEngine();
}

/** Display information without constructing an engine. */
export function getEngineInfo(id: EngineId = 'mock-random'): EngineInfo {
  return id === 'stockfish' && canRunStockfish() ? STOCKFISH_INFO : MOCK_ENGINE_INFO;
}
