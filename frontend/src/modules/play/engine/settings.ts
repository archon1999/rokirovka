export interface EngineSettings {
  timeMs: number;
  multipv: number;
  arrows: number;
  threads: number;
  hashMb: number;
}
export const defaultEngineSettings: EngineSettings = { timeMs: 2000, multipv: 3, arrows: 3, threads: 1, hashMb: 16 };
const bounded = (value: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(typeof value === "number" && Number.isFinite(value) ? value : fallback)));
export function normalizeEngineSettings(value: Partial<EngineSettings> = {}, maxThreads = 8): EngineSettings {
  const multipv = bounded(value.multipv, 3, 1, 5);
  return {
    timeMs: Math.round(bounded(value.timeMs, 2000, 500, 8000) / 500) * 500, multipv,
    arrows: bounded(value.arrows, 3, 0, multipv),
    threads: bounded(value.threads, 1, 1, Math.max(1, Math.min(8, maxThreads))),
    hashMb: 16 * 2 ** Math.round(Math.log2(bounded(value.hashMb, 16, 16, 128) / 16)),
  };
}
export function engineCacheKey(fen: string, settings: EngineSettings) {
  return `${fen}|${settings.timeMs}|${settings.multipv}|${settings.threads}|${settings.hashMb}`;
}
export function readEngineSettings(maxThreads: number): EngineSettings {
  try { return normalizeEngineSettings(JSON.parse(localStorage.getItem("rokirovka.engine-settings") || "{}"), maxThreads); }
  catch { return { ...defaultEngineSettings }; }
}
