import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { analysisMoveRows, evaluationHeight } from "./analysis-model";

describe("analysis notation", () => {
  it("pairs white and black moves and retains their replay indices", () => {
    expect(analysisMoveRows(new Chess().fen(), ["e4", "e5", "Nf3"])).toEqual([
      { number: 1, white: { san: "e4", index: 1 }, black: { san: "e5", index: 2 } },
      { number: 2, white: { san: "Nf3", index: 3 } },
    ]);
  });
  it("starts in the black column for an imported black-to-move FEN", () => {
    expect(analysisMoveRows("4k3/8/8/8/8/8/8/4K3 b - - 0 17", ["Kd7", "Kd2", "Ke6"])).toEqual([
      { number: 17, black: { san: "Kd7", index: 1 } },
      { number: 18, white: { san: "Kd2", index: 2 }, black: { san: "Ke6", index: 3 } },
    ]);
  });
  it("has no invented moves for an empty board history", () => {
    expect(analysisMoveRows(new Chess().fen(), [])).toEqual([]);
  });
});

describe("white-perspective evaluation scale", () => {
  it("keeps an unknown score distinct from equality", () => {
    expect(evaluationHeight()).toBeNull();
    expect(evaluationHeight({ cp: null, mate: null })).toBeNull();
    expect(evaluationHeight({ cp: 0, mate: null })).toBe(50);
  });
  it("shows symmetric material advantages without overflowing the bar", () => {
    const white = evaluationHeight({ cp: 300, mate: null })!;
    const black = evaluationHeight({ cp: -300, mate: null })!;
    expect(white).toBeGreaterThan(50);
    expect(white + black).toBeCloseTo(100);
    expect(evaluationHeight({ cp: 50000, mate: null })).toBeLessThan(100);
  });
  it("uses the actual mating side rather than interpreting mate as centipawns", () => {
    expect(evaluationHeight({ cp: null, mate: 3 })).toBe(100);
    expect(evaluationHeight({ cp: null, mate: -2 })).toBe(0);
  });
});
