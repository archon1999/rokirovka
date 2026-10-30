import { Chess, type Square } from "chess.js";

// Piece travel is intentionally shorter than a page/theme transition.
export const PIECE_MOVE_MS = 180;

export function legalTargets(board: Chess, square: string | null): Record<string, "move" | "capture"> {
  if (!square || board.get(square as Square)?.color !== board.turn()) return {};
  return Object.fromEntries(board.moves({ square: square as Square, verbose: true }).map((move) => [move.to, move.captured ? "capture" : "move"]));
}

export function optimisticFen(fen: string, uci: string): string | null {
  try {
    const board = new Chess(fen);
    board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return board.fen();
  } catch { return null; }
}
