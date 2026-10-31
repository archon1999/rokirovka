import { Chess } from "chess.js";
import type { AnalysisLine } from "../types";

/** Keep MultiPV ranks from one completed depth together, including at bestmove. */
export class MultiPvBuffer {
  private depth = -1;
  private pending = new Map<number, AnalysisLine>();
  private complete: AnalysisLine[] = [];
  private count: number;
  constructor(requested: number, legalMoves: number) { this.count = Math.max(1, Math.min(requested, legalMoves)); }
  accept(rank: number, line: AnalysisLine) {
    if (rank < 1 || rank > this.count || line.depth < this.depth) return;
    if (line.depth > this.depth) { this.depth = line.depth; this.pending.clear(); }
    this.pending.set(rank, line);
    const ordered = [...this.pending.entries()].sort((a, b) => a[0] - b[0]).map(([, item]) => item);
    if (ordered.length === this.count && new Set(ordered.map((item) => item.moves[0])).size === this.count) this.complete = ordered;
  }
  lines(): AnalysisLine[] {
    if (this.complete.length) return this.complete;
    const seen = new Set<string>();
    return [...this.pending.entries()].sort((a, b) => a[0] - b[0]).map(([, item]) => item).filter((item) => {
      if (seen.has(item.moves[0])) return false;
      seen.add(item.moves[0]); return true;
    });
  }
}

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
