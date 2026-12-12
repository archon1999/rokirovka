export interface OpeningGame {
  slug: string;
  white: string;
  black: string;
  year: number;
  result: string;
}

export interface OpeningMove {
  san: string;
  name?: string;
  games: { index: number; ply: number }[];
}

export interface OpeningPosition {
  name?: string;
  moves: Record<string, OpeningMove>;
}

export interface OpeningBook {
  games: OpeningGame[];
  positions: Record<string, OpeningPosition>;
  lines: { name: string; san: string; moves: string[] }[];
}

// Transpositions share continuations. The side to move, castling and en passant matter.
export function positionKey(fen: string) {
  return fen.split(" ", 4).join(" ");
}
