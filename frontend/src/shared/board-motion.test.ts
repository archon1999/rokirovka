import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { optimisticFen, legalTargets, premoveTargets } from "./board-motion";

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

describe("legal destination markers", () => {
  it("marks only empty knight destinations and ignores the wrong side", () => {
    expect(legalTargets(new Chess(), "g1")).toEqual({ f3: "move", h3: "move" });
    expect(legalTargets(new Chess(), "g8")).toEqual({});
    expect(legalTargets(new Chess(), null)).toEqual({});
  });
  it("excludes pinned moves and marks a legal capture", () => {
    const targets = legalTargets(new Chess("4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1"), "e2");
    expect(targets.e8).toBe("capture");
    expect(targets.d2).toBeUndefined();
    expect(targets.e3).toBe("move");
  });
  it("distinguishes an en passant capture and excludes one exposing the king", () => {
    expect(legalTargets(new Chess("7k/8/8/3pP3/8/8/8/K7 w - d6 0 10"), "e5").d6).toBe("capture");
    expect(legalTargets(new Chess("4r2k/8/8/3pP3/8/8/8/4K3 w - d6 0 10"), "e5").d6).toBeUndefined();
  });
  it("includes castling and one promotion destination for all piece choices", () => {
    expect(legalTargets(new Chess("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1"), "e1")).toMatchObject({ g1: "move", c1: "move" });
    expect(legalTargets(new Chess("7k/P7/8/8/8/8/8/K7 w - - 0 1"), "a7")).toEqual({ a8: "move" });
  });
});

describe("premove destinations", () => {
  it("offers only the waiting side's moves and preserves the actual position", () => {
    const board = new Chess();
    const start = board.fen();
    expect(premoveTargets(board, "g8")).toEqual({ f6: "move", h6: "move" });
    expect(premoveTargets(board, "g1")).toEqual({});
    expect(premoveTargets(board, "d7").e6).toBeUndefined();
    expect(board.fen()).toBe(start);
  });
  it("offers conditional recaptures, en passant, castling and promotion", () => {
    const recapture = new Chess("7k/8/8/8/8/1b6/RP6/1K6 b - - 0 10");
    expect(premoveTargets(recapture, "b1").a2).toBe("capture");
    expect(premoveTargets(new Chess("7k/3p4/8/4P3/8/8/8/K7 b - - 0 10"), "e5").d6).toBe("capture");
    expect(premoveTargets(new Chess("r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1"), "e1").g1).toBe("move");
    expect(premoveTargets(new Chess("7k/P7/8/8/8/8/8/K7 b - - 0 8"), "a7").a8).toBe("move");
  });
});
