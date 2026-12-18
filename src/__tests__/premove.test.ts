import { describe, expect, it } from '@jest/globals';
import { Chess } from 'chess.js';

import { piecesBySquare, premoveTargets, replay, resolvePremove } from '@/core/chess';

describe('premoveTargets', () => {
  const start = piecesBySquare(new Chess());

  it('gives pawns one or two steps forward and both diagonals', () => {
    expect(premoveTargets(start, 'e2').sort()).toEqual(['d3', 'e3', 'e4', 'f3']);
    expect(premoveTargets(start, 'a7').sort()).toEqual(['a5', 'a6', 'b6']);
  });

  it('ignores blocking pieces for sliders', () => {
    // The rook on a1 is boxed in, but the bot's reply may open lines, so every square on its lines counts.
    expect(premoveTargets(start, 'a1')).toHaveLength(14);
    expect(premoveTargets(start, 'd1')).toHaveLength(21);
  });

  it('offers castling squares while the king and rooks are at home', () => {
    expect(premoveTargets(start, 'e1')).toEqual(expect.arrayContaining(['g1', 'c1']));
    const moved = piecesBySquare(replay(['e2e4', 'e7e5', 'e1e2']));
    expect(premoveTargets(moved, 'e2')).not.toContain('g2');
  });

  it('returns nothing for an empty square', () => {
    expect(premoveTargets(start, 'e4')).toEqual([]);
  });
});

describe('resolvePremove', () => {
  it('plays a premove that became legal', () => {
    // White premoved Nxe5 while Black was thinking; Black played ...e5.
    const chess = replay(['g1f3', 'e7e5']);
    expect(resolvePremove(chess, { from: 'f3', to: 'e5' }, 'w')).toEqual({ from: 'f3', to: 'e5' });
  });

  it('drops a premove that is not legal after the reply', () => {
    const chess = replay(['e2e4', 'e7e5']);
    expect(resolvePremove(chess, { from: 'e4', to: 'd5' }, 'w')).toBeNull();
    expect(resolvePremove(chess, { from: 'e4', to: 'e5' }, 'w')).toBeNull();
  });

  it('does nothing when it is not that side to move', () => {
    const chess = replay(['e2e4']);
    expect(resolvePremove(chess, { from: 'd2', to: 'd4' }, 'w')).toBeNull();
  });

  it('promotes to a queen', () => {
    const chess = new Chess('8/4P3/8/8/8/8/k7/4K3 w - - 0 1');
    expect(resolvePremove(chess, { from: 'e7', to: 'e8' }, 'w')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' });
  });
});
