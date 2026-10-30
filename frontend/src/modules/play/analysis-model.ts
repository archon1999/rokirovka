import type { AnalysisLine } from "./types";

export interface MoveCell { san: string; index: number }
export interface MoveRow { number: number; white?: MoveCell; black?: MoveCell }

export function analysisMoveRows(start: string, san: string[]): MoveRow[] {
  const fields = start.split(" ");
  const offset = (Number(fields[5]) - 1) * 2 + (fields[1] === "b" ? 1 : 0);
  const rows: MoveRow[] = [];
  san.forEach((move, index) => {
    const ply = offset + index;
    const number = Math.floor(ply / 2) + 1;
    if (rows.at(-1)?.number !== number) rows.push({ number });
    rows.at(-1)![ply % 2 ? "black" : "white"] = { san: move, index: index + 1 };
  });
  return rows;
}

// A display scale for the evaluation bar, not a probability of winning.
export function evaluationHeight(line?: Pick<AnalysisLine, "cp" | "mate">) {
  if (!line || (line.cp === null && line.mate === null)) return null;
  if (line.mate !== null) return line.mate > 0 ? 100 : line.mate < 0 ? 0 : 50;
  return 50 + 46 * Math.tanh(line.cp! / 500);
}
