const names: Record<string, string> = {
  practice: "O‘z darajangizda",
  storm: "Puzzle Storm",
  streak: "Puzzle Streak",
  daily: "Kunlik masala",
  review: "Xatolardan o‘rganing",
  race: "Masalalar poygasi",
};
export const trainingName = (mode: string) => names[mode] || "Masala yechish";
export const analysisLink = (fen: string) =>
  "/analysis?" + new URLSearchParams({ fen }).toString();
