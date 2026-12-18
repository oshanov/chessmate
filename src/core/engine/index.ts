import { MOCK_ENGINE_INFO, MockEngine } from './mock-engine';
import type { EngineInfo, EngineService } from './types';

export * from './types';
export { MOCK_ENGINE_INFO, MockEngine };

export type EngineId = 'mock-random';

/**
 * Single place where engine implementations are chosen.
 * Phase 2 adds real engines here; callers only depend on `EngineService`.
 */
export function createEngine(id: EngineId = 'mock-random'): EngineService {
  switch (id) {
    case 'mock-random':
      return new MockEngine();
  }
}

export const AVAILABLE_ENGINES: readonly EngineId[] = ['mock-random'];

/** Display information without constructing an engine. */
export function getEngineInfo(id: EngineId = 'mock-random'): EngineInfo {
  switch (id) {
    case 'mock-random':
      return MOCK_ENGINE_INFO;
  }
}
