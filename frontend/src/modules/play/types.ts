export interface GamePlayer {
  id: number | null;
  name: string;
  rating: number | null;
  kind: string;
}
export interface Game {
  id: string;
  mode: string;
  status: string;
  fen: string;
  start_fen: string;
  moves: string[];
  premove?: string | null;
  san: string[];
  result: string;
  termination: string;
  white: GamePlayer;
  black: GamePlayer;
  viewer_color: "white" | "black" | null;
  turn: "white" | "black";
  white_ms: number;
  black_ms: number;
  last_move_at: string | null;
  increment_ms: number;
  server_now: string;
  revision: number;
  draw_offer_by: number | null;
  rated: boolean;
  created_at: string;
  tournament: string | null;
  tournament_info?: {
    id: string;
    title: string;
    round: number;
    rounds: number;
    status: string;
  } | null;
  ready_at?: string | null;
  first_move_deadline?: string | null;
  check: boolean;
  can_claim_draw: boolean;
}
export interface AnalysisLine {
  cp: number | null;
  mate: number | null;
  moves: string[];
  san: string[];
  depth: number;
}
