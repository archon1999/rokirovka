import { Chess } from "chess.js";
import { selectedPath, selectNode, treeFromPgn, treePgn, type VariationTree } from "./variation-tree";

export type DraftKind = "master" | "pgn" | "empty";
export interface AnalysisDraft { tree: VariationTree; headers: Record<string, string>; kind: DraftKind; savedAt: number }
export const analysisDraftKey = (game: string | null, master: string | null, fen: string | null, ply: string | null = null, line: string | null = null) =>
  `rokirovka.analysis-draft.v1:${JSON.stringify([game || "", master || "", fen || "", ply || "", ...(line ? [line] : [])])}`;

export function encodeAnalysisDraft(tree: VariationTree, headers: Record<string, string>, kind: DraftKind, now = Date.now()): string {
  const stack = [{ id: "root", depth: 0 }];
  while (stack.length) {
    const { id, depth } = stack.pop()!;
    if (depth > 32) throw new Error("Tahlil juda chuqur. PGN sifatida saqlang.");
    tree.nodes[id].children.forEach((child, index) => stack.push({ id: child, depth: depth + (index > 0 ? 1 : 0) }));
  }
  const pgn = treePgn(tree, headers);
  if (pgn.length > 100000) throw new Error("PGN sifatida saqlang: tahlil hajmi katta.");
  const path = selectedPath(tree).slice(1).map((id) => tree.nodes[id].move);
  return JSON.stringify({ version: 1, pgn, path, cursor: tree.nodes[tree.cursor].ply, kind, savedAt: now });
}

/** Restore legal PGN, never trust stored node IDs or arbitrary tree objects. */
export function decodeAnalysisDraft(raw: string | null): AnalysisDraft | null {
  if (!raw || raw.length > 240000) return null;
  try {
    const value = JSON.parse(raw);
    if (value.version !== 1 || typeof value.pgn !== "string" || value.pgn.length > 100000 ||
      !["master", "pgn", "empty"].includes(value.kind) || !Array.isArray(value.path) || value.path.length > 600 ||
      !value.path.every((move: unknown) => typeof move === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) ||
      !Number.isInteger(value.cursor) || value.cursor < 0 || value.cursor > value.path.length) return null;
    const board = new Chess();
    board.loadPgn(value.pgn);
    const headers = board.getHeaders();
    let tree = treeFromPgn(value.pgn, headers.FEN || new Chess().fen(), board.history({ verbose: true }).map((move) => move.lan));
    const path = ["root"];
    for (const move of value.path) {
      const next = tree.nodes[path[path.length - 1]].children.find((id) => tree.nodes[id].move === move);
      if (!next) return null;
      path.push(next);
    }
    tree = selectNode(selectNode(tree, path[path.length - 1]), path[value.cursor]);
    return { tree, headers, kind: value.kind, savedAt: Number.isFinite(value.savedAt) ? value.savedAt : 0 };
  } catch { return null; }
}
