import { Chess } from "chess.js";

export function replayIndex(value: string | null, total: number) {
  const index = Number(value);
  return Number.isInteger(index) && index >= 0 ? Math.min(index, total) : 0;
}

export function replayFen(start: string, moves: string[], count: number) {
  const board = new Chess(start);
  for (const move of moves.slice(0, count))
    board.move({
      from: move.slice(0, 2),
      to: move.slice(2, 4),
      promotion: move[4],
    });
  return board.fen();
}

export function normalizeFen(value: string) {
  return new Chess(value.trim()).fen();
}

export function analysisVariation(
  start: string,
  moves: string[],
  index: number,
  continuation: string[],
) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index > moves.length ||
    !continuation.length
  )
    throw new Error("Variantning boshlanishi noto‘g‘ri.");
  const next = [...moves.slice(0, index), ...continuation];
  if (next.length > 600)
    throw new Error("Variant 600 yarim yurishdan oshmasin.");
  const board = new Chess(start);
  const san = next.map(
    (uci) =>
      board.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4],
      }).san,
  );
  return { moves: next, san };
}

export function movePrefix(start: string, index: number) {
  const fields = start.split(" ");
  const ply = (Number(fields[5]) - 1) * 2 + (fields[1] === "b" ? 1 : 0) + index;
  const number = Math.floor(ply / 2) + 1;
  return ply % 2 === 0 ? `${number}. ` : index === 0 ? `${number}... ` : "";
}

export function analysisPgn(
  start: string,
  moves: string[],
  headers: Record<string, string> = {},
) {
  const board = new Chess(start);
  for (const move of moves)
    board.move({
      from: move.slice(0, 2),
      to: move.slice(2, 4),
      promotion: move[4],
    });
  for (const [key, value] of Object.entries({
    Event: "Rokirovka tahlili",
    White: "Oq",
    Black: "Qora",
    ...headers,
  })) {
    if (key !== "FEN" && key !== "SetUp") board.setHeader(key, value);
  }
  board.setHeader(
    "Result",
    board.isCheckmate()
      ? board.turn() === "w"
        ? "0-1"
        : "1-0"
      : board.isDraw()
        ? "1/2-1/2"
        : headers.Result || "*",
  );
  return board.pgn({ maxWidth: 80 });
}

export function clockText(ms: number, precise = false) {
  if (precise && ms < 10000) {
    const tenths = Math.max(0, Math.ceil(ms / 100));
    return `0:${String(Math.floor(tenths / 10)).padStart(2, "0")}.${tenths % 10}`;
  }
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
export function scoreText(cp: number | null, mate: number | null) {
  return mate !== null
    ? `M${mate}`
    : cp !== null
      ? `${cp >= 0 ? "+" : ""}${(cp / 100).toFixed(2)}`
      : "—";
}
