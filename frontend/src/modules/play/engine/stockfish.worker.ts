import { Chess } from "chess.js";
import { MultiPvBuffer, parseEngineLine } from "./uci";
import type { EngineCommand, EngineMessage } from "./protocol";

interface Engine {
  uci: (command: string) => void;
  setNnueBuffer: (buffer: Uint8Array) => void;
  getRecommendedNnue: () => string;
}
type Search = Extract<EngineCommand, { type: "search" }> & { phase: "ready" | "search"; cancelled: boolean; lines: MultiPvBuffer; lastUpdate: number };
const scope = self as unknown as { onmessage: ((event: MessageEvent<EngineCommand>) => void) | null; postMessage: (message: EngineMessage) => void; location: Location };
let engine: Engine | null = null;
let loading: Promise<void> | null = null;
let active: Search | null = null;
let queued: Search | null = null;
const assetBase = new URL("/engine/stockfish19-v0.5.0/", scope.location.origin).href;

const sendLines = (job: Search, type: "update" | "done") => {
  if (!job.cancelled) scope.postMessage({ type, id: job.id, lines: job.lines.lines() });
};
function pump() {
  if (!engine || active || !queued) return;
  active = queued; queued = null;
  engine.uci(`setoption name Threads value ${active.settings.threads}`);
  engine.uci(`setoption name Hash value ${active.settings.hashMb}`);
  engine.uci(`setoption name MultiPV value ${active.settings.multipv}`);
  engine.uci("isready");
}
function receive(text: string) {
  const job = active;
  if (!job) return;
  if (text === "readyok" && job.phase === "ready") {
    if (job.cancelled) { active = null; pump(); return; }
    job.phase = "search";
    engine!.uci(`position fen ${job.fen}`);
    engine!.uci(`go movetime ${job.settings.timeMs}`);
  } else if (text.startsWith("bestmove ")) {
    sendLines(job, "done"); active = null; pump();
  } else if (!job.cancelled && text.startsWith("info ")) {
    const parsed = parseEngineLine(text, job.fen);
    if (!parsed || parsed.rank > job.settings.multipv) return;
    job.lines.accept(parsed.rank, parsed.line);
    if (Date.now() - job.lastUpdate > 120) { job.lastUpdate = Date.now(); sendLines(job, "update"); }
  }
}
async function initialize() {
  if (loading) return loading;
  loading = (async () => {
    const module = await import(/* @vite-ignore */ `${assetBase}sf_19_smallnet.js`) as { default: (options: unknown) => Promise<Engine> };
    engine = await module.default({ listen: receive });
    const network = engine.getRecommendedNnue();
    if (network !== "nn-61e7af4bb97d.nnue") throw new Error("Stockfish NNUE versiyasi mos emas.");
    const response = await fetch(assetBase + network);
    if (!response.ok) throw new Error("NNUE faylini yuklab bo‘lmadi.");
    const buffer = await response.arrayBuffer();
    const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buffer))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    if (digest !== "61e7af4bb97d51eeeb25d322916f86513b5cd3a827ce189c98c6e31946f99e5b") throw new Error("NNUE fayli tekshiruvdan o‘tmadi.");
    engine.setNnueBuffer(new Uint8Array(buffer));
    pump();
  })();
  return loading;
}
scope.onmessage = (event) => {
  const command = event.data;
  if (command.type === "cancel") {
    if (queued?.id === command.id) queued = null;
    if (active?.id === command.id) { active.cancelled = true; if (active.phase === "search") engine?.uci("stop"); }
    return;
  }
  queued = { ...command, phase: "ready", cancelled: false, lines: new MultiPvBuffer(command.settings.multipv, new Chess(command.fen).moves().length), lastUpdate: 0 };
  if (active) { active.cancelled = true; if (active.phase === "search") engine?.uci("stop"); }
  void initialize().then(pump).catch((error) => {
    const id = queued?.id || active?.id || command.id;
    scope.postMessage({ type: "error", id, message: (error as Error).message });
    queued = active = null; engine = null; loading = null;
  });
};
