import { Chess, type Move } from 'chess.js';

import type { BoardPiece, Color, GameOutcome, PieceSymbol, Promotion, Square, UciMove } from './types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function toUci(move: Pick<Move, 'from' | 'to' | 'promotion'>): UciMove {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

export function parseUci(uci: UciMove): { from: Square; to: Square; promotion?: Promotion } {
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promo = uci.slice(4, 5);
  return promo ? { from, to, promotion: promo as Promotion } : { from, to };
}

/** Replays a list of UCI moves from the start position. Throws on an illegal move. */
export function replay(moves: readonly UciMove[], fen: string = START_FEN): Chess {
  const chess = new Chess(fen);
  for (const uci of moves) {
    chess.move(parseUci(uci));
  }
  return chess;
}

/** Natural end of the game in the current position, if any (resignation is tracked separately). */
export function getOutcome(chess: Chess): GameOutcome | null {
  if (chess.isCheckmate()) {
    const winner: Color = chess.turn() === 'w' ? 'b' : 'w';
    return { result: winner === 'w' ? '1-0' : '0-1', reason: 'checkmate', winner };
  }
  if (chess.isStalemate()) return draw('stalemate');
  if (chess.isInsufficientMaterial()) return draw('insufficient-material');
  if (chess.isThreefoldRepetition()) return draw('threefold-repetition');
  if (chess.isDrawByFiftyMoves()) return draw('fifty-move-rule');
  return null;
}

function draw(reason: GameOutcome['reason']): GameOutcome {
  return { result: '1/2-1/2', reason, winner: null };
}

export function resignationOutcome(resigning: Color): GameOutcome {
  const winner: Color = resigning === 'w' ? 'b' : 'w';
  return { result: winner === 'w' ? '1-0' : '0-1', reason: 'resignation', winner };
}

/** Legal destination squares for the piece on `from`. */
export function legalTargets(chess: Chess, from: Square): Square[] {
  return chess.moves({ square: from, verbose: true }).map((m) => m.to);
}

export function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  return chess.moves({ square: from, verbose: true }).some((m) => m.to === to && m.promotion !== undefined);
}

/** Square of the king of the side to move when it is in check. */
export function checkedKingSquare(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === turn) return cell.square;
    }
  }
  return null;
}

/** Map of square -> piece for rendering. */
export function piecesBySquare(chess: Chess): Partial<Record<Square, BoardPiece>> {
  const out: Partial<Record<Square, BoardPiece>> = {};
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) out[cell.square] = { type: cell.type, color: cell.color };
    }
  }
  return out;
}

const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const START_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const CAPTURE_ORDER: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];

export type MaterialSummary = {
  /** Pieces of the *opponent* that each side has captured, most valuable first. */
  captured: Record<Color, Exclude<PieceSymbol, 'k'>[]>;
  /** Material advantage in pawns: positive = white is ahead. */
  balance: number;
};

/** Captured pieces and material balance derived from what is left on the board (promotion-safe). */
export function materialSummary(chess: Chess): MaterialSummary {
  const counts: Record<Color, Record<PieceSymbol, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };
  let balance = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      counts[cell.color][cell.type] += 1;
      balance += (cell.color === 'w' ? 1 : -1) * PIECE_VALUES[cell.type];
    }
  }
  const capturedBy = (side: Color) => {
    const opp: Color = side === 'w' ? 'b' : 'w';
    const list: Exclude<PieceSymbol, 'k'>[] = [];
    for (const type of CAPTURE_ORDER) {
      const missing = Math.max(0, START_COUNTS[type] - counts[opp][type]);
      for (let i = 0; i < missing; i += 1) list.push(type);
    }
    return list;
  };
  return { captured: { w: capturedBy('w'), b: capturedBy('b') }, balance };
}

/** SAN history grouped into full moves: [{ number, white, black? }]. */
export function groupMoves(san: readonly string[]) {
  const rows: { number: number; white: string; black?: string }[] = [];
  for (let i = 0; i < san.length; i += 2) {
    rows.push({ number: i / 2 + 1, white: san[i]!, black: san[i + 1] });
  }
  return rows;
}

export const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w');
