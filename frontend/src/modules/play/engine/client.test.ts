import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserStockfish } from "./client";
import { defaultEngineSettings } from "./settings";
import type { EngineMessage } from "./protocol";

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent<EngineMessage>) => void) | null = null;
  onerror: (() => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() { FakeWorker.instances.push(this); }
  emit(data: EngineMessage) { this.onmessage?.({ data } as MessageEvent<EngineMessage>); }
}
beforeEach(() => {
  vi.useFakeTimers(); FakeWorker.instances = [];
  vi.stubGlobal("crossOriginIsolated", true); vi.stubGlobal("Worker", FakeWorker);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("browser engine request lifecycle", () => {
  it("discards cancelled updates and reuses one worker for the next position", async () => {
    const client = new BrowserStockfish(), old = new AbortController(), update = vi.fn();
    const first = client.search("first", defaultEngineSettings, old.signal, update);
    const cancelled = expect(first).rejects.toMatchObject({ name: "AbortError" });
    const worker = FakeWorker.instances[0]; old.abort(); await cancelled;
    worker.emit({ type: "update", id: 1, lines: [] });
    expect(update).not.toHaveBeenCalled();
    const second = client.search("second", defaultEngineSettings, new AbortController().signal, update);
    worker.emit({ type: "done", id: 1, lines: [] });
    worker.emit({ type: "update", id: 2, lines: [] });
    worker.emit({ type: "done", id: 2, lines: [] });
    await expect(second).resolves.toEqual([]);
    expect(update).toHaveBeenCalledTimes(1); expect(FakeWorker.instances).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0); client.dispose();
  });
  it("cancels a stalled search instead of leaving the UI busy indefinitely", async () => {
    const client = new BrowserStockfish();
    const promise = client.search("position", defaultEngineSettings, new AbortController().signal, vi.fn());
    const failure = expect(promise).rejects.toThrow("javob bermadi");
    await vi.advanceTimersByTimeAsync(22000); await failure;
    expect(FakeWorker.instances[0].postMessage).toHaveBeenLastCalledWith({ type: "cancel", id: 1 });
    expect(vi.getTimerCount()).toBe(0); client.dispose();
  });
  it("terminates and rejects outstanding work when the page closes", async () => {
    const client = new BrowserStockfish();
    const promise = client.search("position", defaultEngineSettings, new AbortController().signal, vi.fn());
    const cancelled = expect(promise).rejects.toMatchObject({ name: "AbortError" });
    client.dispose(); await cancelled;
    expect(FakeWorker.instances[0].terminate).toHaveBeenCalledOnce(); expect(vi.getTimerCount()).toBe(0);
  });
  it("reports unsupported isolation without pretending a different engine is running", async () => {
    vi.stubGlobal("crossOriginIsolated", false);
    const client = new BrowserStockfish();
    await expect(client.search("position", defaultEngineSettings, new AbortController().signal, vi.fn())).rejects.toMatchObject({ name: "EngineSupportError", code: "ISOLATION" });
    expect(FakeWorker.instances).toHaveLength(0);
  });
  it("distinguishes a disabled WebAssembly runtime from document isolation", async () => {
    vi.stubGlobal("WebAssembly", undefined);
    const client = new BrowserStockfish();
    await expect(client.search("position", defaultEngineSettings, new AbortController().signal, vi.fn())).rejects.toMatchObject({ code: "WASM" });
    expect(FakeWorker.instances).toHaveLength(0);
  });
});
