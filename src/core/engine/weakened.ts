import type { UciMove } from '../chess/types';

import { scoreToCp } from './uci';

export type Candidate = { move: UciMove; scoreCp?: number; mate?: number };

/**
 * Pick one of the engine's candidate moves for a weakened bot.
 *
 * Each candidate gets weight `exp(-loss / temperatureCp)`, where `loss` is how many centipawns it gives
 * away compared with the best candidate. A high temperature makes the bot careless (big mistakes stay
 * likely); a low one makes it play close to the best move. Mates are scored as huge values, so a bot
 * almost never walks into a mate it has seen, but it can still miss one it has not.
 *
 * @param random returns a number in [0, 1); injectable for tests.
 */
export function pickWeakenedMove(
  candidates: readonly Candidate[],
  temperatureCp: number,
  random: () => number = Math.random,
): UciMove {
  if (candidates.length === 0) throw new Error('pickWeakenedMove: no candidates');
  if (candidates.length === 1 || temperatureCp <= 0) return candidates[0]!.move;

  const scores = candidates.map((c) => scoreToCp(c));
  const best = Math.max(...scores);
  const weights = scores.map((s) => Math.exp(-Math.min(best - s, 5000) / temperatureCp));
  const total = weights.reduce((a, b) => a + b, 0);

  let r = random() * total;
  for (let i = 0; i < candidates.length; i += 1) {
    r -= weights[i]!;
    if (r < 0) return candidates[i]!.move;
  }
  return candidates[candidates.length - 1]!.move;
}
