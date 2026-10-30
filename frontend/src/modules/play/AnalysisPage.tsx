import { AnalysisSkeleton } from "./PlaySkeletons";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Alert,
  Button,
  TextField,
  IconButton,
  InputAdornment,
  Snackbar,
  Paper,
  ButtonBase,
} from "@mui/material";
import { Chess } from "chess.js";
import { PageIntro, ErrorMessage, Pill } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import Board from "../../shared/Board";
import { api } from "../../shared/api";
import { useSession } from "../../app/Session";
import {
  analysisPgn,
  analysisVariation,
  movePrefix,
  normalizeFen,
  replayFen,
  replayIndex,
  scoreText,
} from "./chess-utils";
import type { AnalysisLine, Game } from "./types";
import { usePageTitle } from "../../shared/usePageTitle";
import { analysisLink } from "../../shared/training";
import type { MasterGame } from "../archive/types";
import { dateLabel } from "../archive/UzbekistanPage";

interface AnalysisSource {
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
interface AnalysisSnapshot {
  start: string;
  moves: string[];
  san: string[];
  index: number;
  source: AnalysisSource | null;
}

export default function AnalysisPage() {
  const [params] = useSearchParams();
  const gameId = params.get("game"),
    masterId = params.get("master"),
    linkedFen = params.get("fen"),
    linkedPly = params.get("ply");
  const [loadingSource, setLoadingSource] = useState(!!(gameId || masterId));
  const [sourceError, setSourceError] = useState(false);
  const [sourceRevision, setSourceRevision] = useState(0);
  const analysisRequest = useRef<AbortController | null>(null);
  const importRequest = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importVersion = useRef(0);
  const { ensureUser } = useSession();
  const [start, setStart] = useState(new Chess().fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [san, setSan] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [fenInput, setFenInput] = useState("");
  const [engineResult, setEngineResult] = useState<{
    fen: string;
    lines: AnalysisLine[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(!masterId);
  const [source, setSource] = useState<AnalysisSource | null>(null);
  const [savedLine, setSavedLine] = useState<AnalysisSnapshot | null>(null);
  const moveList = useRef<HTMLDivElement>(null);
  const activeMove = useRef<HTMLButtonElement>(null);
  const fen = replayFen(start, moves, index);
  const lines = engineResult?.fen === fen ? engineResult.lines : [];
  const position = new Chess(fen);
  usePageTitle(
    source ? `${source.white} — ${source.black}: tahlil` : "Tahlil doskasi",
  );
  useEffect(() => {
    setStart(new Chess().fen());
    setMoves([]);
    setSan([]);
    setIndex(0);
    setSource(null);
    setToolsOpen(!masterId);
    setSavedLine(null);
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
          setStart(normalizeFen(linkedFen));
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
        setStart(data.start_fen);
        setMoves(data.moves);
        setSan(data.san);
        setIndex(replayIndex(linkedPly, data.moves.length));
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
  }, [fen]);
  useEffect(() => {
    const list = moveList.current,
      active = activeMove.current;
    if (!list) return;
    if (!active) {
      if (index === 0) list.scrollTop = 0;
      return;
    }
    let disposed = false;
    const reveal = () => {
      if (disposed) return;
      const listRect = list.getBoundingClientRect(),
        activeRect = active.getBoundingClientRect();
      if (activeRect.top < listRect.top)
        list.scrollTop -= listRect.top - activeRect.top + 5;
      else if (activeRect.bottom > listRect.bottom)
        list.scrollTop += activeRect.bottom - listRect.bottom + 5;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    void document.fonts.ready.then(reveal);
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [index, moves]);
  useEffect(
    () => () => {
      analysisRequest.current?.abort();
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
          "input, textarea, select, button, a, [contenteditable=true], [role=button], [role=dialog], [role=menu]",
        )
      )
        return;
      if (event.key === "ArrowLeft") {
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
  const rememberLine = () => {
    if (!savedLine) setSavedLine({ start, moves, san, index, source });
  };
  const restoreLine = () => {
    if (!savedLine) return;
    setStart(savedLine.start);
    setMoves(savedLine.moves);
    setSan(savedLine.san);
    setIndex(savedLine.index);
    setSource(savedLine.source);
    setSavedLine(null);
    setError("");
    setNotice("");
  };
  const move = (uci: string) => {
    if (moves[index] === uci) {
      setIndex(index + 1);
      setNotice("");
      return;
    }
    try {
      const next = analysisVariation(start, moves, index, [uci]);
      if (index < moves.length || source) rememberLine();
      setMoves(next.moves);
      setSan(next.san);
      setIndex(index + 1);
      setNotice("");
      setError("");
      setSource((value) =>
        value ? { ...value, headers: { ...value.headers, Result: "*" } } : null,
      );
    } catch {
      setError(
        "Variantni davom ettirib bo‘lmadi. Yurish va pozitsiyani tekshiring.",
      );
    }
  };
  const previewLine = (line: AnalysisLine) => {
    if (engineResult?.fen !== fen || busy || importing || loadingSource) return;
    try {
      const next = analysisVariation(start, moves, index, line.moves);
      rememberLine();
      setMoves(next.moves);
      setSan(next.san);
      setIndex(index + 1);
      setSource((value) =>
        value ? { ...value, headers: { ...value.headers, Result: "*" } } : null,
      );
      setError("");
      setNotice("");
    } catch {
      setError(
        "Stockfish variantini ochib bo‘lmadi. Vaziyatni qayta tahlil qiling.",
      );
    }
  };
  const analyze = async () => {
    const controller = new AbortController();
    analysisRequest.current?.abort();
    analysisRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      await ensureUser();
      if (controller.signal.aborted) return;
      const data = await api<{ lines: AnalysisLine[] }>("/analysis/", {
        method: "POST",
        body: JSON.stringify({ fen }),
        signal: controller.signal,
      });
      if (!controller.signal.aborted)
        setEngineResult({ fen, lines: data.lines });
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (analysisRequest.current === controller) {
        analysisRequest.current = null;
        setBusy(false);
      }
    }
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
      setStart(data.start_fen);
      setMoves(data.moves);
      setSan(data.san);
      setIndex(0);
      setSource({
        white: data.headers.White || "Oq",
        black: data.headers.Black || "Qora",
        headers: data.headers,
      });
      setSavedLine(null);
      setFenInput(data.start_fen);
      setSourceError(false);
      setError("");
      setNotice(`PGN ochildi · ${data.moves.length} yarim yurish.`);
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
      setStart(normalizeFen(fenInput));
      setMoves([]);
      setSan([]);
      setIndex(0);
      setSource(null);
      setSavedLine(null);
      setSourceError(false);
      setError("");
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
        "FEN’ni nusxalab bo‘lmadi. Maydondagi matnni belgilab nusxalang.",
      );
    }
  };
  const download = () => {
    try {
      const text = analysisPgn(start, moves, {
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
      setNotice("Partiya PGN fayli sifatida saqlandi.");
    } catch {
      setError("PGN faylini tayyorlab bo‘lmadi. Pozitsiyani qayta oching.");
    }
  };
  if (loadingSource) return <AnalysisSkeleton master={!!masterId} />;
  return (
    <>
      <PageIntro
        eyebrow="TAHLIL"
        title={source?.master?.details.title || "Tahlil doskasi"}
        description={
          source?.master
            ? `${source.master.event_title} · ${source.master.date ? dateLabel(source.master.date) : source.master.year}`
            : "Partiyangizni oching, variantlar sinang va Stockfish bilan tekshiring."
        }
        action={
          masterId && (
            <Button component={Link} to="/master-games" color="inherit">
              <Icon name="ArrowLeft" size={16} /> Mashhur partiyalar
            </Button>
          )
        }
      />
      <ErrorMessage
        message={error}
        onRetry={
          sourceError
            ? () => setSourceRevision((value) => value + 1)
            : undefined
        }
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={4500}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setNotice("");
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity="success" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      </Snackbar>
      <div className="training-layout">
        <div className="analysis-board">
          {source && (
            <div className="analysis-players">
              <strong>
                {source.white} — {source.black}
              </strong>
              {source.source_url && (
                <a href={source.source_url} target="_blank" rel="noreferrer">
                  Manba
                  <Icon name="ExternalLink" size={13} />
                </a>
              )}
            </div>
          )}
          <div className="analysis-position-bar">
            <span>
              <span
                className={position.turn() === "w" ? "white-dot" : "black-dot"}
              />
              {position.turn() === "w" ? "Oq" : "Qora"} yuradi
              {savedLine && <strong>Variant</strong>}
            </span>
            {savedLine && (
              <Button
                size="small"
                onClick={restoreLine}
                disabled={loadingSource || importing}
              >
                <Icon name="RotateCcw" size={15} />
                Asosiy davomga qaytish
              </Button>
            )}
          </div>
          {
            <Board
              fen={fen}
              lastMove={moves[index - 1]}
              disabled={importing}
              onMove={move}
              orientation={flipped ? "black" : "white"}
            />
          }
          <div className="replay-controls analysis-replay-controls">
            <IconButton
              aria-label="Boshiga"
              disabled={index === 0 || loadingSource || importing}
              onClick={() => setIndex(0)}
            >
              <Icon name="ChevronsLeft" size={18} />
            </IconButton>
            <IconButton
              aria-label="Oldingi yurish"
              disabled={index === 0 || loadingSource || importing}
              onClick={() => setIndex(Math.max(0, index - 1))}
            >
              <Icon name="ChevronLeft" />
            </IconButton>
            <span aria-live="polite" aria-label="Yurish raqami">
              {index} / {moves.length}
            </span>
            <IconButton
              aria-label="Keyingi yurish"
              disabled={index === moves.length || loadingSource || importing}
              onClick={() => setIndex(Math.min(moves.length, index + 1))}
            >
              <Icon name="ChevronRight" />
            </IconButton>
            <IconButton
              aria-label="Oxiriga"
              disabled={index === moves.length || loadingSource || importing}
              onClick={() => setIndex(moves.length)}
            >
              <Icon name="ChevronsRight" size={18} />
            </IconButton>
            <IconButton
              aria-label="Doskani aylantirish"
              onClick={() => setFlipped((x) => !x)}
            >
              <Icon name="Shuffle" size={18} />
            </IconButton>
          </div>
          <TextField
            className="analysis-current-fen"
            label="Joriy FEN"
            value={loadingSource ? "" : fen}
            fullWidth
            size="small"
            disabled={loadingSource || importing}
            slotProps={{
              input: {
                readOnly: true,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="FEN’ni nusxalash"
                      edge="end"
                      onClick={copyFen}
                      disabled={loadingSource || importing}
                    >
                      <Icon name="Copy" size={16} />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            onFocus={(event) => event.target.select()}
          />
          <div className="analysis-tools">
            <Button
              variant="outlined"
              onClick={share}
              disabled={loadingSource || importing}
            >
              <Icon name="Copy" size={16} />
              Pozitsiya havolasi
            </Button>
            <Button
              variant="outlined"
              onClick={download}
              disabled={loadingSource || importing}
            >
              <Icon name="Download" size={16} />
              PGN yuklab olish
            </Button>
          </div>
          <p className="analysis-keyboard muted">
            ← →: yurishlar · Home / End: boshi va oxiri
          </p>
        </div>
        <aside className="analysis-sidebar">
          {source?.master && (
            <Paper component="section" className="panel master-study-note">
              <h2>Partiya haqida</h2>
              {source.master.study_slug && (
                <Button
                  component={Link}
                  to={`/studies/${source.master.study_slug}`}
                  variant="contained"
                >
                  <Icon name="Target" size={16} /> Ustaning yurishini toping
                </Button>
              )}
              <p>{source.master.summary}</p>
              {source.master.details.media_note && (
                <p className="master-card-media">
                  {source.master.details.media_note}
                </p>
              )}
              {source.master.details.question && (
                <div className="master-study-question">
                  <strong>DOSKADA O‘YLAB KO‘RING</strong>
                  <p>{source.master.details.question}</p>
                </div>
              )}
              {source.master.details.focus_ply !== undefined && (
                <Button
                  variant="outlined"
                  size="small"
                  disabled={loadingSource || importing}
                  onClick={() => {
                    if (savedLine) restoreLine();
                    setIndex(source.master!.details.focus_ply!);
                  }}
                >
                  <Icon name="Focus" size={16} />{" "}
                  {Math.floor(source.master.details.focus_ply / 2) + 1}-yurish
                  oldiga o‘tish
                </Button>
              )}
              <div className="master-study-links">
                {source.master.players.map((p) => (
                  <Link key={p.slug} to={`/uzbekistan/players/${p.slug}`}>
                    {p.name} <Icon name="ArrowUpRight" size={12} />
                  </Link>
                ))}
                {source.master.event_slug && (
                  <Link to={`/uzbekistan/events/${source.master.event_slug}`}>
                    Musobaqa natijalari <Icon name="ArrowRight" size={12} />
                  </Link>
                )}
              </div>
              <details>
                <summary>Manbalar va partiya yozuvi</summary>
                <a href={source.source_url} target="_blank" rel="noreferrer">
                  {source.master.details.source_label || "Partiya manbasi"}
                  <Icon name="ExternalLink" size={13} />
                </a>
                {source.master.details.context_sources?.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.title}
                    <Icon name="ExternalLink" size={13} />
                  </a>
                ))}
                {source.master.details.source_note && (
                  <p>{source.master.details.source_note}</p>
                )}
                <p className="master-study-source-meta">
                  Yurishlar — havoladagi partiya yozuvidan. O‘quv savoli va
                  qisqa izoh — Rokirovka.
                </p>
              </details>
            </Paper>
          )}
          <Paper component="section" className="panel">
            <div className="engine-heading">
              <Icon name="Focus" />
              <strong>Stockfish</strong>
              <Pill>Pozitsiya tahlili</Pill>
            </div>
            <Button
              variant="contained"
              fullWidth
              onClick={analyze}
              disabled={
                busy || importing || loadingSource || position.isGameOver()
              }
            >
              {busy ? "Hisoblanmoqda…" : "Vaziyatni tahlil qilish"}
              <Icon name="Focus" size={17} />
            </Button>
            {position.isGameOver() && (
              <Alert severity="info" sx={{ mt: 2 }}>
                Vaziyat yakunlangan:{" "}
                {position.isCheckmate()
                  ? "mot"
                  : position.isStalemate()
                    ? "pat, durang"
                    : "durang"}
                .
              </Alert>
            )}
            {lines.length > 0 && (
              <div className="engine-lines">
                {lines.map((line, i) => (
                  <ButtonBase
                    type="button"
                    key={i}
                    onClick={() => previewLine(line)}
                    disabled={
                      busy || importing || loadingSource || !line.moves.length
                    }
                    aria-label={`Stockfish ${i + 1}-variantini doskada ko‘rish`}
                  >
                    <strong>{scoreText(line.cp, line.mate)}</strong>
                    <span>
                      {line.san.join(" ")}
                      <small>Chuqurlik: {line.depth} · Doskada ko‘rish</small>
                    </span>
                    <Icon name="ChevronRight" size={15} />
                  </ButtonBase>
                ))}
              </div>
            )}
            <small className="muted">
              Baho oq nuqtai nazaridan. Avval o‘zingiz variant tanlab, keyin
              tahlil bilan solishtiring.
            </small>
          </Paper>
          <Paper component="section" className="panel">
            <span className="overline">
              {savedLine ? "VARIANT YURISHLARI" : "PARTIYA YURISHLARI"}
            </span>
            <div
              className="analysis-moves"
              ref={moveList}
              role="region"
              aria-label="Partiya yurishlari"
              tabIndex={0}
            >
              {san.length ? (
                san.map((m, i) => (
                  <ButtonBase
                    key={i}
                    ref={index === i + 1 ? activeMove : undefined}
                    onClick={() => setIndex(i + 1)}
                    className={index === i + 1 ? "active" : ""}
                    aria-current={index === i + 1 ? "step" : undefined}
                    disabled={loadingSource || importing}
                  >
                    {movePrefix(start, i)}
                    {m}
                  </ButtonBase>
                ))
              ) : (
                <p className="muted">Doskada yuring yoki PGN yuklang.</p>
              )}
            </div>
          </Paper>
          <Paper
            component="details"
            className="panel analysis-import-panel"
            open={toolsOpen}
            onToggle={(event) => setToolsOpen(event.currentTarget.open)}
          >
            <summary>
              <span>
                <Icon name="Upload" size={16} /> PGN yoki FEN ochish
              </span>
              <Icon name="ChevronDown" size={16} />
            </summary>
            <div className="import-panel">
              <input
                ref={fileInput}
                type="file"
                accept=".pgn,application/x-chess-pgn,text/plain"
                hidden
                aria-label="PGN fayli"
                onChange={(event) => {
                  void openFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <Button
                fullWidth
                variant="outlined"
                disabled={importing || loadingSource}
                onClick={() => fileInput.current?.click()}
              >
                <Icon name="Upload" size={16} />
                {importing ? "Ochilmoqda…" : "PGN faylini tanlash"}
              </Button>
              <TextField
                label="PGN matni"
                multiline
                minRows={3}
                maxRows={8}
                fullWidth
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={'[White "Oq"]\n[Black "Qora"]\n\n1. e4 e5 2. Nf3'}
              />
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  importVersion.current += 1;
                  void importPgn(input);
                }}
                disabled={!input.trim() || importing || loadingSource}
              >
                PGN ochish
                <Icon name="Upload" size={16} />
              </Button>
              <TextField
                label="FEN pozitsiyasi"
                fullWidth
                size="small"
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
              />
              <Button
                fullWidth
                onClick={loadFen}
                disabled={!fenInput.trim() || importing || loadingSource}
              >
                Pozitsiyani ochish
              </Button>
              <Button
                fullWidth
                color="inherit"
                disabled={importing || loadingSource}
                onClick={() => {
                  setStart(new Chess().fen());
                  setMoves([]);
                  setSan([]);
                  setIndex(0);
                  setSource(null);
                  setSavedLine(null);
                  setSourceError(false);
                  setError("");
                  setFenInput("");
                  setNotice("");
                }}
              >
                Yangi doska
              </Button>
            </div>
          </Paper>
        </aside>
      </div>
    </>
  );
}
