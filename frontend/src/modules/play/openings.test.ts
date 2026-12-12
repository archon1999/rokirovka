import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import book from "virtual:rokirovka-openings";
import { positionKey } from "./openings";
import { addContinuation, branchCount, mainPath, selectNode, treeFromMoves } from "./variation-tree";

function after(...moves: string[]) {
  const board = new Chess();
  moves.forEach((move) => board.move(move));
  return book.positions[positionKey(board.fen())];
}

describe("opening explorer", () => {
  it("adds a searched opening from the root without removing the game or duplicating branches", () => {
    const game = treeFromMoves(new Chess().fen(), ["e2e4", "e7e5"], 2);
    const line = book.lines.find(({ name }) => name === "Alapin varianti")!;
    const explored = addContinuation(selectNode(game, "root"), line.moves);
    expect(mainPath(explored)).toEqual(mainPath(game));
    expect(explored.nodes[explored.cursor].san).toBe("c3");
    expect(branchCount(explored)).toBe(1);
    expect(branchCount(addContinuation(selectNode(explored, "root"), line.moves))).toBe(1);
  });
  it("counts actual games exactly once at each position", () => {
    expect(book.games.length).toBeGreaterThan(0);
    expect(Object.values(after().moves).flatMap((move) => move.games)).toHaveLength(book.games.length);
    for (const position of Object.values(book.positions)) {
      const games = Object.values(position.moves).flatMap((move) => move.games);
      expect(new Set(games.map(({ index }) => index)).size).toEqual(games.length);
      expect(games.every(({ ply }) => ply < 24)).toBe(true);
    }
  });
  it("maps actual examples to the precise board position after 2.c3", () => {
    const position = after("e4", "c5", "c3");
    expect(position.name).toBe("Alapin varianti");
    const examples = Object.values(position.moves).flatMap((move) => move.games);
    expect(examples.some(({ index, ply }) => ply === 3 && book.games[index].slug === "sindarov-gukesh-2026-world-championship-13")).toBe(true);
  });
  it("allows transpositions but distinguishes castling rights and side to move", () => {
    const a = after("d4", "d5", "Nf3", "Nf6", "Bf4");
    expect(a.name).toBe("London tizimi");
    expect(a).toBe(after("Nf3", "Nf6", "d4", "d5", "Bf4"));
    const fen = new Chess().fen();
    expect(positionKey(fen)).not.toBe(positionKey(fen.replace("KQkq", "-")));
    expect(positionKey(fen)).not.toBe(positionKey(fen.replace(" w ", " b ")));
  });
  it("keeps theoretical moves available with no invented results", () => {
    const moves = Object.values(book.positions).flatMap((item) => Object.values(item.moves));
    expect(moves.some((move) => !!move.name && move.games.length === 0)).toBe(true);
    expect(book.games.every((game) => ["1-0", "0-1", "1/2-1/2"].includes(game.result))).toBe(true);
  });
});
