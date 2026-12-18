import type { UciMove } from '../chess/types';

/** One parsed `info` line that carries a principal variation. */
export type UciInfo = {
  depth: number;
  multipv: number;
  scoreCp?: number;
  mate?: number;
  /** `lowerbound` / `upperbound` scores are provisional and should not be used as the final result. */
  bound?: 'lower' | 'upper';
  pv: UciMove[];
};

/** Parse an `info ... pv ...` line. Returns `null` for other lines (`info string`, `currmove`, ...). */
export function parseInfo(line: string): UciInfo | null {
  if (!line.startsWith('info ')) return null;
  const t = line.trim().split(/\s+/);
  const info: UciInfo = { depth: 0, multipv: 1, pv: [] };
  let hasPv = false;
  let hasScore = false;
  for (let i = 1; i < t.length; i += 1) {
    switch (t[i]) {
      case 'depth':
        info.depth = Number(t[++i]);
        break;
      case 'multipv':
        info.multipv = Number(t[++i]);
        break;
      case 'score': {
        const kind = t[++i];
        const value = Number(t[++i]);
        if (kind === 'cp') info.scoreCp = value;
        else if (kind === 'mate') info.mate = value;
        hasScore = true;
        if (t[i + 1] === 'lowerbound' || t[i + 1] === 'upperbound') {
          info.bound = t[++i] === 'lowerbound' ? 'lower' : 'upper';
        }
        break;
      }
      case 'pv':
        info.pv = t.slice(i + 1);
        hasPv = info.pv.length > 0;
        i = t.length;
        break;
      default:
        break;
    }
  }
  return hasPv && hasScore ? info : null;
}

/** Parse `bestmove e2e4 [ponder e7e5]`. `move` is `null` for `bestmove (none)` (no legal moves). */
export function parseBestMove(line: string): { move: UciMove | null } | null {
  const m = /^bestmove\s+(\S+)/.exec(line.trim());
  if (!m) return null;
  const move = m[1]!;
  return { move: move === '(none)' || move === '0000' ? null : move };
}

/**
 * Collects `info` lines of one search and keeps, per `multipv` index, the latest exact line.
 * Lines from an unfinished deeper iteration replace shallower ones only once they are exact.
 */
export class PvCollector {
  private readonly lines = new Map<number, UciInfo>();

  add(info: UciInfo): void {
    if (info.bound) return;
    const prev = this.lines.get(info.multipv);
    if (!prev || info.depth >= prev.depth) this.lines.set(info.multipv, info);
  }

  /**
   * Final lines sorted by `multipv`. Only lines from the deepest depth that the first line reached
   * are trustworthy for comparing moves, but shallower ones are kept when a search was cut short.
   */
  result(): UciInfo[] {
    return [...this.lines.values()].sort((a, b) => a.multipv - b.multipv);
  }

  get depth(): number {
    return this.lines.get(1)?.depth ?? 0;
  }
}

/** Large centipawn value standing in for a forced mate, closer mates scoring higher. */
export const MATE_CP = 100_000;

/** Convert a score to centipawns from the side to move's view (mates become ±(MATE_CP − distance)). */
export function scoreToCp(score: { scoreCp?: number; mate?: number }): number {
  if (score.mate !== undefined) {
    if (score.mate === 0) return -MATE_CP;
    return score.mate > 0 ? MATE_CP - score.mate : -MATE_CP - score.mate;
  }
  return score.scoreCp ?? 0;
}

/**
 * Chance (0..1) that the side to move wins, from a centipawn score.
 * Same logistic model Lichess uses for its evaluation bar and accuracy.
 */
export function winChance(cp: number): number {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 1 / (1 + Math.exp(-0.00368208 * clamped));
}
