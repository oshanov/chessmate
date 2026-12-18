export type PieceKey = 'wk' | 'wq' | 'wr' | 'wb' | 'wn' | 'wp' | 'bk' | 'bq' | 'br' | 'bb' | 'bn' | 'bp';

/** SVG markup for each piece: color letter + piece letter, as in chess.js (`wk`, `bn`, …). */
export type PieceSvgs = Record<PieceKey, string>;
