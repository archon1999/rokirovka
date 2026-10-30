import { Chess } from "chess.js";
import type { AnalysisLine } from "../types";

export function parseEngineLine(text: string, fen: string): { rank: number; line: AnalysisLine } | null {
  const depth = text.match(/\bdepth (\d+)/), score = text.match(/\bscore (cp|mate) (-?\d+)/), pv = text.match(/\bpv (.+)$/);
  if (!depth || !score || !pv || /\b(lowerbound|upperbound)\b/.test(text)) return null;
  try {
    const board = new Chess(fen);
    const sign = board.turn() === "w" ? 1 : -1;
    const moves: string[] = [], san: string[] = [];
    for (const uci of pv[1].trim().split(/\s+/).slice(0, 16)) {
      const move = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      moves.push(move.lan); san.push(move.san);
    }
    if (!moves.length) return null;
    return { rank: Number(text.match(/\bmultipv (\d+)/)?.[1] || 1), line: {
      cp: score[1] === "cp" ? Number(score[2]) * sign : null,
      mate: score[1] === "mate" ? Number(score[2]) * sign : null,
      moves, san, depth: Number(depth[1]),
    } };
  } catch { return null; }
}
