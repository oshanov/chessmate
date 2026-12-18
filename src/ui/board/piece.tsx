import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { BoardPiece } from '@/core/chess';
import { useSettings } from '@/store/settings';

import { getPieceSet, type PieceSetId } from './pieces/sets';
import type { PieceKey } from './pieces/types';

/** Static SVG piece in the piece set chosen in Settings. Memoized: re-renders only when its inputs change. */
export const PieceImage = memo(function PieceImage({
  piece,
  size,
  setId,
}: {
  piece: BoardPiece;
  size: number;
  /** Overrides the set chosen in Settings (for previews). */
  setId?: PieceSetId;
}) {
  const chosen = useSettings((s) => s.pieceSet);
  const key = `${piece.color}${piece.type}` as PieceKey;
  return <SvgXml xml={getPieceSet(setId ?? chosen).svgs[key]} width={size} height={size} />;
});
