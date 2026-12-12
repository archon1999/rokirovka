const names: Record<string, string> = {
  practice: "O‘z darajangizda",
  storm: "Puzzle Storm",
  streak: "Puzzle Streak",
  daily: "Kunlik masala",
  review: "Xatolarni takrorlash",
  race: "Masalalar poygasi",
};
export const trainingName = (mode: string) => names[mode] || "Masala yechish";
export const dailyPuzzleLink = "/puzzles?mode=daily";

export function trainingLaunch(params: URLSearchParams) {
  if (params.has("run")) return null;
  const mode = params.get("mode");
  if (mode === "daily") return { mode, resume_daily: true } as const;
  const theme = params.get("theme");
  if (mode === "practice" && theme && params.get("count") === "5" && params.get("start") === "1") {
    return { mode, theme, count: 5 } as const;
  }
  return null;
}
export function analysisLink(fen: string, back?: string, moves?: string[], ply = 0) {
  const params = new URLSearchParams({ fen });
  if (back) params.set("back", back);
  if (moves?.length) {
    params.set("line", moves.join("."));
    params.set("ply", String(ply));
  }
  return "/analysis?" + params.toString();
}
