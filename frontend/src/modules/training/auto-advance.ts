import type { Run } from "../../shared/types";

export function autoAdvanceDelay(
  run: Pick<Run, "mode" | "finished" | "puzzle_done" | "correct"> | null,
  reviewing = false,
): number | null {
  if (!run || run.finished || !run.puzzle_done || reviewing) return null;
  if (run.mode === "storm" || run.mode === "race")
    return run.correct === false ? 700 : 400;
  return null;
}
