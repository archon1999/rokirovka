const names: Record<string, string> = {
  practice: "O‘z darajangizda",
  storm: "Puzzle Storm",
  streak: "Puzzle Streak",
  daily: "Kunlik masala",
  review: "Xatolardan o‘rganing",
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
export const analysisLink = (fen: string) =>
  "/analysis?" + new URLSearchParams({ fen }).toString();
