import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";

const content = (name: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../../../../content/${name}.json`, import.meta.url),
      "utf-8",
    ),
  );
const studies = content("studies");
const games = content("master-games");

describe("Guided lesson content in the browser", () => {
  it("replays every accepted answer with the same chess rules used by the board", () => {
    expect(studies).toHaveLength(14);
    expect(
      studies.flatMap(
        (lesson: { checkpoints: unknown[] }) => lesson.checkpoints,
      ),
    ).toHaveLength(39);
    for (const lesson of studies) {
      for (const point of lesson.checkpoints) {
        for (const uci of point.accepted) {
          const board = new Chess(point.fen);
          const result = board.move({
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            promotion: uci[4],
          });
          expect(result, `${lesson.slug}: ${uci}`).toBeTruthy();
        }
      }
    }
  });
  it("keeps master checkpoints at their original PGN positions", () => {
    for (const lesson of studies.filter(
      (item: { kind: string }) => item.kind === "master",
    )) {
      const game = games.find(
        (item: { slug: string }) => item.slug === lesson.game_slug,
      );
      expect(game, lesson.slug).toBeTruthy();
      for (const point of lesson.checkpoints) {
        const board = new Chess();
        board.loadPgn(game.pgn);
        const original = board.history({ verbose: true })[point.ply];
        expect(point.accepted[0], lesson.slug).toBe(
          original.from + original.to + (original.promotion || ""),
        );
        while (board.history().length > point.ply) board.undo();
        expect(board.fen().split(" ").slice(0, 4).join(" "), lesson.slug).toBe(
          point.fen.split(" ").slice(0, 4).join(" "),
        );
      }
    }
  });
  it("both composed mating checkpoints really end in checkmate", () => {
    const mates = studies.find(
      (lesson: { slug: string }) => lesson.slug === "endgame-basic-mates",
    );
    for (const point of mates.checkpoints) {
      for (const uci of point.accepted) {
        const board = new Chess(point.fen);
        board.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        });
        expect(board.isCheckmate()).toBe(true);
      }
    }
  });
  it("publishes collections with distinct, existing game references", () => {
    const collections = content("game-collections");
    expect(collections).toHaveLength(4);
    for (const collection of collections) {
      expect(new Set(collection.games).size).toBe(collection.games.length);
      for (const slug of collection.games)
        expect(
          games.some((game: { slug: string }) => game.slug === slug),
          slug,
        ).toBe(true);
    }
  });
});
