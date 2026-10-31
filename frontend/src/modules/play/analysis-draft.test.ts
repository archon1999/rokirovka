import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { analysisDraftKey, decodeAnalysisDraft, encodeAnalysisDraft } from "./analysis-draft";
import { addContinuation, annotateNode, branchCount, createTree, mainPath, selectedPath, selectNode, treeFromMoves, treePgn } from "./variation-tree";

describe("local analysis drafts", () => {
  it("restores the cursor, future chosen line, notes and all sibling variations", () => {
    let tree = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5"], 1);
    tree = addContinuation(tree, ["c7c5", "g1f3", "d7d6"]);
    tree = annotateNode(tree, tree.cursor, "Najdorf hali boshlanmagan.", "$5");
    tree = selectNode(tree, mainPath(tree)[1]);
    const saved = decodeAnalysisDraft(encodeAnalysisDraft(tree, { White: "Oq", Black: "Qora" }, "pgn", 123));
    expect(saved).not.toBeNull();
    expect(saved!.tree.nodes[saved!.tree.cursor].san).toBe("e4");
    expect(selectedPath(saved!.tree).map((id) => saved!.tree.nodes[id].move)).toEqual(selectedPath(tree).map((id) => tree.nodes[id].move));
    expect(branchCount(saved!.tree)).toBe(1);
    expect(treePgn(saved!.tree)).toContain("$5 {Najdorf hali boshlanmagan.}");
    expect(saved!.savedAt).toBe(123);
  });
  it("restores custom black-to-move setups and promotion", () => {
    const tree = addContinuation(createTree("7k/8/8/8/8/8/4p3/K7 b - - 0 17"), ["e2e1n"]);
    const restored = decodeAnalysisDraft(encodeAnalysisDraft(tree, {}, "empty"))!;
    expect(restored.tree.nodes[restored.tree.cursor].fen).toBe(tree.nodes[tree.cursor].fen);
  });
  it.each(["not json", "null", '{"version":2}', " ".repeat(240001)])("ignores corrupted or oversized storage", (raw) => {
    expect(decodeAnalysisDraft(raw)).toBeNull();
  });
  it("rejects a forged cursor path rather than loading an unrelated position", () => {
    const data = JSON.parse(encodeAnalysisDraft(createTree(), {}, "empty"));
    expect(decodeAnalysisDraft(JSON.stringify({ ...data, path: ["e2e5"], cursor: 1 }))).toBeNull();
    expect(decodeAnalysisDraft(JSON.stringify({ ...data, cursor: -1 }))).toBeNull();
  });
  it("keeps each imported game, FEN and explicit replay link separate", () => {
    expect(new Set([analysisDraftKey("a", null, null), analysisDraftKey("b", null, null), analysisDraftKey(null, "a", null), analysisDraftKey(null, "a", null, "10"), analysisDraftKey(null, null, new Chess().fen())]).size).toBe(5);
  });
});
