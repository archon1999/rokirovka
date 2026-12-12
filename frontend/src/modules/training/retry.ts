import { Chess } from "chess.js";
import type { PuzzleSolution } from "../../shared/types";

export function startRetry(solution: Pick<PuzzleSolution, "fen" | "moves">) {
  return { solution, fen: solution.fen, ply: 0, lastMove: "", wrong: false, solved: false };
}

export type Retry = ReturnType<typeof startRetry>;

/** Work only with an already revealed solution. A retry never submits another attempt. */
export function playRetry(current: Retry, uci: string): Retry {
  if (current.solved) return current;
  const { moves } = current.solution;
  const board = new Chess(current.fen);
  const play = (move: string) => board.move({
    from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4],
  });
  play(uci);
  const mate = board.isCheckmate();
  if (!mate && uci !== moves[current.ply]) return { ...current, wrong: true };

  let ply = current.ply + 1;
  let lastMove = uci;
  if (!mate && ply < moves.length) {
    lastMove = moves[ply++];
    play(lastMove);
  }
  return { ...current, fen: board.fen(), ply, lastMove, wrong: false, solved: mate || ply === moves.length };
}
