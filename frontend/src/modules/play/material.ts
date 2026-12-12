const weights = { p: 1, n: 3, b: 3, r: 5, q: 9 };
export const pieceNames = { p: "piyoda", n: "ot", b: "fil", r: "rux", q: "farzin" };
type Piece = keyof typeof weights;
type Material = { pieces: { type: Piece; count: number }[]; advantage: number };

/** Net pieces in this position, including promotions and en passant captures. */
export function materialBalance(fen: string): Record<"white" | "black", Material> {
  const counts = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const symbol of fen.split(" ", 1)[0]) {
    const type = symbol.toLowerCase() as Piece;
    if (type in counts) counts[type] += symbol === type ? -1 : 1;
  }
  const white: Material = { pieces: [], advantage: 0 };
  const black: Material = { pieces: [], advantage: 0 };
  let score = 0;
  for (const type of Object.keys(counts) as Piece[]) {
    const delta = counts[type];
    if (!delta) continue;
    (delta > 0 ? white : black).pieces.push({ type, count: Math.abs(delta) });
    score += delta * weights[type];
  }
  white.advantage = Math.max(0, score);
  black.advantage = Math.max(0, -score);
  return { white, black };
}
