import { AnalysisSkeleton } from "./PlaySkeletons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Alert,
  Button,
  IconButton,
  Snackbar,
  Paper,
  ButtonBase,
  Switch, Tooltip, Menu, MenuItem, Divider, Tabs, Tab, LinearProgress,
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
import type { MasterGame } from "../archive/types";
import { AnalysisMoveList } from "./AnalysisMoveList";
import { AnalysisImportDialog } from "./AnalysisImportDialog";
import { AnalysisSourceNote } from "./AnalysisSourceNote";
import { evaluationHeight } from "./analysis-model";
import { useAnalysisSize } from "./useAnalysisSize";
import { BrowserStockfish } from "./engine/client";
import { EngineSettingsPopover } from "./engine/EngineSettingsPopover";
import { engineCacheKey, normalizeEngineSettings, readEngineSettings, type EngineSettings } from "./engine/settings";
import { addContinuation, branchCount, createTree, mainPath, selectedPath, selectNode, treeFromMoves, treeFromPgn, treePgn } from "./variation-tree";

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
  const [params] = useSearchParams();
  const gameId = params.get("game"),
    masterId = params.get("master"),
    linkedFen = params.get("fen"),
    linkedPly = params.get("ply");
  const [loadingSource, setLoadingSource] = useState(!!(gameId || masterId));
  const workspace = useAnalysisSize(!loadingSource);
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
  const [engineExpanded, setEngineExpanded] = useState(false);
  const [engineRevision, setEngineRevision] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [panelTab, setPanelTab] = useState("moves");
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const engineCache = useRef(new Map<string, AnalysisLine[]>());
  const [source, setSource] = useState<AnalysisSource | null>(null);
  const fen = tree.nodes[tree.cursor].fen;
  const analysisKey = engineCacheKey(fen, engineSettings);
  const lines = engineEnabled && engineResult?.fen === fen && engineResult.key === analysisKey ? engineResult.lines : [];
  const position = new Chess(fen);
  usePageTitle(
    source ? `${source.white} — ${source.black}: tahlil` : "Tahlil doskasi",
  );
  useEffect(() => {
    setTree(createTree());
    setSource(null);
    setToolsOpen(false);
    setPlaying(false);
    setPanelTab("moves");
    setError("");
    setNotice("");
    setFenInput(linkedFen || "");
    importRequest.current?.abort();
    importVersion.current += 1;
    setImporting(false);
    setSourceError(false);
    setLoadingSource(!!(gameId || masterId));
    if (!gameId && !masterId) {
      if (linkedFen) {
        try {
          setTree(createTree(normalizeFen(linkedFen)));
        } catch {
          setError("Havoladagi FEN noto‘g‘ri. To‘g‘ri pozitsiyani kiriting.");
        }
      }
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
          setError(
            "Faol partiyaga tahlil yordami berilmaydi. Partiyani yakunlagach qayting.",
          );
          return;
        }
        setTree(treeFromMoves(data.start_fen, data.moves, replayIndex(linkedPly, data.moves.length)));
        setSource({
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
  }, [gameId, masterId, linkedFen, linkedPly, sourceRevision]);
  useEffect(() => {
    analysisRequest.current?.abort();
    analysisRequest.current = null;
    setBusy(false);
    if (!engineEnabled || loadingSource || importing || sourceError || new Chess(fen).isGameOver()) return;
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
          setError((e as Error).message);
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
  }, [fen, analysisKey, engineEnabled, loadingSource, importing, sourceError, engineRevision]);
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
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        target?.closest(
          "input, textarea, select, .chessboard, [contenteditable=true], [role=dialog], [role=menu]",
        )
      )
        return;
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) setPlaying(false);
      if (event.key.toLowerCase() === "f") { event.preventDefault(); setFlipped((value) => !value); }
      else if (event.key.toLowerCase() === "l") { event.preventDefault(); setEngineEnabled((value) => !value); }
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
  }, [moves.length, loadingSource, importing]);
  const move = (uci: string) => {
    setPlaying(false);
    try {
      const next = addContinuation(tree, [uci]);
      setTree(next);
      setNotice("");
      setError("");
      // Exploring a side line does not change the recorded game's result.
      if (mainPath(next).length > main.length) setSource((value) => value ? { ...value, headers: { ...value.headers, Result: "*" } } : null);
    } catch {
      setError(
        "Variantni davom ettirib bo‘lmadi. Yurish va pozitsiyani tekshiring.",
      );
    }
  };
  const previewLine = (line: AnalysisLine) => {
    setPlaying(false);
    setPanelTab("moves");
    if (engineResult?.fen !== fen || engineResult.key !== analysisKey || importing || loadingSource) return;
    try {
      const next = addContinuation(tree, line.moves, true);
      setTree(next);
      if (mainPath(next).length > main.length) setSource((value) => value ? { ...value, headers: { ...value.headers, Result: "*" } } : null);
      setError("");
      setNotice("");
    } catch {
      setError(
        "Stockfish variantini ochib bo‘lmadi. Vaziyatni qayta tahlil qiling.",
      );
    }
  };
  const analyze = () => {
    engineCache.current.delete(analysisKey);
    setEngineEnabled(true);
    setEngineRevision((value) => value + 1);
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
      setTree(imported);
      setSource({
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
      setTree(createTree(normalizeFen(fenInput)));
      setSource(null);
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
    setPlaying(false); setTree(createTree());
    setSource(null); setSourceError(false);
    setError(""); setNotice(""); setFenInput(""); setPanelTab("moves"); setMenuAnchor(null);
  };
  const ended = position.isGameOver();
  const terminal = ended ? position.isCheckmate() ? "Mot" : position.isStalemate() ? "Pat · durang" : "Durang" : "";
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
          {masterId && <Tooltip title="Mashhur partiyalarga qaytish"><IconButton component={Link} to="/master-games" aria-label="Mashhur partiyalarga qaytish"><Icon name="ArrowLeft" size={19} /></IconButton></Tooltip>}
          <div><h1>{source?.master?.details.title || "Tahlil doskasi"}</h1>{source?.master?.event_title && <p>{source.master.event_title}</p>}</div>
        </div>
        <div className="analysis-heading-actions">
          <Button variant="outlined" onClick={openImport} disabled={disabled} aria-label="PGN yoki FEN ochish"><Icon name="Upload" size={16} /><span>PGN / FEN</span></Button>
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
              bestMoves={lines.slice(0, engineSettings.arrows).map((line) => line.moves[0]).filter(Boolean)} />
          </div>

        </section>
        <Paper component="aside" className="analysis-console" aria-label="Tahlil va yurishlar">
          <div className="analysis-console-position">
            {source ? <div className="analysis-matchup">{player("white")}{player("black")}</div> : <div className="analysis-position-label">
              <span className={position.turn() === "w" ? "white-dot" : "black-dot"} />{position.turn() === "w" ? "Oq" : "Qora"} yuradi
              {inVariation && <strong>Variant</strong>}
            </div>}
          </div>
          <section className={"analysis-engine" + (!engineEnabled ? " is-off" : "")} data-expanded={engineExpanded} aria-label="Stockfish tahlili">
            <div className="analysis-engine-heading">
              <span className={"analysis-engine-icon" + (engineEnabled ? " is-on" : "")}><Icon name="Cpu" size={21} /></span>
              <div><strong>Stockfish 19 <small>1MB NNUE</small></strong><span aria-live="polite">{lines.length ? `Chuqurlik ${lines[0].depth}${busy ? " · hisoblanmoqda" : ""}` : busy ? "Engine yuklanmoqda…" : engineEnabled ? ended ? terminal : "Tahlil tayyorlanmoqda" : "Lokal tahlil"}</span></div>
              <Tooltip title="Tahlil sozlamalari"><IconButton size="small" aria-label="Tahlil sozlamalari" onClick={(event) => setSettingsAnchor(event.currentTarget)}><Icon name="Settings2" size={18} /></IconButton></Tooltip>
              {engineEnabled && lines.length > 1 && <Tooltip title={engineExpanded ? "Eng kuchli davomni qoldirish" : "Barcha davomlarni ko‘rsatish"}><IconButton className="analysis-engine-expand" size="small" aria-label="Barcha Stockfish variantlarini ko‘rsatish" aria-expanded={engineExpanded} onClick={() => setEngineExpanded((value) => !value)}><Icon name={engineExpanded ? "ChevronUp" : "ChevronDown"} size={16} /></IconButton></Tooltip>}
              <Switch size="small" checked={engineEnabled} disabled={disabled || sourceError} onChange={(_, value) => { setError(""); setEngineEnabled(value); }} slotProps={{ input: { "aria-label": "Stockfish tahlilini yoqish" } }} />
            </div>
            <div className="analysis-engine-loading">{busy && <LinearProgress aria-label="Stockfish hisoblamoqda" />}</div>
            <div className="analysis-principal-lines">
              {ended ? <div className="analysis-engine-empty"><Icon name={position.isCheckmate() ? "Flag" : "Swords"} size={23} /><strong>{terminal}</strong><p>Bu pozitsiyada davom yo‘q. Boshqa yurishga qayting.</p></div>
                : lines.length ? lines.map((line, i) => <Tooltip key={i} title={line.san.join(" ")} placement="left">
                  <ButtonBase className="analysis-principal-line" onClick={() => previewLine(line)} disabled={disabled || !line.moves.length} aria-label={`Stockfish ${i + 1}-variantini doskada ko‘rish`}>
                    <strong>{scoreText(line.cp, line.mate)}</strong><span>{movePrefix(fen, 0)}{line.san.join(" ")}</span><Icon name="ChevronRight" size={14} />
                  </ButtonBase>
                </Tooltip>) : <div className="analysis-engine-empty"><Icon name={engineEnabled ? "Activity" : "Focus"} size={23} /><strong>{engineEnabled ? "Kuchli davomlar qidirilmoqda" : "Pozitsiyani Stockfish bilan tekshiring"}</strong><p>{engineEnabled ? "Har yurishdan keyin tahlil yangilanadi." : "Tugmani yoqing — baho va kuchli davomlar ko‘rinadi."}</p></div>}
            </div>
            <div className="analysis-engine-caption"><span>Baho oq nuqtai nazaridan</span><Tooltip title="Qayta hisoblash"><span><IconButton size="small" aria-label="Qayta hisoblash" disabled={!engineEnabled || busy || ended || disabled} onClick={analyze}><Icon name="RotateCcw" size={14} /></IconButton></span></Tooltip></div>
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
            {source?.master && <Tab value="about" label="Partiya haqida" id="analysis-about-tab" aria-controls="analysis-about-panel" />}
          </Tabs>
          <div className="analysis-console-content" role="tabpanel" hidden={panelTab !== "moves"} id="analysis-moves-panel" aria-labelledby="analysis-moves-tab">
            {branches > 0 && <div className="analysis-tree-toolbar">
              <span><Icon name="GitBranch" size={14} />{branches} variant</span>
              <Button size="small" disabled={disabled || !inVariation} onClick={() => { setPlaying(false); setTree(selectNode(tree, main[Math.min(index, main.length - 1)])); }}>Asosiy davomga</Button>
            </div>}
            <AnalysisMoveList tree={tree} disabled={disabled} onSelect={(id) => { setPlaying(false); setTree((current) => selectNode(current, id)); }} onImport={openImport} />
          </div>
          {source?.master && <div className="analysis-console-content analysis-about-panel" role="tabpanel" hidden={panelTab !== "about"} id="analysis-about-panel" aria-labelledby="analysis-about-tab">
            <AnalysisSourceNote source={source} disabled={disabled} onSeek={(ply) => {
              setPlaying(false);
              setTree(selectNode(tree, main[Math.max(0, Math.min(main.length - 1, ply))]));
              setPanelTab("moves");
            }} />
          </div>}
          <footer className="analysis-console-footer"><span>← → yurishlar</span><span><kbd>F</kbd> aylantirish · <kbd>L</kbd> Stockfish</span></footer>
        </Paper>
      </div>
      <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={openImport}><Icon name="Upload" size={17} /> PGN yoki FEN ochish</MenuItem>
        <MenuItem disabled={disabled} onClick={() => { setMenuAnchor(null); void download(); }}><Icon name="Download" size={17} /> PGN yuklab olish</MenuItem>
        <MenuItem disabled={disabled} onClick={() => { setMenuAnchor(null); void copyFen(); }}><Icon name="Copy" size={17} /> FEN’ni nusxalash</MenuItem>
        <MenuItem disabled={disabled} onClick={() => { setMenuAnchor(null); void share(); }}><Icon name="ExternalLink" size={17} /> Pozitsiya havolasi</MenuItem>
        <Divider />
        <MenuItem disabled={disabled} onClick={resetBoard}><Icon name="RotateCcw" size={17} /> Yangi doska</MenuItem>
      </Menu>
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
