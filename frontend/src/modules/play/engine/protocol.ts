import type { AnalysisLine } from "../types";
import type { EngineSettings } from "./settings";
export type EngineCommand = { type: "search"; id: number; fen: string; settings: EngineSettings } | { type: "cancel"; id: number };
export type EngineMessage = { type: "update" | "done"; id: number; lines: AnalysisLine[] } | { type: "error"; id: number; message: string };
