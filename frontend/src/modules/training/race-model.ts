import type { Run } from "../../shared/types";

export interface Racer { id: number; name: string; score: number; mistakes: number }

export function rankRacers(players: Racer[], ownId?: number, run?: Pick<Run, "score" | "mistakes">) {
  return players.map((player, order) => ({ ...player, order,
    score: player.id === ownId && run ? Math.max(player.score, run.score) : player.score,
    mistakes: player.id === ownId && run ? Math.max(player.mistakes, run.mistakes) : player.mistakes,
  })).sort((a, b) => b.score - a.score || a.mistakes - b.mistakes || a.order - b.order);
}
