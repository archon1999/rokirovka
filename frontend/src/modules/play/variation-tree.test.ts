import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { addContinuation, annotateNode, branchCount, createTree, mainPath, nodePath, promoteVariation, removeContinuation, selectedPath, selectNode, treeFromMoves, treeFromPgn, treePgn } from "./variation-tree";

describe("analysis variation tree", () => {
  it("promotes a nested path and keeps the previous main line in the PGN", () => {
    const initial = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5", "g1f3"], 1);
    const tree = addContinuation(initial, ["c7c5", "g1f3"]);
    const before = treePgn(tree), promoted = promoteVariation(tree, tree.cursor);
    expect(mainPath(promoted).slice(1).map((id) => promoted.nodes[id].move)).toEqual(["e2e4", "c7c5", "g1f3"]);
    expect(branchCount(promoted)).toBe(1);
    expect(treePgn(promoted)).toContain("(1... e5 2. Nf3)");
    expect(treePgn(tree)).toBe(before);
    expect(() => new Chess().loadPgn(treePgn(promoted))).not.toThrow();
  });
  it("removes only the selected subtree and safely returns its cursor to the parent", () => {
    const base = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5"], 1);
    const tree = addContinuation(base, ["c7c5", "g1f3", "d7d6"]);
    const removed = removeContinuation(tree, nodePath(tree)[2]);
    expect(mainPath(removed)).toEqual(mainPath(base));
    expect(removed.cursor).toBe(mainPath(base)[1]);
    expect(Object.values(removed.choices).every((id) => !!removed.nodes[id])).toBe(true);
    expect(Object.keys(tree.nodes)).toHaveLength(6);
    expect(removeContinuation(tree, "root")).toBe(tree);
  });
  it("edits notes without stripping imported positional NAGs or mutating history", () => {
    const tree = treeFromPgn("1.e4 $14 *", new Chess().fen(), ["e2e4"]);
    const id = mainPath(tree)[1];
    const annotated = annotateNode(tree, id, " {Markaz uchun} ", "$1");
    expect(annotated.nodes[id].nags).toEqual(["$14", "$1"]);
    expect(treePgn(annotated)).toContain("$14 $1 {Markaz uchun}");
    expect(tree.nodes[id].comments).toEqual([]);
  });
  it("retains siblings and nested branches while switching between them", () => {
    let tree = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5", "g1f3", "b8c6"], 1);
    const original = mainPath(tree);
    tree = addContinuation(tree, ["c7c5", "g1f3", "d7d6"]);
    const sicilian = tree.cursor;
    tree = addContinuation(selectNode(tree, original[1]), ["e7e6", "d2d4"]);
    const french = tree.cursor;
    tree = addContinuation(selectNode(tree, nodePath(tree, sicilian)[2]), ["b1c3"]);
    const closed = tree.cursor;
    expect(branchCount(tree)).toBe(3);
    expect(mainPath(tree)).toEqual(original);
    expect(selectedPath(selectNode(tree, french)).map((id) => tree.nodes[id].san)).toEqual(["", "e4", "e6", "d4"]);
    expect(tree.nodes[sicilian].san).toBe("d6");
    expect(tree.nodes[closed].san).toBe("Nc3");
    expect(Object.keys(selectNode(tree, original[4]).nodes)).toEqual(Object.keys(tree.nodes));
  });
  it("reuses a recorded move and does not duplicate its descendants", () => {
    const tree = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5"], 0);
    const next = addContinuation(tree, ["e2e4"]);
    expect(next.nextId).toBe(tree.nextId);
    expect(selectedPath(next)).toEqual(mainPath(tree));
    expect(next.nodes[next.cursor].san).toBe("e4");
  });
  it("keeps a complete engine line but initially shows just its first move", () => {
    const tree = addContinuation(createTree(), ["e2e4", "c7c5", "g1f3"], true);
    expect(tree.nodes[tree.cursor].ply).toBe(1);
    expect(selectedPath(tree)).toHaveLength(4);
  });
  it("is immutable when an illegal continuation fails midway", () => {
    const tree = createTree();
    const before = JSON.stringify(tree);
    expect(() => addContinuation(tree, ["e2e4", "e7e4"])).toThrow();
    expect(JSON.stringify(tree)).toBe(before);
  });
  it("roundtrips PGN siblings, nested RAVs, comments, NAGs and escaped headers", () => {
    const pgn = '[Event "Test"]\n\n{Start} 1.e4! {Centre} (1.d4 d5 (1...Nf6) 2.c4) e5 (1...c5 2.Nf3) 2.Nf3 Nc6 *';
    const moves = ["e2e4", "e7e5", "g1f3", "b8c6"];
    const tree = treeFromPgn(pgn, new Chess().fen(), moves);
    expect(branchCount(tree)).toBe(3);
    const exported = treePgn(tree, { Event: 'A "quoted" event', Result: "*" });
    expect(exported).toContain('[Event "A \\"quoted\\" event"]');
    expect(exported).toContain("$1 {Centre}");
    const again = treeFromPgn(exported, new Chess().fen(), moves);
    expect(branchCount(again)).toBe(3);
    expect(Object.values(again.nodes).map((node) => [node.move, node.comments, node.nags])).toEqual(Object.values(tree.nodes).map((node) => [node.move, node.comments, node.nags]));
    expect(() => new Chess().loadPgn(treePgn(tree, { Event: "Regular event", Result: "*" }))).not.toThrow();
  });
  it("handles a black-to-move FEN and promotion without losing setup headers", () => {
    const start = "7k/8/8/8/8/8/4p3/K7 b - - 0 17";
    const tree = treeFromPgn('17...e1=Q+ (17...e1=N) 18.Kb2 *', start, ["e2e1q", "a1b2"]);
    const text = treePgn(tree);
    expect(text).toContain('[SetUp "1"]');
    expect(text).toContain('17... e1=Q+ (17... e1=N)');
    expect(branchCount(treeFromPgn(text, start, ["e2e1q", "a1b2"]))).toBe(1);
  });
  it.each(['1.e4 (1.d4', '1.e4 ) e5', '1.e4 (1...c5) *', '1.e4 {unfinished'])('rejects malformed PGN without silently dropping a branch: %s', (text) => {
    expect(() => treeFromPgn(text, new Chess().fen(), ["e2e4"])).toThrow();
  });
  it("rejects a mainline disagreement and exports all branches regardless of cursor", () => {
    expect(() => treeFromPgn('1.d4 *', new Chess().fen(), ["e2e4"])).toThrow();
    let tree = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5"], 0);
    tree = addContinuation(tree, ["d2d4", "d7d5"]);
    expect(treePgn(tree)).toContain('1. e4 (1. d4 d5) e5');
  });
});
