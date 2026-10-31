import type { AnalysisLine } from "../types";
import type { EngineSettings } from "./settings";
import type { EngineCommand, EngineMessage } from "./protocol";

interface Pending {
  update: (lines: AnalysisLine[]) => void;
  resolve: (lines: AnalysisLine[]) => void;
  reject: (error: Error) => void;
  cleanup: () => void;
}
export class EngineSupportError extends Error {
  constructor(public code: "ISOLATION" | "WASM" | "WORKER") {
    super(code === "ISOLATION" ? "Lokal tahlil uchun sahifani qayta ochish kerak. Quyidagi tugma avval tahlilingizni saqlaydi."
      : code === "WASM" ? "Brauzeringizda WebAssembly ishlamayapti. Brauzerni yangilab yoki boshqa brauzerda ochib ko‘ring."
      : "Brauzeringiz fon hisoblashni bloklagan. Brauzer sozlamalarini tekshiring.");
    this.name = "EngineSupportError";
  }
}
export class BrowserStockfish {
  private worker: Worker | null = null;
  private sequence = 0;
  private pending = new Map<number, Pending>();
  private send(message: EngineCommand) { this.worker?.postMessage(message); }
  private startWorker() {
    if (this.worker) return;
    if (typeof WebAssembly === "undefined") throw new EngineSupportError("WASM");
    if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer === "undefined") throw new EngineSupportError("ISOLATION");
    if (typeof Worker === "undefined") throw new EngineSupportError("WORKER");
    this.worker = new Worker(new URL("./stockfish.worker.ts", import.meta.url), { type: "module", name: "rokirovka-stockfish19" });
    this.worker.onmessage = (event: MessageEvent<EngineMessage>) => {
      const message = event.data, request = this.pending.get(message.id);
      if (!request) return;
      if (message.type === "update") request.update(message.lines);
      else {
        this.pending.delete(message.id); request.cleanup();
        if (message.type === "error") request.reject(new Error(message.message));
        else request.resolve(message.lines);
      }
    };
    this.worker.onerror = () => {
      for (const request of this.pending.values()) { request.cleanup(); request.reject(new Error("Stockfish ishga tushmadi. Sahifani yangilab, qayta urinib ko‘ring.")); }
      this.pending.clear(); this.worker?.terminate(); this.worker = null;
    };
  }
  search(fen: string, settings: EngineSettings, signal: AbortSignal, update: Pending["update"]): Promise<AnalysisLine[]> {
    if (signal.aborted) return Promise.reject(new DOMException("Cancelled", "AbortError"));
    try { this.startWorker(); } catch (error) { return Promise.reject(error); }
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      const abort = () => { this.pending.get(id)?.cleanup(); this.pending.delete(id); this.send({ type: "cancel", id }); reject(new DOMException("Cancelled", "AbortError")); };
      const timeout = setTimeout(() => { this.pending.get(id)?.cleanup(); this.pending.delete(id); this.send({ type: "cancel", id }); reject(new Error("Stockfish javob bermadi. Tahlilni o‘chirib, qayta yoqing.")); }, settings.timeMs + 20000);
      this.pending.set(id, { update, resolve, reject, cleanup: () => { signal.removeEventListener("abort", abort); clearTimeout(timeout); } });
      signal.addEventListener("abort", abort, { once: true });
      this.send({ type: "search", id, fen, settings });
    });
  }
  dispose() {
    this.worker?.terminate(); this.worker = null;
    for (const request of this.pending.values()) { request.cleanup(); request.reject(new DOMException("Cancelled", "AbortError")); }
    this.pending.clear();
  }
}
