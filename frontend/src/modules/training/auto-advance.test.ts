import { describe, expect, it } from "vitest";
import { autoAdvanceDelay } from "./auto-advance";

const solved = { mode: "storm", puzzle_done: true, finished: false, correct: true };

describe("puzzle continuation rules", () => {
  it.each(["storm", "race"])("%s continues after either outcome", (mode) => {
    expect(autoAdvanceDelay({ ...solved, mode })).toBe(400);
    expect(autoAdvanceDelay({ ...solved, mode, correct: false })).toBe(700);
  });
  it.each(["practice", "review", "daily", "streak", "other"])("%s waits for the next button after success or failure", (mode) => {
    expect(autoAdvanceDelay({ ...solved, mode })).toBeNull();
    expect(autoAdvanceDelay({ ...solved, mode, correct: false })).toBeNull();
  });
  it("keeps unfinished, completed and reviewed runs in place", () => {
    expect(autoAdvanceDelay({ ...solved, puzzle_done: false })).toBeNull();
    expect(autoAdvanceDelay({ ...solved, finished: true })).toBeNull();
    expect(autoAdvanceDelay(solved, true)).toBeNull();
    expect(autoAdvanceDelay(null)).toBeNull();
  });
});
