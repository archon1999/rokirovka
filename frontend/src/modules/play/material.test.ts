import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { materialBalance } from "./material";
import { clockText } from "./chess-utils";

describe("material from the viewed board", () => {
  it("shows a pawn after a capture and cancels out equal exchanges", () => {
    const board = new Chess();
    for (const move of ["e4", "d5", "exd5"]) board.move(move);
    const before = board.fen();
    board.move("Qxd5");
    expect(materialBalance(board.fen()).white).toEqual({ pieces: [], advantage: 0 });
    expect(materialBalance(before).white).toEqual({ pieces: [{ type: "p", count: 1 }], advantage: 1 });
  });
  it("uses net material for imbalanced trades and promotions", () => {
    const result = materialBalance("3q3k/8/8/8/8/8/PP6/R6K w - - 0 1");
    expect(result.black.advantage).toBe(2);
    expect(result.white.advantage).toBe(0);
    expect(result.white.pieces[0]).toEqual({ type: "p", count: 2 });
    const promotion = new Chess("7k/P7/8/8/8/8/p7/7K w - - 0 1");
    promotion.move("a8=Q+");
    expect(materialBalance(promotion.fen()).white.advantage).toBe(8);
  });
  it("shows tenths on low game clocks without changing tournament countdowns", () => {
    expect(clockText(10000, true)).toBe("0:10");
    expect(clockText(9401, true)).toBe("0:09.5");
    expect(clockText(1, true)).toBe("0:00.1");
    expect(clockText(-200, true)).toBe("0:00.0");
    expect(clockText(1)).toBe("0:01");
  });
});
