import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { optimisticFen } from "./board-motion";

describe("legal board previews", () => {
  it("shows the player's move before a server reply", () => {
    const fen = optimisticFen(new Chess().fen(), "e2e4")!;
    const board = new Chess(fen);
    expect(board.get("e4")?.type).toBe("p");
    expect(board.get("e2")).toBeUndefined();
    expect(board.turn()).toBe("b");
  });
  it("moves both castling pieces and removes an en passant capture", () => {
    const castle = new Chess(optimisticFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "e1g1")!);
    expect(castle.get("g1")?.type).toBe("k");
    expect(castle.get("f1")?.type).toBe("r");
    const ep = new Chess(optimisticFen("7k/8/8/3pP3/8/8/8/K7 w - d6 0 10", "e5d6")!);
    expect(ep.get("d5")).toBeUndefined();
    expect(ep.get("d6")?.color).toBe("w");
  });
  it("keeps an underpromotion and rejects illegal drops", () => {
    expect(new Chess(optimisticFen("7k/P7/8/8/8/8/8/K7 w - - 0 1", "a7a8n")!).get("a8")?.type).toBe("n");
    expect(optimisticFen(new Chess().fen(), "e2e5")).toBeNull();
    expect(optimisticFen("invalid", "a1a2")).toBeNull();
  });
});
