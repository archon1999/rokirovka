export const timePresets = [
  { minutes: 1, increment: 0, title: "Bullet" },
  { minutes: 3, increment: 0, title: "Blits" },
  { minutes: 3, increment: 2, title: "Blits" },
  { minutes: 5, increment: 0, title: "Blits" },
  { minutes: 5, increment: 3, title: "Blits" },
  { minutes: 10, increment: 0, title: "Rapid" },
  { minutes: 10, increment: 5, title: "Rapid" },
  { minutes: 15, increment: 10, title: "Rapid" },
  { minutes: 30, increment: 0, title: "Klassik" },
] as const;

export function initialTimeControl(params: URLSearchParams) {
  const minutes = Number(params.get("minutes"));
  const increment = params.has("increment")
    ? Number(params.get("increment"))
    : 5;
  return {
    minutes: [1, 3, 5, 10, 15, 30].includes(minutes) ? minutes : 10,
    increment: [0, 2, 3, 5, 10, 15].includes(increment) ? increment : 5,
  };
}

const setupKey = "rokirovka.play-setup.v1";

export function restoreSetup(params: URLSearchParams, saved: string | null) {
  const previous = new URLSearchParams(saved ?? "");
  const level = Number(previous.get("level"));
  const color = previous.get("color");
  return {
    ...initialTimeControl(params.has("minutes") || params.has("increment") ? params : previous),
    level: Number.isInteger(level) && level >= 1 && level <= 6 ? level : 3,
    color: color === "black" || color === "random" ? color : "white",
  };
}

export function readSetup(params: URLSearchParams) {
  try { return restoreSetup(params, localStorage.getItem(setupKey)); }
  catch { return restoreSetup(params, null); }
}

export function rememberSetup({ color, level, minutes, increment }: ReturnType<typeof restoreSetup>) {
  try {
    const setup = new URLSearchParams({ color, level: String(level), minutes: String(minutes), increment: String(increment) });
    localStorage.setItem(setupKey, setup.toString());
  } catch { /* Games also work with storage disabled. */ }
}
