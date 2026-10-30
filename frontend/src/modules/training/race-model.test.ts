import { describe, expect, it } from "vitest";
import { rankRacers } from "./race-model";

const players = [
  { id: 1, name: "A", score: 3, mistakes: 2 },
  { id: 2, name: "B", score: 3, mistakes: 1 },
  { id: 3, name: "C", score: 4, mistakes: 3 },
];
describe("race standings", () => {
  it("ranks by score, then mistakes, retaining server order on an exact tie", () => {
    expect(rankRacers([...players, { id: 4, name: "D", score: 3, mistakes: 1 }]).map((p) => p.id)).toEqual([3, 2, 4, 1]);
  });
  it("shows an acknowledged local score before the next room poll without mutating the room", () => {
    const ranked = rankRacers(players, 1, { score: 5, mistakes: 2 });
    expect(ranked[0].id).toBe(1);
    expect(ranked[0].score).toBe(5);
    expect(players[0].score).toBe(3);
  });
  it("does not regress an acknowledged score when a stale room or run response arrives", () => {
    expect(rankRacers(players, 3, { score: 2, mistakes: 1 })[0]).toMatchObject({ id: 3, score: 4, mistakes: 3 });
  });
});
