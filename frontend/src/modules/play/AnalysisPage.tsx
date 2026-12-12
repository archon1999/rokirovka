import { AnalysisSkeleton } from "./PlaySkeletons";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Alert,
  Button,
  IconButton,
  Snackbar,
  Paper,
  ButtonBase,
  Switch, Tooltip, Menu, MenuItem, Divider, Tabs, Tab, LinearProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from "@mui/material";
import { Chess } from "chess.js";
import { ErrorMessage } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import Board from "../../shared/Board";
import { api } from "../../shared/api";
import {
  movePrefix,
  normalizeFen,
  replayIndex,
  scoreText,
} from "./chess-utils";
import type { AnalysisLine, Game } from "./types";
import { usePageTitle } from "../../shared/usePageTitle";
import { analysisLink } from "../../shared/training";
import { safeReturnPath } from "../../shared/navigation";
import type { MasterGame } from "../archive/types";
import { AnalysisMoveList } from "./AnalysisMoveList";
import { AnalysisImportDialog } from "./AnalysisImportDialog";
import { AnalysisSourceNote } from "./AnalysisSourceNote";
import { OpeningExplorer, OpeningSkeleton } from "./OpeningExplorer";
import { evaluationHeight } from "./analysis-model";
import { useAnalysisSize } from "./useAnalysisSize";
import { useAnalysisAccess } from "./useAnalysisAccess";
import { BrowserStockfish, EngineSupportError } from "./engine/client";
import { EngineSettingsPopover } from "./engine/EngineSettingsPopover";
import { engineCacheKey, normalizeEngineSettings, readEngineSettings, type EngineSettings } from "./engine/settings";
import { addContinuation, annotateNode, branchCount, createTree, mainPath, promoteVariation, removeContinuation, selectedPath, selectNode, moveLabel, treeFromMoves, treeFromPgn, treePgn, type VariationTree } from "./variation-tree";
import { analysisDraftKey, decodeAnalysisDraft, encodeAnalysisDraft } from "./analysis-draft";
import { AnalysisNoteDialog } from "./AnalysisNoteDialog";

export interface AnalysisSource {
  white: string;
  black: string;
  source_url?: string;
  headers?: Record<string, string>;
  master?: Pick<
    MasterGame,
    | "slug"
    | "details"
    | "summary"
    | "event_title"
    | "event_slug"
    | "date"
    | "year"
    | "players"
    | "collection"
    | "study_slug"
  >;
}
export default function AnalysisPage() {
  const [params, setParams] = useSearchParams();
  const back = params.get("back");
  const trainingBack = back && /^\/puzzles(?:\?|$|\/race\/[a-f0-9-]{36}(?:\?|$))/.test(back) && safeReturnPath(back) === back ? back : null;
  const gameId = params.get("game"),
    masterId = params.get("master"),
    linkedFen = params.get("fen"),
    linkedLine = trainingBack && linkedFen && !gameId && !masterId ? params.get("line") : null,
    linkedPly = params.get("ply");
  const [loadingSource, setLoadingSource] = useState(!!(gameId || masterId));
  const [sourceError, setSourceError] = useState(false);
  const [sourceRevision, setSourceRevision] = useState(0);
  const analysisRequest = useRef<AbortController | null>(null);
  const importRequest = useRef<AbortController | null>(null);
  const importVersion = useRef(0);
  const maxThreads = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
  const [engineSettings, setEngineSettings] = useState(() => readEngineSettings(maxThreads));
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(null);
  const localEngine = useRef<BrowserStockfish | null>(null);
  const [tree, setTree] = useState(createTree);
  const path = useMemo(() => selectedPath(tree), [tree]);
  const main = useMemo(() => mainPath(tree), [tree]);
  const moves = path.slice(1).map((id) => tree.nodes[id].move);
  const index = tree.nodes[tree.cursor].ply;
  const branches = branchCount(tree);
  const inVariation = !main.includes(tree.cursor);
  const setIndex = (value: number | ((index: number) => number)) => setTree((current) => {
    const line = selectedPath(current);
    const next = typeof value === "function" ? value(current.nodes[current.cursor].ply) : value;
    return selectNode(current, line[Math.max(0, Math.min(line.length - 1, next))]);
  });
  const [input, setInput] = useState("");
  const [fenInput, setFenInput] = useState("");
  const [engineResult, setEngineResult] = useState<{
    fen: string;
    key: string;
    lines: AnalysisLine[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [fullLines, setFullLines] = useState(() => !window.matchMedia("(max-width: 800px)").matches);
  const [openingLines, setOpeningLines] = useState(false);
  const [engineRevision, setEngineRevision] = useState(0);
  const [playing, setPlaying] = useState(false);
  const setPanelTab = (tab: string) => {
    const next = new URLSearchParams(params);
    if (tab === "moves") next.delete("tab");
    else next.set("tab", tab);
    if (next.toString() !== params.toString()) setParams(next, { replace: true, preventScrollReset: true });
  };
  const [openingPreview, setOpeningPreview] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [moveAnchor, setMoveAnchor] = useState<HTMLElement | null>(null);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(() => window.matchMedia("(max-width: 800px)").matches);
  const [engineError, setEngineError] = useState<{ message: string; reload: boolean } | null>(null);
  const [undoStack, setUndoStack] = useState<{ tree: VariationTree; source: AnalysisSource | null }[]>([]);
  const [redoStack, setRedoStack] = useState<{ tree: VariationTree; source: AnalysisSource | null }[]>([]);
  const draftKey = analysisDraftKey(gameId, masterId, linkedFen, linkedPly, linkedLine);
  const [draftDocument, setDraftDocument] = useState("");
  const [draftState, setDraftState] = useState<"idle" | "pending" | "saved" | "error">("idle");
  const engineCache = useRef(new Map<string, AnalysisLine[]>());
  const [source, setSource] = useState<AnalysisSource | null>(null);
  const panelTab = params.get("tab") === "openings" ? "openings"
    : params.get("tab") === "about" && source?.master ? "about" : "moves";
  const fen = tree.nodes[tree.cursor].fen;
  const analysisKey = engineCacheKey(fen, engineSettings);
  const showOpenings = panelTab === "openings";
  const engineExpanded = showOpenings ? openingLines : fullLines;
  const setEngineExpanded = showOpenings ? setOpeningLines : setFullLines;
  const checkAccess = (engineEnabled || showOpenings) && !loadingSource && !sourceError && !importing;
  const access = useAnalysisAccess(checkAccess ? fen : null);
  useEffect(() => setOpeningPreview(null), [fen, showOpenings]);
  const mayAnalyze = engineEnabled && !!access && !access.game && !access.error;
  const lines = mayAnalyze && engineResult?.fen === fen && engineResult.key === analysisKey ? engineResult.lines : [];
  const position = new Chess(fen);
  useLayoutEffect(() => {
    document.body.classList.toggle("analysis-focused", focusMode);
    document.body.classList.toggle("analysis-navigation-visible", !focusMode);
    return () => { document.body.classList.remove("analysis-focused", "analysis-navigation-visible"); };
  }, [focusMode]);
  const workspace = useAnalysisSize(!loadingSource, `${focusMode}:${engineExpanded}:${engineEnabled}:${!!engineError}:${panelTab}`);
  usePageTitle(
    source ? `${source.white} — ${source.black}: tahlil` : "Tahlil doskasi",
  );
  const hydrate = (initial: VariationTree, original: AnalysisSource | null) => {
    let saved: ReturnType<typeof decodeAnalysisDraft> = null;
    try { saved = decodeAnalysisDraft(localStorage.getItem(draftKey)); } catch { /* Storage can be unavailable. */ }
    if (saved) {
      // Explicit position links should open at that move even after a previous visit.
      const requested = initial.nodes[initial.cursor];
      const target = linkedPly !== null && mainPath(saved.tree)[requested.ply];
      setTree(target && saved.tree.nodes[target].fen === requested.fen ? selectNode(saved.tree, target) : saved.tree);
      setSource(saved.kind === "master" && original?.master ? { ...original, headers: saved.headers }
        : saved.kind === "empty" ? null : { white: saved.headers.White || "Oq", black: saved.headers.Black || "Qora", headers: saved.headers });
      setNotice("Oldingi tahlil shu qurilmadan tiklandi.");
    } else { setTree(initial); setSource(original); }
    setDraftDocument(draftKey);
    setDraftState(saved ? "saved" : "idle");
  };
  useEffect(() => {
    if (draftDocument !== draftKey || loadingSource || sourceError || importing) return;
    let snapshot: string;
    try { snapshot = encodeAnalysisDraft(tree, { ...source?.headers, White: source?.white || "Oq", Black: source?.black || "Qora" }, source?.master ? "master" : source ? "pgn" : "empty"); }
    catch { setDraftState("error"); return; }
    setDraftState("pending");
    const save = (feedback = false) => {
      try { localStorage.setItem(draftKey, snapshot); if (feedback) setDraftState("saved"); }
      catch { if (feedback) setDraftState("error"); }
    };
    const timer = window.setTimeout(() => save(true), 500);
    const flush = () => save();
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    return () => { window.clearTimeout(timer); window.removeEventListener("pagehide", flush); window.removeEventListener("beforeunload", flush); save(); };
  }, [tree, source, draftKey, draftDocument, loadingSource, sourceError, importing]);
  useEffect(() => {
    setDraftDocument(""); setUndoStack([]); setRedoStack([]); setMoveAnchor(null); setNoteId(null); setEngineError(null);
    setTree(createTree());
    setSource(null);
    setToolsOpen(false);
    setPlaying(false);
    setFlipped(false);
    setError("");
    setNotice("");
    setFenInput(linkedFen || "");
    importRequest.current?.abort();
    importVersion.current += 1;
    setImporting(false);
    setSourceError(false);
    setLoadingSource(!!(gameId || masterId));
    if (!gameId && !masterId) {
      let initial = createTree();
      if (linkedFen) {
        try {
          const start = normalizeFen(linkedFen);
          const moves = linkedLine ? linkedLine.split(".") : [];
          if (moves.length > 64 || moves.some((move) => !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))) {
            throw new Error("Invalid puzzle line");
          }
          initial = treeFromMoves(start, moves, replayIndex(linkedPly, moves.length));
          if (trainingBack) setFlipped(start.split(" ")[1] === "b");
        } catch {
          setError(linkedLine ? "Masala yurishlarini ochib bo‘lmadi. Mashqqa qaytib, qayta urining." : "Havoladagi FEN noto‘g‘ri. To‘g‘ri pozitsiyani kiriting.");
          return;
        }
      }
      hydrate(initial, null);
      return;
    }
    const controller = new AbortController();
    api<
      Omit<Game, "white" | "black"> & {
        source_url?: string;
        white: string | Game["white"];
        black: string | Game["black"];
        headers?: Record<string, string>;
        details?: MasterGame["details"];
        summary?: string;
        event_title?: string;
        event_slug?: string | null;
        date?: string | null;
        year?: number;
        players?: MasterGame["players"];
        collection?: MasterGame["collection"];
        study_slug?: string | null;
      }
    >(gameId ? `/games/${gameId}/` : `/master-games/${masterId}/`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (gameId && data.status === "active" && data.mode !== "local") {
          setSourceError(true);
          setError(
            "Faol partiyaga tahlil yordami berilmaydi. Partiyani yakunlagach qayting.",
          );
          return;
        }
        hydrate(treeFromMoves(data.start_fen, data.moves, replayIndex(linkedPly, data.moves.length)), {
          white: typeof data.white === "string" ? data.white : data.white.name,
          black: typeof data.black === "string" ? data.black : data.black.name,
          source_url: data.source_url,
          headers: { ...data.headers, Result: data.result || "*" },
          master:
            masterId && !gameId
              ? {
                  slug: masterId,
                  details: data.details || {},
                  summary: data.summary || "",
                  event_title: data.event_title || "",
                  event_slug: data.event_slug || null,
                  date: data.date || null,
                  year: data.year || 0,
                  players: data.players || [],
                  collection: data.collection || "world",
                  study_slug: data.study_slug,
                }
              : undefined,
        });
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setError(e.message);
          setSourceError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSource(false);
      });
    return () => controller.abort();
  }, [gameId, masterId, linkedFen, linkedLine, linkedPly, trainingBack, sourceRevision, draftKey]);
  useEffect(() => {
    analysisRequest.current?.abort();
    analysisRequest.current = null;
    setBusy(false);
    if (!mayAnalyze || new Chess(fen).isGameOver()) return;
    const cached = engineCache.current.get(analysisKey);
    if (cached) { setEngineResult({ fen, key: analysisKey, lines: cached }); return; }
    const controller = new AbortController();
    analysisRequest.current = controller;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        localEngine.current ||= new BrowserStockfish();
        const result = await localEngine.current.search(fen, engineSettings, controller.signal, (progress) => {
          if (!controller.signal.aborted) setEngineResult({ fen, key: analysisKey, lines: progress });
        });
        if (controller.signal.aborted) return;
        engineCache.current.set(analysisKey, result);
        if (engineCache.current.size > 48) engineCache.current.delete(engineCache.current.keys().next().value!);
        setEngineResult({ fen, key: analysisKey, lines: result });
      } catch (e) {
        if (!controller.signal.aborted) {
          setEngineError({ message: (e as Error).message, reload: e instanceof EngineSupportError && e.code === "ISOLATION" });
          setEngineEnabled(false);
        }
      } finally {
        if (analysisRequest.current === controller) {
          analysisRequest.current = null;
          setBusy(false);
        }
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [fen, analysisKey, mayAnalyze, engineRevision]);
  useEffect(() => {
    if (!playing || importing || loadingSource) return;
    if (index >= moves.length) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setIndex((value) => value + 1), 1100);
    return () => window.clearTimeout(timer);
  }, [playing, index, moves.length, importing, loadingSource]);
  useEffect(
    () => () => {
      analysisRequest.current?.abort();
      localEngine.current?.dispose();
      importRequest.current?.abort();
      importVersion.current += 1;
    },
    [],
  );
  useEffect(() => {
    const replayKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        loadingSource ||
        importing ||
        event.defaultPrevented ||
        event.altKey ||
        target?.closest(
          "input, textarea, select, .chessboard, [contenteditable=true], [role=dialog], [role=menu], [role=slider], [role=tablist]",
        ) || document.querySelector('[role="dialog"], [role="menu"]')
      )
        return;
      if (event.key === " " && target?.closest("button, a, [role=button], [role=checkbox], [role=switch]")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") { event.preventDefault(); if (event.shiftKey) redo(); else undo(); return; }
      if (event.ctrlKey || event.metaKey) return;
      if (event.key === "?") { event.preventDefault(); setShortcutsOpen(true); return; }
      if (event.shiftKey) return;
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) setPlaying(false);
      if (event.key.toLowerCase() === "f") { event.preventDefault(); setFlipped((value) => !value); }
      else if (event.key.toLowerCase() === "l") { event.preventDefault(); setEngineError(null); setEngineEnabled((value) => !value); }
      else if (event.key.toLowerCase() === "i") { event.preventDefault(); openImport(); }
      else if (event.key.toLowerCase() === "z") { event.preventDefault(); setFocusMode((value) => !value); }
      else if (event.key === " " && lines[0]?.moves[0]) { event.preventDefault(); move(lines[0].moves[0]); }
      else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((value) => Math.max(0, value - 1));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((value) => Math.min(moves.length, value + 1));
      } else if (event.key === "Home") {
        event.preventDefault();
        setIndex(0);
      } else if (event.key === "End") {
        event.preventDefault();
        setIndex(moves.length);
      }
    };
    window.addEventListener("keydown", replayKey);
    return () => window.removeEventListener("keydown", replayKey);
  }, [moves.length, loadingSource, importing, tree, source, lines, undoStack, redoStack]);
  const applyDocument = (next: VariationTree, nextSource: AnalysisSource | null = source) => {
    setUndoStack((current) => [...current.slice(-19), { tree, source }]);
    setRedoStack([]); setTree(next); setSource(nextSource);
    setPlaying(false); setError(""); setNotice(""); setDraftDocument(draftKey);
  };
  const editTree = (next: VariationTree) => {
    const mainChanged = mainPath(next).slice(1).map((id) => next.nodes[id].move).join(" ") !== main.slice(1).map((id) => tree.nodes[id].move).join(" ");
    applyDocument(next, mainChanged && source ? { ...source, headers: { ...source.headers, Result: "*" } } : source);
  };
  const undo = () => {
    const frame = undoStack[undoStack.length - 1]; if (!frame) return;
    setRedoStack((current) => [...current.slice(-19), { tree, source }]); setUndoStack((current) => current.slice(0, -1));
    setTree(frame.tree); setSource(frame.source); setPlaying(false); setNotice("");
  };
  const redo = () => {
    const frame = redoStack[redoStack.length - 1]; if (!frame) return;
    setUndoStack((current) => [...current.slice(-19), { tree, source }]); setRedoStack((current) => current.slice(0, -1));
    setTree(frame.tree); setSource(frame.source); setPlaying(false); setNotice("");
  };
  const playLine = (moves: string[], fromStart = false) => {
    setPlaying(false);
    try {
      const next = addContinuation(fromStart ? selectNode(tree, "root") : tree, moves);
      editTree(next);
    } catch {
      setError(
        "Variantni davom ettirib bo‘lmadi. Yurish va pozitsiyani tekshiring.",
      );
    }
  };
  const move = (uci: string) => playLine([uci]);
  const previewLine = (line: AnalysisLine, ply = 1) => {
    setPlaying(false);
    setPanelTab("moves");
    if (engineResult?.fen !== fen || engineResult.key !== analysisKey || importing || loadingSource) return;
    try {
      const next = addContinuation(tree, line.moves, true);
      const continuation = selectedPath(next);
      editTree(selectNode(next, continuation[Math.min(continuation.length - 1, index + ply)]));
    } catch {
      setError(
        "Stockfish variantini ochib bo‘lmadi. Vaziyatni qayta tahlil qiling.",
      );
    }
  };
  const analyze = () => {
    setEngineError(null);
    if (engineError) { localEngine.current?.dispose(); localEngine.current = null; }
    engineCache.current.delete(analysisKey);
    setEngineEnabled(true);
    setEngineRevision((value) => value + 1);
  };
  const reloadAnalysis = () => {
    if (draftDocument === draftKey) {
      try { localStorage.setItem(draftKey, encodeAnalysisDraft(tree, { ...source?.headers, White: source?.white || "Oq", Black: source?.black || "Qora" }, source?.master ? "master" : source ? "pgn" : "empty")); }
      catch { setError("Tahlilni saqlab bo‘lmadi. Avval PGN’ni yuklab oling, keyin sahifani yangilang."); return; }
    }
    window.location.reload();
  };
  const importPgn = async (text: string) => {
    const controller = new AbortController();
    importRequest.current?.abort();
    importRequest.current = controller;
    setImporting(true);
    setError("");
    setNotice("");
    try {
      const data = await api<{
        start_fen: string;
        moves: string[];
        san: string[];
        headers: Record<string, string>;
      }>("/pgn/import/", {
        method: "POST",
        body: JSON.stringify({ pgn: text }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const imported = treeFromPgn(text, data.start_fen, data.moves);
      applyDocument(imported, {
        white: data.headers.White || "Oq",
        black: data.headers.Black || "Qora",
        headers: data.headers,
      });
      setFenInput(data.start_fen);
      setSourceError(false);
      setError("");
      setPlaying(false); setPanelTab("moves"); setToolsOpen(false);
      setNotice(`PGN ochildi · ${data.moves.length} yarim yurish${branchCount(imported) ? ` · ${branchCount(imported)} variant` : ""}.`);
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (importRequest.current === controller) {
        importRequest.current = null;
        setImporting(false);
      }
    }
  };
  const openFile = async (file?: File) => {
    if (!file) return;
    const version = ++importVersion.current;
    if (file.size > 400000) {
      setError("PGN fayli 400 KB dan oshmasin.");
      return;
    }
    try {
      const text = await file.text();
      if (version !== importVersion.current) return;
      if (text.length > 100000) {
        setError("PGN matni 100 000 belgidan oshmasin.");
        return;
      }
      setInput(text);
      await importPgn(text);
    } catch {
      if (version === importVersion.current)
        setError("Faylni o‘qib bo‘lmadi. PGN matnini kiriting.");
    }
  };
  const loadFen = () => {
    try {
      applyDocument(createTree(normalizeFen(fenInput)), null);
      setSourceError(false);
      setError("");
      setPlaying(false); setPanelTab("moves"); setToolsOpen(false);
      setNotice("Pozitsiya ochildi.");
    } catch {
      setError("FEN yozuvi noto‘g‘ri. Shohlar va yurish navbatini tekshiring.");
    }
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(
        new URL(analysisLink(fen), window.location.origin).href,
      );
      setNotice("Pozitsiya havolasi nusxalandi.");
    } catch {
      setError("Havolani nusxalab bo‘lmadi. Brauzer ruxsatini tekshiring.");
    }
  };
  const copyFen = async () => {
    try {
      await navigator.clipboard.writeText(fen);
      setNotice("FEN nusxalandi.");
    } catch {
      setError(
        "FEN’ni nusxalab bo‘lmadi. Brauzer ruxsatini tekshiring.",
      );
    }
  };
  const download = () => {
    try {
      const text = treePgn(tree, {
        ...source?.headers,
        White: source?.white || "Oq",
        Black: source?.black || "Qora",
      });
      const url = URL.createObjectURL(
        new Blob([text], { type: "application/x-chess-pgn;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "rokirovka-tahlil.pgn";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Partiya barcha variantlari bilan PGN sifatida saqlandi.");
    } catch {
      setError("PGN faylini tayyorlab bo‘lmadi. Pozitsiyani qayta oching.");
    }
  };
  const navigate = (value: number) => { setPlaying(false); setIndex(Math.max(0, Math.min(moves.length, value))); };
  const openImport = () => { setPlaying(false); setError(""); setNotice(""); setToolsOpen(true); setMenuAnchor(null); };
  const resetBoard = () => {
    applyDocument(createTree(), null);
    setSourceError(false);
    setError(""); setNotice(""); setFenInput(""); setPanelTab("moves"); setMenuAnchor(null);
  };
  const ended = position.isGameOver();
  const terminal = ended ? position.isCheckmate() ? "Mot" : position.isStalemate() ? "Pat · durang" : "Durang" : "";
  let engineStatus = "Lokal tahlil";
  if (access?.game) engineStatus = "Partiya davom etmoqda";
  else if (access?.error) engineStatus = "Ulanish kutilmoqda";
  else if (lines.length) engineStatus = `Chuqurlik ${lines[0].depth}${busy ? " · hisoblanmoqda" : ""}`;
  else if (busy) engineStatus = "Stockfish yuklanmoqda…";
  else if (engineEnabled) engineStatus = terminal || "Tahlil tayyorlanmoqda";
  const whiteHeight = ended ? position.isCheckmate() ? position.turn() === "b" ? 100 : 0 : 50 : evaluationHeight(lines[0]);
  const evaluation = ended ? position.isCheckmate() ? position.turn() === "b" ? "1–0" : "0–1" : "0.00" : lines[0] ? scoreText(lines[0].cp, lines[0].mate) : "—";
  const disabled = importing || loadingSource;
  const updateEngineSettings = (value: EngineSettings) => {
    const next = normalizeEngineSettings(value, maxThreads);
    setEngineSettings(next);
    try { localStorage.setItem("rokirovka.engine-settings", JSON.stringify(next)); } catch { /* Keep current settings when storage is unavailable. */ }
  };
  const player = (color: "white" | "black") => <div className="analysis-player-row">
    <span className={"analysis-player-piece " + color}><Icon name="Crown" size={17} /></span>
    <strong>{source?.[color] || (color === "white" ? "Oq" : "Qora")}</strong>
    {source?.headers?.[color === "white" ? "WhiteElo" : "BlackElo"] && <small>{source.headers[color === "white" ? "WhiteElo" : "BlackElo"]}</small>}
    {(position.turn() === "w") === (color === "white") && <span className="analysis-turn-indicator">{terminal || (position.isCheck() ? "Shax" : "Yuradi")}</span>}
  </div>;
  if (loadingSource) return <AnalysisSkeleton master={!!masterId} engine={engineEnabled} />;
  return (
    <div className="analysis-workbench">
      <header className="analysis-workbench-heading">
        <div className="analysis-heading-copy">
          {trainingBack && <Tooltip title="Mashqqa qaytish"><IconButton component={Link} to={trainingBack} aria-label="Mashqqa qaytish"><Icon name="ArrowLeft" size={19} /></IconButton></Tooltip>}
          {masterId && <Tooltip title="Mashhur partiyalarga qaytish"><IconButton component={Link} to="/master-games" aria-label="Mashhur partiyalarga qaytish"><Icon name="ArrowLeft" size={19} /></IconButton></Tooltip>}
          <div>
            <h1>{source?.master ? <>
              <span className="analysis-game-title">{source.master.details.title || "Tahlil doskasi"}</span>
              <span className="analysis-short-title">Tahlil</span>
            </> : "Tahlil doskasi"}</h1>
            {source?.master?.event_title && <p>
              <span className="analysis-game-title">{source.master.event_title}</span>
              {!!source.master.year && <span className="analysis-short-title">{source.master.year}-yil</span>}
            </p>}
          </div>
        </div>
        <div className="analysis-heading-actions">
          <Tooltip title={draftState === "error" ? "Avtomatik saqlash ishlamadi. Tahlilni PGN sifatida yuklab oling." : "Tahlil, variantlar va izohlar faqat shu brauzerda saqlanadi."}>
            <span className={"analysis-draft-status is-" + draftState} aria-label="Tahlilni saqlash holati"><Icon name={draftState === "error" ? "CircleHelp" : "CheckCircle2"} size={15} /><span>{draftState === "pending" ? "Saqlanmoqda…" : draftState === "saved" ? "Saqlangan" : draftState === "error" ? "Saqlanmadi" : "Shu qurilmada"}</span></span>
          </Tooltip>
          <Button variant="outlined" onClick={openImport} disabled={disabled} aria-label="PGN yoki FEN ochish"><Icon name="Upload" size={16} /><span>PGN / FEN</span></Button>
          <Tooltip title={focusMode ? "Sayt navigatsiyasini ko‘rsatish · Z" : "Diqqat rejimi · Z"}><IconButton aria-label={focusMode ? "Diqqat rejimidan chiqish" : "Diqqat rejimi"} aria-pressed={focusMode} onClick={() => setFocusMode((value) => !value)}><Icon name={focusMode ? "Minimize2" : "Maximize2"} size={18} /></IconButton></Tooltip>
          <Tooltip title="Doska amallari"><IconButton aria-label="Doska amallari" onClick={(event) => setMenuAnchor(event.currentTarget)}><Icon name="MoreHorizontal" /></IconButton></Tooltip>
        </div>
      </header>
      {sourceError && <ErrorMessage message={error} onRetry={() => setSourceRevision((value) => value + 1)} />}
      <Snackbar open={!!notice || (!!error && !sourceError && !toolsOpen)} autoHideDuration={4500} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        onClose={(_, reason) => { if (reason !== "clickaway") { setNotice(""); if (!sourceError) setError(""); } }}>
        <Alert severity={error ? "error" : "success"} onClose={() => { setNotice(""); if (!sourceError) setError(""); }}>{error || notice}</Alert>
      </Snackbar>
      <div className="analysis-workspace" ref={workspace}>
        <section className="analysis-board-pane" aria-label="Tahlil doskasi">
          <div className="analysis-board-grid">
            <Tooltip title={whiteHeight === null ? "Stockfish yoqilganda baho ko‘rinadi" : "Baho oq nuqtai nazaridan"} placement="left">
              <div className={"analysis-eval-bar" + (whiteHeight === null ? " is-unrated" : "")} role="img" aria-label={whiteHeight === null ? "Pozitsiya hali baholanmagan" : `Oq nuqtai nazaridan baho: ${evaluation}`}>
                <div className="analysis-eval-track" style={{ transform: flipped ? "rotate(180deg)" : undefined }}>
                  {whiteHeight !== null && <span className="analysis-eval-white" style={{ height: `${whiteHeight}%` }} />}
                </div>
                <strong>{evaluation}</strong>
              </div>
            </Tooltip>
            <Board fen={fen} lastMove={moves[index - 1]} disabled={importing} onMove={move} orientation={flipped ? "black" : "white"}
              bestMoves={showOpenings && openingPreview && access && !access.game && !access.error
                ? [openingPreview]
                : lines.slice(0, engineSettings.arrows).map((line) => line.moves[0]).filter(Boolean)} />
          </div>

        </section>
        <Paper component="aside" className="analysis-console" aria-label="Tahlil va yurishlar">
          <div className="analysis-console-position">
            {source ? <div className="analysis-matchup">{player("white")}{player("black")}</div> : <div className="analysis-position-label">
              <span className={position.turn() === "w" ? "white-dot" : "black-dot"} />
              {terminal || (position.turn() === "w" ? "Oq yuradi" : "Qora yuradi")}
              {!ended && position.isCheck() && <span>· Shax</span>}
              {inVariation && <strong>Variant</strong>}
            </div>}
          </div>
          <section className={"analysis-engine" + (!engineEnabled ? " is-off" : "")} data-expanded={engineExpanded} aria-label="Stockfish tahlili">
            <div className="analysis-engine-heading">
              <span className={"analysis-engine-icon" + (engineEnabled ? " is-on" : "")}><Icon name="Cpu" size={21} /></span>
              <div><strong>Stockfish 19 <small>1MB NNUE</small></strong><span aria-live="polite">{engineStatus}</span></div>
              <Tooltip title="Tahlil sozlamalari"><IconButton size="small" aria-label="Tahlil sozlamalari" onClick={(event) => setSettingsAnchor(event.currentTarget)}><Icon name="Settings2" size={18} /></IconButton></Tooltip>
              {engineEnabled && lines.length > 1 && <Tooltip title={engineExpanded ? "Eng kuchli davomni qoldirish" : "Barcha davomlarni ko‘rsatish"}><IconButton className="analysis-engine-expand" size="small" aria-label={engineExpanded ? "Faqat eng kuchli Stockfish variantini ko‘rsatish" : "Barcha Stockfish variantlarini ko‘rsatish"} aria-expanded={engineExpanded} onClick={() => setEngineExpanded((value) => !value)}><Icon name={engineExpanded ? "ChevronUp" : "ChevronDown"} size={16} /></IconButton></Tooltip>}
              <Switch size="small" checked={engineEnabled} disabled={disabled || sourceError} onChange={(_, value) => { setError(""); if (value) analyze(); else setEngineEnabled(false); }} slotProps={{ input: { "aria-label": "Stockfish tahlilini yoqish" } }} />
            </div>
            <div className="analysis-engine-loading">{busy && <LinearProgress aria-label="Stockfish hisoblamoqda" />}</div>
            {engineError && <div className="analysis-engine-error" role="alert"><Icon name="CircleHelp" size={20} /><div><strong>Tahlil ishga tushmadi</strong><p>{engineError.message}</p><Button size="small" onClick={engineError.reload ? reloadAnalysis : analyze}><Icon name="RotateCcw" size={15} />{engineError.reload ? "Saqlab, qayta ochish" : "Qayta urinish"}</Button></div></div>}
            <div className="analysis-principal-lines">
              {engineEnabled && access?.game ? <div className="analysis-engine-empty" role="status"><Icon name="ShieldCheck" size={20} /><strong>Jonli partiyangiz tugagach tahlil ochiladi.</strong><Button component={Link} to={`/play/${access.game}`}>Partiyaga qaytish</Button></div>
                : engineEnabled && access?.error ? <div className="analysis-engine-empty" role="status">{access.error}</div>
                : ended ? <div className="analysis-engine-empty"><Icon name={position.isCheckmate() ? "Flag" : "Swords"} size={23} /><strong>{terminal}</strong><p>Bu pozitsiyada davom yo‘q. Boshqa yurishga qayting.</p></div>
                : lines.length ? lines.map((line, i) => <div className="analysis-pv-line" key={i}>
                  <strong>{scoreText(line.cp, line.mate)}</strong>
                  <div className="analysis-pv-moves" role="group" aria-label={`Stockfish ${i + 1}-variant yurishlari`}>
                    {line.san.map((san, ply) => <ButtonBase key={ply} disabled={disabled} onClick={() => previewLine(line, ply + 1)} aria-label={`${i + 1}-variant: ${movePrefix(fen, ply)}${san} pozitsiyasini ochish`}><small>{movePrefix(fen, ply)}</small>{san}</ButtonBase>)}
                  </div>
                  <Tooltip title="Davomni variant sifatida ochish"><IconButton size="small" onClick={() => previewLine(line)} disabled={disabled || !line.moves.length} aria-label={`Stockfish ${i + 1}-variantini doskada ko‘rish`}><Icon name="GitBranch" size={15} /></IconButton></Tooltip>
                </div>) : !engineError && <div className="analysis-engine-empty">{engineEnabled ? <><Icon name="Activity" size={20} /><strong>Kuchli davomlar qidirilmoqda</strong></> : <Button onClick={analyze} disabled={disabled || sourceError}><Icon name="Cpu" size={18} />Stockfishni yoqish</Button>}</div>}
            </div>
            <div className="analysis-engine-caption"><span>Baho oq nuqtai nazaridan</span><div><Tooltip title="Eng kuchli yurish · Space"><span><IconButton size="small" aria-label="Eng kuchli yurishni qo‘yish" disabled={!lines[0]?.moves[0] || disabled} onClick={() => move(lines[0].moves[0])}><Icon name="ArrowRight" size={16} /></IconButton></span></Tooltip><Tooltip title="Qayta hisoblash"><span><IconButton size="small" aria-label="Qayta hisoblash" disabled={!engineEnabled || busy || ended || disabled} onClick={analyze}><Icon name="RotateCcw" size={14} /></IconButton></span></Tooltip></div></div>
          </section>
          <div className="analysis-board-navigation" role="group" aria-label="Yurishlarni ko‘rish">
            <AnalysisAction label="Boshiga · Home" ariaLabel="Boshiga" icon="ChevronsLeft" disabled={!index || disabled} onClick={() => navigate(0)} />
            <AnalysisAction label="Oldingi yurish · ←" ariaLabel="Oldingi yurish" icon="ChevronLeft" disabled={!index || disabled} onClick={() => navigate(index - 1)} />
            <AnalysisAction label={playing ? "Ko‘rishni to‘xtatish" : "Avtomatik ko‘rish"} icon={playing ? "Pause" : "Play"} active={playing} disabled={!moves.length || disabled} onClick={() => { if (!playing && index === moves.length) setIndex(0); setPlaying((value) => !value); }} />
            <AnalysisAction label="Keyingi yurish · →" ariaLabel="Keyingi yurish" icon="ChevronRight" disabled={index === moves.length || disabled} onClick={() => navigate(index + 1)} />
            <AnalysisAction label="Oxiriga · End" ariaLabel="Oxiriga" icon="ChevronsRight" disabled={index === moves.length || disabled} onClick={() => navigate(moves.length)} />
            <span className="analysis-ply-count" aria-label="Yurish raqami" aria-live="polite">{index} / {moves.length}</span>
            <AnalysisAction label="Doskani aylantirish · F" ariaLabel="Doskani aylantirish" icon="Shuffle" onClick={() => setFlipped((value) => !value)} />
          </div>
          <Tabs className="analysis-console-tabs" value={panelTab} onChange={(_, value) => setPanelTab(value)} aria-label="Tahlil bo‘limlari">
            <Tab value="moves" label="Yurishlar" id="analysis-moves-tab" aria-controls="analysis-moves-panel" />
            <Tab value="openings" label="Debyutlar" id="analysis-openings-tab" aria-controls="analysis-openings-panel" />
            {source?.master && <Tab value="about" label="Partiya haqida" id="analysis-about-tab" aria-controls="analysis-about-panel" />}
          </Tabs>
          <div className="analysis-console-content" role="tabpanel" hidden={panelTab !== "moves"} id="analysis-moves-panel" aria-labelledby="analysis-moves-tab">
            <div className="analysis-tree-toolbar">
              <span><Icon name="GitBranch" size={14} />{branches ? `${branches} variant` : "Asosiy davom"}</span>
              <Button size="small" disabled={disabled || !inVariation} onClick={() => { setPlaying(false); setTree(selectNode(tree, main[Math.min(index, main.length - 1)])); }}>Asosiy davomga</Button>
              <div><AnalysisAction label="Amalni bekor qilish · Ctrl/⌘ Z" ariaLabel="Amalni bekor qilish" icon="Undo2" disabled={disabled || !undoStack.length} onClick={undo} /><AnalysisAction label="Amalni qaytarish · Ctrl/⌘ Shift Z" ariaLabel="Amalni qaytarish" icon="Redo2" disabled={disabled || !redoStack.length} onClick={redo} /><Tooltip title="Yurish amallari"><IconButton aria-label="Yurish amallari" size="small" disabled={disabled} onClick={(event) => setMoveAnchor(event.currentTarget)}><Icon name="MoreHorizontal" size={18} /></IconButton></Tooltip></div>
            </div>
            <AnalysisMoveList tree={tree} disabled={disabled} onSelect={(id) => { setPlaying(false); setTree((current) => selectNode(current, id)); }} onImport={openImport}
              onMenu={(id, anchor) => { setPlaying(false); setTree((current) => selectNode(current, id)); setMoveAnchor(anchor); }} onNote={(id) => setNoteId(id)} />
          </div>
          <div className="analysis-console-content opening-panel" role="tabpanel" hidden={!showOpenings} id="analysis-openings-panel" aria-labelledby="analysis-openings-tab">
            {showOpenings && (sourceError ? <p className="opening-list">Avval partiyani qayta yuklang.</p>
              : !access ? <OpeningSkeleton />
              : access.game ? <div className="opening-list" role="status">
                <p>Jonli partiya tugagach debyutlarni ko‘rishingiz mumkin.</p>
                <Button component={Link} to={`/play/${access.game}`}>Partiyaga qaytish</Button>
              </div>
              : access.error ? <p className="opening-list" role="status">{access.error}</p>
              : <OpeningExplorer
                path={path.slice(0, index + 1).map((id) => tree.nodes[id])}
                onMove={move}
                onOpening={(moves) => playLine(moves, true)}
                onPreview={setOpeningPreview}
                onSeek={navigate}
              />)}
          </div>
          {source?.master && <div className="analysis-console-content analysis-about-panel" role="tabpanel" hidden={panelTab !== "about"} id="analysis-about-panel" aria-labelledby="analysis-about-tab">
            <AnalysisSourceNote source={source} disabled={disabled} onSeek={(ply) => {
              setPlaying(false);
              setTree(selectNode(tree, main[Math.max(0, Math.min(main.length - 1, ply))]));
              setPanelTab("moves");
            }} />
          </div>}
          <footer className="analysis-console-footer"><span>← → yurishlar · <kbd>Space</kbd> eng kuchlisi</span><Button size="small" onClick={() => setShortcutsOpen(true)} aria-label="Klaviatura tugmalari"><Icon name="CircleHelp" size={14} />Tugmalar</Button></footer>
        </Paper>
      </div>
      <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={openImport}><Icon name="Upload" size={17} /> PGN yoki FEN ochish</MenuItem>
        <MenuItem disabled={disabled} onClick={() => { setMenuAnchor(null); void download(); }}><Icon name="Download" size={17} /> PGN yuklab olish</MenuItem>
        <MenuItem disabled={disabled} onClick={() => { setMenuAnchor(null); void copyFen(); }}><Icon name="Copy" size={17} /> FEN’ni nusxalash</MenuItem>
        <MenuItem disabled={disabled} onClick={() => { setMenuAnchor(null); void share(); }}><Icon name="ExternalLink" size={17} /> Pozitsiya havolasi</MenuItem>
        <MenuItem onClick={() => { setMenuAnchor(null); setShortcutsOpen(true); }}><Icon name="CircleHelp" size={17} /> Klaviatura tugmalari</MenuItem>
        <Divider />
        <MenuItem disabled={disabled} onClick={resetBoard}><Icon name="RotateCcw" size={17} /> Yangi doska</MenuItem>
      </Menu>
      <Menu anchorEl={moveAnchor} open={!!moveAnchor} onClose={() => setMoveAnchor(null)}>
        <MenuItem onClick={() => { setMoveAnchor(null); setNoteId(tree.cursor); }}><Icon name="MessageSquare" size={17} /> Izoh va belgi qo‘shish</MenuItem>
        <MenuItem disabled={!inVariation} onClick={() => { setMoveAnchor(null); editTree(promoteVariation(tree, tree.cursor)); }}><Icon name="ArrowUp" size={17} /> Asosiy davomga ko‘tarish</MenuItem>
        <Divider />
        <MenuItem disabled={tree.cursor === "root"} onClick={() => { setMoveAnchor(null); editTree(removeContinuation(tree, tree.cursor)); setNotice("Davom o‘chirildi. Qaytarish uchun ↶ tugmasini bosing."); }}><Icon name="Trash2" size={17} /> Shu yerdan davomni o‘chirish</MenuItem>
      </Menu>
      <AnalysisNoteDialog node={noteId ? tree.nodes[noteId] || null : null} label={noteId && noteId !== "root" && tree.nodes[noteId] ? `${moveLabel(tree, noteId, true)} ${tree.nodes[noteId].san}` : "Boshlang‘ich pozitsiya"} close={() => setNoteId(null)} save={(comment, nag) => { if (noteId) editTree(annotateNode(tree, noteId, comment, nag)); setNoteId(null); }} />
      <Dialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} fullWidth maxWidth="xs"><DialogTitle>Klaviatura tugmalari</DialogTitle><DialogContent><dl className="analysis-shortcuts">{[["← / →", "Oldingi / keyingi yurish"], ["Home / End", "Davom boshi / oxiri"], ["Space", "Engine’ning eng kuchli yurishi"], ["F", "Doskani aylantirish"], ["L", "Stockfish’ni yoqish / o‘chirish"], ["I", "PGN yoki FEN ochish"], ["Z", "Diqqat rejimi"], ["Ctrl / ⌘ + Z", "Amalni bekor qilish"], ["Ctrl / ⌘ + Shift + Z", "Amalni qaytarish"]].map(([key, text]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{text}</dd></div>)}</dl></DialogContent><DialogActions><Button onClick={() => setShortcutsOpen(false)}>Yopish</Button></DialogActions></Dialog>
      <AnalysisImportDialog open={toolsOpen} close={() => { setToolsOpen(false); setError(""); }} pgn={input} setPgn={setInput} fen={fenInput} setFen={setFenInput} busy={importing} error={error}
        onFile={(file) => { void openFile(file); }} onPgn={() => { importVersion.current += 1; void importPgn(input); }} onFen={loadFen} />
      <EngineSettingsPopover anchor={settingsAnchor} close={() => setSettingsAnchor(null)} settings={engineSettings} onChange={updateEngineSettings} maxThreads={maxThreads} />
    </div>
  );
}

function AnalysisAction({ label, ariaLabel, icon, disabled, active, onClick }: {
  label: string; ariaLabel?: string; icon: string; disabled?: boolean; active?: boolean; onClick: () => void;
}) {
  return <Tooltip title={label}><span><IconButton aria-label={ariaLabel || label} disabled={disabled} color={active ? "primary" : "default"} onClick={onClick}><Icon name={icon} size={20} /></IconButton></span></Tooltip>;
}
