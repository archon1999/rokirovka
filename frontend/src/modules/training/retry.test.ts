import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { analysisLink } from "../../shared/training";
import { playRetry, startRetry } from "./retry";

describe("practice after a completed attempt", () => {
  const solution = { fen: new Chess().fen(), moves: ["e2e4", "c7c5", "g1f3"] };
  it("handles replies and allows another try at the same step", () => {
    const first = playRetry(startRetry(solution), "e2e4");
    expect(first).toMatchObject({ lastMove: "c7c5", ply: 2, solved: false });
    const miss = playRetry(first, "d2d4");
    expect(miss).toEqual({ ...first, wrong: true });
    const done = playRetry(miss, "g1f3");
    expect(done).toMatchObject({ wrong: false, solved: true, ply: 3 });
    expect(playRetry(done, "a7a6")).toBe(done);
    expect(startRetry(solution).fen).toBe(solution.fen);
  });
  it("accepts an alternative mate like the training server", () => {
    const state = startRetry({ fen: "7k/8/5KQ1/8/8/8/8/R7 w - - 0 1", moves: ["g6g7"] });
    expect(playRetry(state, "a1h1").solved).toBe(true);
  });
  it("links the complete solution with the viewed ply and return route", () => {
    const back = "/puzzles?mode=practice&run=1";
    const url = new URL(analysisLink(solution.fen, back, solution.moves, 2), "https://rokirovka.uz");
    expect(url.searchParams.get("back")).toBe(back);
    expect(url.searchParams.get("ply")).toBe("2");
    expect(url.searchParams.get("line")?.split(".")).toEqual(solution.moves);
  });
});
