export interface RoundResult {
  round: number;
  game_id: string | null;
  opponent_id: number | null;
  color: "white" | "black" | null;
  points: number | null;
  status: string;
  bye: boolean;
}
export interface Standing {
  user_id: number;
  name: string;
  rating: number;
  points: number;
  buchholz: number;
  wins: number;
  byes: number;
  rank: number;
  withdrawn: boolean;
  joined_round: number;
  round_results: (RoundResult | null)[];
}
export interface TournamentGame {
  id: string;
  round: number;
  white: string;
  black: string;
  white_id: number;
  black_id: number;
  result: string;
  status: string;
  termination: string;
  fen: string;
  white_ms: number;
  black_ms: number;
  last_move_at: string | null;
}
export interface Tournament {
  id: string;
  title: string;
  description: string;
  owner_id: number;
  owner_name: string;
  status: "registration" | "active" | "finished" | "cancelled";
  rounds: number;
  current_round: number;
  minutes: number;
  increment: number;
  max_players: number;
  participants: number;
  active_players: number;
  auto_rounds: boolean;
  round_interval: number;
  starts_at: string | null;
  next_round_at: string | null;
  finished_at: string | null;
  finish_reason: string;
  revision: number;
  server_now: string;
  created_at: string;
  standings: Standing[];
  joined: boolean;
  registered: boolean;
  can_join: boolean;
  my_game: string | null;
  my_bye: boolean;
  round_games: number;
  round_finished: number;
  can_advance: boolean;
  winner_ids: number[];
  games: TournamentGame[];
}
export interface TournamentSummary {
  id: string;
  title: string;
  description: string;
  status: Tournament["status"];
  rounds: number;
  current_round: number;
  participants: number;
  max_players: number;
  minutes: number;
  increment: number;
  starts_at: string | null;
  created_at: string;
  owner_name: string;
  mine: boolean;
}
export interface TournamentSettings {
  title: string;
  description: string;
  rounds: number;
  minutes: number;
  increment: number;
  max_players: number;
  auto_rounds: boolean;
  round_interval: number;
  starts_at?: string | null;
  participate: boolean;
}
export const statusLabel = (status: Tournament["status"]) =>
  ({
    registration: "Ro‘yxat ochiq",
    active: "Davom etmoqda",
    finished: "Yakunlangan",
    cancelled: "Bekor qilingan",
  })[status];
export const pointsText = (points: number) =>
  Number.isInteger(points)
    ? String(points)
    : `${points >= 1 ? Math.floor(points) : ""}½`;
