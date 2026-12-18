import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { BoardPiece } from '@/core/chess';

import { PIECE_SVGS, type PieceKey } from './pieces/svgs';

/** Static SVG piece. Memoized: re-renders only when type, color or size change. */
export const PieceImage = memo(function PieceImage({ piece, size }: { piece: BoardPiece; size: number }) {
  const key = `${piece.color}${piece.type}` as PieceKey;
  return <SvgXml xml={PIECE_SVGS[key]} width={size} height={size} />;
});
