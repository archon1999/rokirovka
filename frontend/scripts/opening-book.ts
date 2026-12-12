import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Chess, type Move } from "chess.js";
import type { Plugin } from "vite";
import { positionKey, type OpeningBook, type OpeningGame, type OpeningMove, type OpeningPosition } from "../src/modules/play/openings";

// Teaching lines supplement the archive. Only recorded games count towards results.
const repertoire = [
  ["e4", "Shoh piyodasi debyuti"],
  ["e4 e5", "Ochiq o‘yin"],
  ["e4 e5 Nf3 Nc6 Bb5", "Ispan partiyasi"],
  ["e4 e5 Nf3 Nc6 Bb5 Nf6", "Berlin himoyasi"],
  ["e4 e5 Nf3 Nc6 Bb5 a6", "Morfi himoyasi"],
  ["e4 e5 Nf3 Nc6 Bc4", "Italyan partiyasi"],
  ["e4 e5 Nf3 Nc6 Bc4 Bc5", "Giuoco Piano"],
  ["e4 e5 Nf3 Nc6 Bc4 Bc5 b4", "Evans gambiti"],
  ["e4 e5 Nf3 Nc6 Bc4 Nf6", "Ikki ot himoyasi"],
  ["e4 e5 Nf3 Nc6 d4", "Shotland partiyasi"],
  ["e4 e5 Nf3 Nc6 Nc3 Nf6", "To‘rt ot debyuti"],
  ["e4 e5 Nf3 Nf6", "Petrov himoyasi"],
  ["e4 e5 Nf3 d6", "Filidor himoyasi"],
  ["e4 e5 Nc3", "Vena partiyasi"],
  ["e4 e5 f4", "Shoh gambiti"],
  ["e4 c5", "Sitsiliya himoyasi"],
  ["e4 c5 c3", "Alapin varianti"],
  ["e4 c5 Nf3 Nc6 Bb5", "Rossolimo varianti"],
  ["e4 c5 Nf3 d6 Bb5+", "Moskva varianti"],
  ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", "Naydorf varianti"],
  ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6", "Ajdarho varianti"],
  ["e4 e6", "Fransuz himoyasi"],
  ["e4 e6 d4 d5 e5", "Fransuz himoyasi · oldinga surish"],
  ["e4 e6 d4 d5 Nc3 Bb4", "Vinaver varianti"],
  ["e4 c6", "Karo–Kann himoyasi"],
  ["e4 c6 d4 d5 e5", "Karo–Kann · oldinga surish"],
  ["e4 d5", "Skandinaviya himoyasi"],
  ["e4 Nf6", "Alyoxin himoyasi"],
  ["e4 d6 d4 Nf6 Nc3 g6", "Pirs himoyasi"],
  ["d4", "Farzin piyodasi debyuti"],
  ["d4 d5 c4", "Farzin gambiti"],
  ["d4 d5 c4 dxc4", "Qabul qilingan farzin gambiti"],
  ["d4 d5 c4 e6", "Rad etilgan farzin gambiti"],
  ["d4 d5 c4 c6", "Slavyan himoyasi"],
  ["d4 d5 c4 e6 Nc3 Nf6 Nf3 c6", "Yarim slavyan himoyasi"],
  ["d4 d5 Bf4", "London tizimi"],
  ["d4 d5 Nf3 Nf6 Bf4", "London tizimi"],
  ["d4 Nf6 c4 e6 Nc3 Bb4", "Nimso-hind himoyasi"],
  ["d4 Nf6 c4 e6 Nf3 b6", "Farzin-hind himoyasi"],
  ["d4 Nf6 c4 e6 g3", "Katalon debyuti"],
  ["d4 Nf6 c4 g6 Nc3 d5", "Gryunfeld himoyasi"],
  ["d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", "Eski hind himoyasi"],
  ["d4 f5", "Golland himoyasi"],
  ["c4", "Ingliz debyuti"],
  ["Nf3 d5 c4", "Reti debyuti"],
  ["f4", "Byord debyuti"],
];

export function buildOpeningBook(archive: (OpeningGame & { pgn: string })[]): OpeningBook {
  const positions: Record<string, OpeningPosition> = {};
  function position(fen: string): OpeningPosition {
    return positions[positionKey(fen)] ??= { moves: {} };
  }
  function continuation(move: Move): OpeningMove {
    const { moves } = position(move.before);
    return moves[move.lan] ??= { san: move.san, games: [] };
  }
  const lines = repertoire.map(([san, name]) => {
    const board = new Chess();
    const moves = san.split(" ").map((move) => board.move(move));
    const options = moves.map(continuation);
    options[options.length - 1].name = name;
    position(board.fen()).name = name;
    return { san, name, moves: moves.map((move) => move.lan) };
  });
  const games = archive.map(({ slug, white, black, result, year, pgn }, index) => {
    const board = new Chess();
    board.loadPgn(pgn);
    const seen = new Set<string>();
    // Count each game just once at a repeated position, at its first occurrence.
    board.history({ verbose: true }).slice(0, 24).forEach((move, ply) => {
      const key = positionKey(move.before);
      if (seen.has(key)) return;
      seen.add(key);
      continuation(move).games.push({ index, ply });
    });
    return { slug, white, black, result, year };
  });
  return { positions, games, lines };
}

// Vite emits a separate, hashed index. Browsers never have to parse the PGNs.
export function openingBookPlugin(): Plugin {
  const moduleId = "virtual:rokirovka-openings";
  const archive = fileURLToPath(new URL("../../content/master-games.json", import.meta.url));
  return {
    name: "rokirovka-openings",
    resolveId(id) {
      if (id === moduleId) return "\0" + id;
    },
    async load(id) {
      if (id !== "\0" + moduleId) return;
      this.addWatchFile(archive);
      const book = buildOpeningBook(JSON.parse(await readFile(archive, "utf8")));
      return "export default " + JSON.stringify(book);
    },
  };
}
