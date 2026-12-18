import { CBURNETT } from './cburnett';
import { CELTIC } from './celtic';
import { CHESSNUT } from './chessnut';
import { MERIDA } from './merida';
import { MPCHESS } from './mpchess';
import { SPATIAL } from './spatial';
import type { PieceSvgs } from './types';

export type PieceSetId = 'chessnut' | 'cburnett' | 'merida' | 'mpchess' | 'celtic' | 'spatial';

export type PieceSet = {
  id: PieceSetId;
  name: string;
  author: string;
  /** Licence name and a link to its text. Every set must be compatible with the app's GPL v3. */
  license: { name: string; url: string };
  source: string;
  svgs: PieceSvgs;
};

/**
 * Piece sets offered in Settings. Sets under CC BY-NC-SA (California, Maestro, Cardinal, …) or "personal use only"
 * terms (Alpha) are not GPL-compatible and must not be added. AGPL sets would turn the whole site AGPL.
 */
export const PIECE_SETS: readonly PieceSet[] = [
  {
    id: 'chessnut',
    name: 'Chessnut',
    author: 'Alexis Luengas',
    license: { name: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0' },
    source: 'https://github.com/LexLuengas/chessnut-pieces',
    svgs: CHESSNUT,
  },
  {
    id: 'cburnett',
    name: 'Cburnett',
    author: 'Colin M. L. Burnett',
    license: { name: 'GPL v2 or later', url: 'https://www.gnu.org/licenses/old-licenses/gpl-2.0.html' },
    source: 'https://github.com/lichess-org/lila/tree/master/public/piece/cburnett',
    svgs: CBURNETT,
  },
  {
    id: 'merida',
    name: 'Merida',
    author: 'Armando Hernández Marroquín',
    license: { name: 'GPL v2 or later', url: 'https://www.gnu.org/licenses/old-licenses/gpl-2.0.html' },
    source: 'https://github.com/lichess-org/lila/tree/master/public/piece/merida',
    svgs: MERIDA,
  },
  {
    id: 'mpchess',
    name: 'Mpchess',
    author: 'Maxime Chupin',
    license: { name: 'GPL v3 or later', url: 'https://www.gnu.org/licenses/gpl-3.0.html' },
    source: 'https://github.com/lichess-org/lila/tree/master/public/piece/mpchess',
    svgs: MPCHESS,
  },
  {
    id: 'celtic',
    name: 'Celtic',
    author: 'Maurizio Monge',
    license: { name: 'MIT', url: 'https://github.com/maurimo/chess-art/blob/main/LICENSE' },
    source: 'https://github.com/maurimo/chess-art',
    svgs: CELTIC,
  },
  {
    id: 'spatial',
    name: 'Spatial',
    author: 'Maurizio Monge',
    license: { name: 'MIT', url: 'https://github.com/maurimo/chess-art/blob/main/LICENSE' },
    source: 'https://github.com/maurimo/chess-art',
    svgs: SPATIAL,
  },
];

export const DEFAULT_PIECE_SET: PieceSetId = 'chessnut';

export function getPieceSet(id: PieceSetId | undefined): PieceSet {
  return PIECE_SETS.find((s) => s.id === id) ?? PIECE_SETS[0]!;
}
