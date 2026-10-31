import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { engineCacheKey, normalizeEngineSettings } from "./settings";
import { MultiPvBuffer, parseEngineLine } from "./uci";

describe("Stockfish settings and UCI results", () => {
  it("keeps the last complete MultiPV depth when ranks change during an unfinished iteration", () => {
    const buffer = new MultiPvBuffer(3, 20);
    const feed = (depth: number, rank: number, move: string) => buffer.accept(rank, parseEngineLine(`info depth ${depth} multipv ${rank} score cp 20 pv ${move}`, new Chess().fen())!.line);
    feed(10, 1, "e2e4"); feed(10, 2, "d2d4"); feed(10, 3, "g1f3");
    feed(11, 1, "d2d4");
    expect(buffer.lines().map((line) => line.moves[0])).toEqual(["e2e4", "d2d4", "g1f3"]);
    feed(11, 2, "e2e4"); feed(11, 3, "c2c4"); feed(10, 2, "g1f3");
    expect(buffer.lines().map((line) => line.moves[0])).toEqual(["d2d4", "e2e4", "c2c4"]);
    expect(buffer.lines().every((line) => line.depth === 11)).toBe(true);
  });
  it("finishes a position with fewer legal moves than requested continuations", () => {
    const buffer = new MultiPvBuffer(5, 1);
    buffer.accept(1, parseEngineLine("info depth 12 score cp 20 pv e2e4", new Chess().fen())!.line);
    expect(buffer.lines()).toHaveLength(1);
    expect(buffer.lines()[0].depth).toBe(12);
  });
  it("limits CPU, memory, time, continuation and arrow settings together", () => {
    expect(normalizeEngineSettings({ timeMs: 90000, threads: 90, hashMb: 9999, multipv: 2, arrows: 8 }, 4)).toEqual({ timeMs: 8000, threads: 4, hashMb: 128, multipv: 2, arrows: 2 });
    expect(normalizeEngineSettings({ multipv: 1, timeMs: NaN, hashMb: 20 }, 1)).toMatchObject({ multipv: 1, arrows: 1, timeMs: 2000, threads: 1, hashMb: 16 });
  });
  it("does not invalidate analysis on arrow changes but separates search configurations", () => {
    const settings = normalizeEngineSettings();
    expect(engineCacheKey("position", { ...settings, arrows: 0 })).toBe(engineCacheKey("position", settings));
    expect(engineCacheKey("position", { ...settings, multipv: 5 })).not.toBe(engineCacheKey("position", settings));
    expect(engineCacheKey("position", { ...settings, timeMs: 8000 })).not.toBe(engineCacheKey("position", settings));
  });
  it("converts side-to-move scores to White's perspective and validates PV moves", () => {
    const board = new Chess(); board.move("e4");
    const parsed = parseEngineLine("info depth 18 multipv 2 score cp 32 nodes 100 pv e7e5 g1f3", board.fen());
    expect(parsed).toEqual({ rank: 2, line: { cp: -32, mate: null, depth: 18, moves: ["e7e5", "g1f3"], san: ["e5", "Nf3"] } });
    expect(parseEngineLine("info depth 9 score mate -2 pv e7e5", board.fen())?.line.mate).toBe(2);
  });
  it("retains promotion SAN and ignores incomplete, bounded or illegal variations", () => {
    const start = "7k/8/8/8/8/8/4p3/K7 b - - 0 17";
    expect(parseEngineLine("info depth 12 score cp 105 pv e2e1n", start)?.line.san).toEqual(["e1=N"]);
    expect(parseEngineLine("info depth 12 score cp 25 lowerbound pv e2e4", new Chess().fen())).toBeNull();
    expect(parseEngineLine("info depth 12 score cp 25 pv e2e5", new Chess().fen())).toBeNull();
    expect(parseEngineLine("info depth 12 nodes 500", start)).toBeNull();
  });
});
