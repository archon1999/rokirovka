import { WorkspaceSkeleton, RaceWorkspaceSkeleton } from "../play/PlaySkeletons";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import {
  Button,
  ButtonBase,
  Collapse,
  Paper,
  IconButton,
  Tooltip,
} from "@mui/material";
import { Chess } from "chess.js";
import { ErrorMessage } from "../../shared/ui";
import { useToast } from "../../app/providers/Toast";
import { Icon } from "../../shared/Icon";
import { FocusHeader } from "../../shared/FocusHeader";
import { useResource } from "../../shared/useResource";
import { useSession } from "../../app/Session";
import { api, post } from "../../shared/api";
import Board from "../../shared/Board";
import type { Run, TrainingResult } from "../../shared/types";
import { usePageTitle } from "../../shared/usePageTitle";
import { analysisLink, trainingName } from "../../shared/training";
import { autoAdvanceDelay } from "./auto-advance";
import { playRetry, startRetry, type Retry } from "./retry";
import { RaceClock } from "./RaceTrack";
import { TrainingResults } from "./TrainingResults";

export function TrainingSession({
  id,
  onRestart,
  embedded = false,
  standings,
}: {
  id: string;
  onRestart: (mode: string) => void | Promise<void>;
  embedded?: boolean;
  standings?: ReactNode | ((run: Run) => ReactNode);
}) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const { data, loading, error, reload } = useResource<Run>(
    `/training/runs/${id}/`,
  );
  const [run, setRun] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [moveError, setMoveError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [startsIn, setStartsIn] = useState(3);
  const [step, setStep] = useState<number | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [attempt, setAttempt] = useState<Retry | null>(null);
  const boardPane = useRef<HTMLDivElement>(null);
  const { refresh } = useSession();
  const notify = useToast();
  useEffect(() => {
    if (moveError) notify(moveError);
  }, [moveError, notify]);
  const expired = useRef(false);
  const requestPending = useRef(false);
  const timed = run?.mode === "storm" || run?.mode === "race";
  const reviewId = params.get("review");
  const reviewed = run?.finished ? run.results?.find((result) => String(result.puzzle_id) === reviewId) : undefined;
  const errorsOnly = params.get("mistakes") === "1" && !!run?.results?.some((result) => !result.solved);
  usePageTitle(run ? trainingName(run.mode) : undefined);

  useEffect(() => {
    setAttempt(null);
    setStep(reviewed ? 0 : null);
    setShowSolution(!!reviewed);
  }, [reviewed?.puzzle_id]);

  useEffect(() => {
    setRun(data);
    setAttempt(null);
    setStep(null);
    setShowSolution(false);
    expired.current = false;
  }, [data]);

  useEffect(() => {
    if (!run?.expires_at || run.finished) return;
    const offset = new Date(run.server_now).getTime() - Date.now();
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.ceil(
          (new Date(run.expires_at!).getTime() - Date.now() - offset) / 1000,
        ),
      );
      setRemaining(seconds);
      if (seconds === 0 && !expired.current) {
        expired.current = true;
        api<Run>(`/training/runs/${id}/`)
          .then(setRun)
          .catch((e) => setMoveError(e.message));
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [run?.expires_at, run?.finished, id]);

  useEffect(() => {
    if (!run?.starts_at || run.puzzle || run.finished) return;
    const delay = Math.max(
      0,
      new Date(run.starts_at).getTime() - new Date(run.server_now).getTime(),
    );
    const controller = new AbortController();
    const began = Date.now();
    const countdown = () => setStartsIn(Math.max(0, Math.ceil((delay - (Date.now() - began)) / 1000)));
    countdown();
    const interval = window.setInterval(countdown, 100);
    const timer = window.setTimeout(
      () =>
        api<Run>(`/training/runs/${id}/`, { signal: controller.signal })
          .then(setRun)
          .catch((e) => {
            if (!controller.signal.aborted) setMoveError(e.message);
          }),
      delay + 80,
    );
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      controller.abort();
    };
  }, [run?.starts_at, run?.puzzle, run?.finished, id]);

  const action = useCallback(
    async (path: string, body: unknown = {}) => {
      if (requestPending.current) return;
      requestPending.current = true;
      setBusy(true);
      setMoveError("");
      try {
        const updated = await post<Run>(`/training/runs/${id}/${path}/`, body);
        setRun(updated);
        setAttempt(null);
        setStep(null);
        setShowSolution(path === "reveal" && !!updated.solution && !updated.expires_at);
        // Timed runs must not wait on an unrelated profile request per puzzle.
        if (
          updated.finished ||
          (updated.puzzle_done &&
            updated.mode !== "storm" &&
            updated.mode !== "race")
        )
          void refresh().catch(() => undefined);
      } catch (e) {
        setMoveError((e as Error).message);
      } finally {
        requestPending.current = false;
        setBusy(false);
      }
    },
    [id, refresh],
  );

  const nextDelay = autoAdvanceDelay(run, showSolution);
  const clockExpired = !!run?.expires_at && remaining === 0;
  useEffect(() => {
    if (nextDelay === null || busy || moveError || clockExpired) return;
    const timer = window.setTimeout(() => void action("next"), nextDelay);
    return () => clearTimeout(timer);
  }, [nextDelay, run?.position, busy, moveError, clockExpired, action]);

  const stop = async () => {
    if (requestPending.current) return;
    requestPending.current = true;
    setBusy(true);
    setMoveError("");
    try {
      setRun(await api<Run>(`/training/runs/${id}/`, { method: "DELETE" }));
      setAttempt(null);
      await refresh();
    } catch (e) {
      setMoveError((e as Error).message);
    } finally {
      requestPending.current = false;
      setBusy(false);
    }
  };

  const restart = async () => {
    if (!run || requestPending.current) return;
    requestPending.current = true;
    setBusy(true);
    setMoveError("");
    try {
      await onRestart(run.mode);
    } catch (e) {
      setMoveError((e as Error).message);
    } finally {
      requestPending.current = false;
      setBusy(false);
    }
  };

  const fallbackHeader = !embedded && (
    <FocusHeader
      title="Masala yechish"
      backTo="/puzzles"
      backLabel="Barcha mashqlar"
    />
  );
  if (loading || (data && !run))
    return (
      <>
        {fallbackHeader}
        {embedded ? <RaceWorkspaceSkeleton /> : <WorkspaceSkeleton header={false} />}
      </>
    );
  if (error || !run)
    return (
      <>
        {fallbackHeader}
        <ErrorMessage message={error || "Mashq topilmadi."} onRetry={reload} />
      </>
    );

  const solution = reviewed?.solution || run.solution;
  const retry = attempt && attempt.solution === solution ? attempt : null;
  const canReview = solution && (!timed || run.finished);
  const retryPuzzle = () => {
    if (!solution || !canReview || busy) return;
    setAttempt(startRetry(solution));
    setStep(null);
    setShowSolution(false);
    boardPane.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  };
  const position = reviewed?.position || run.position;
  const color = reviewed ? reviewed.solution.fen.split(" ")[1] === "b" ? "black" : "white" : run.puzzle?.color;
  const selectResult = (result: TrainingResult) => {
    setStep(0);
    setShowSolution(true);
    const next = new URLSearchParams(params);
    next.set("review", String(result.puzzle_id));
    setParams(next);
    if (window.matchMedia("(max-width: 800px)").matches) {
      boardPane.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  };
  const filterResults = (errors: boolean) => {
    const next = new URLSearchParams(params);
    if (errors) {
      next.set("mistakes", "1");
      const first = run.results?.find((result) => !result.solved);
      const selected = reviewed || run.results?.find((result) => result.puzzle_id === run.puzzle?.id);
      if (first && (!selected || selected.solved)) next.set("review", String(first.puzzle_id));
    } else next.delete("mistakes");
    setParams(next, { replace: true });
  };
  let fen = retry?.fen || reviewed?.solution.fen || run.puzzle?.fen;
  if (step !== null && solution) {
    const board = new Chess(solution.fen);
    for (const move of solution.moves.slice(0, step))
      board.move({
        from: move.slice(0, 2),
        to: move.slice(2, 4),
        promotion: move[4],
      });
    fen = board.fen();
  }
  const seconds =
    remaining ??
    (run.expires_at
      ? Math.max(
          0,
          Math.ceil(
            (new Date(run.expires_at).getTime() -
              new Date(run.server_now).getTime()) /
              1000,
          ),
        )
      : 0);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const continuing =
    nextDelay !== null && !moveError && !run.finished && !clockExpired;
  const waiting = !run.puzzle && !run.finished;
  const status = run.finished
    ? "Mashq yakunlandi"
    : waiting
      ? "Boshlanishini kuting"
      : run.puzzle_done
        ? run.correct === false
          ? run.mode === "storm"
            ? "Xato · −10 soniya"
            : "Bu safar topilmadi"
          : "To‘g‘ri!"
        : run.correct
          ? "Yaxshi, davomni toping"
          : "Eng kuchli davomni toping";

  return (
    <>
      {!embedded && (
        <FocusHeader
          title={trainingName(run.mode)}
          backTo="/puzzles"
          backLabel="Barcha mashqlar"
        >
          {!run.finished && (
            <Button size="small" color="inherit" onClick={stop} disabled={busy}>
              Yakunlash
            </Button>
          )}
        </FocusHeader>
      )}
      <div className={"focus-layout puzzle-focus-layout" + (run.mode === "race" ? " race-focus-layout" : "")}>
        <div className="training-board-wrap" ref={boardPane}>
          <div className="board-players focus-board-meta">
            <span>
              <span
                className={
                  color === "black" ? "black-dot" : "white-dot"
                }
              />
              {retry ? retry.solved ? "Qayta yechildi" : `${color === "black" ? "Qora" : "Oq"} yuradi`
                : run.finished ? "Mashq yakunlandi" : waiting ? "Startga tayyorlaning" : run.puzzle_done ? run.correct === false ? "Urinish yakunlandi" : "Masala yechildi" : `${color === "black" ? "Qora" : "Oq"} yuradi`}
            </span>
            <span className="puzzle-position">Vaziyat #{position}</span>
            {run.expires_at && !run.finished && !waiting && (
              <span
                className={
                  "focus-mobile-clock" + (seconds <= 20 ? " time-low" : "")
                }
                role="timer"
                aria-label="Qolgan vaqt"
              >
                {clock}
              </span>
            )}
          </div>
          {!fen && waiting && (
            <Paper className="race-countdown">
              <span className="race-countdown-number" key={startsIn}>{startsIn || "Start!"}</span>
              <h2>{startsIn ? "Tayyorlaning" : "Poyga boshlandi"}</h2>
              <p>Barcha ishtirokchilar bir vaqtda boshlaydi.</p>
            </Paper>
          )}
          {fen && (
            <Board
              key={`${run.id}-${reviewed?.puzzle_id || run.puzzle?.id}-${!!retry}`}
              fen={fen}
              lastMove={
                retry ? retry.lastMove : step !== null ? solution?.moves[step - 1] : reviewed ? undefined : run.last_move
              }
              orientation={color}
              disabled={busy || (retry ? retry.solved : run.puzzle_done || run.finished || waiting || clockExpired)}
              onMove={retry
                ? async (uci) => setAttempt(playRetry(retry, uci))
                : (uci) => action("move", { move: uci })}
            />
          )}
          {!run.finished && <div className="focus-board-hint">
            Donani suring yoki ikki katakni bosing
          </div>}
        </div>
        <Paper
          component="aside"
          className={"focus-panel puzzle-controls" + (run.mode === "race" ? " race-controls" : "") + (run.finished ? " is-finished" : "")}
          aria-label="Mashq boshqaruvi"
          aria-busy={busy}
        >
          {retry ? (
            <div className="puzzle-retry">
              <strong>Reytingsiz mashq</strong>
              <div role="status" className={"focus-feedback" + (retry.solved ? " is-correct" : retry.wrong ? " is-wrong" : "")}>
                {(retry.solved || retry.wrong) && <Icon name={retry.solved ? "Check" : "X"} size={18} />}
                {retry.solved ? "To‘g‘ri yechdingiz!" : retry.wrong ? "Boshqa yurishni sinang" : retry.ply ? "To‘g‘ri, davomni toping" : "Eng kuchli davomni toping"}
              </div>
              {retry.solved && !run.finished && (
                <Button fullWidth variant="contained" disabled={busy} onClick={() => action("next")}>
                  Keyingi masala <Icon name="ArrowRight" size={17} />
                </Button>
              )}
              {retry.solved && <Button fullWidth disabled={busy} onClick={retryPuzzle}><Icon name="RotateCcw" size={16} /> Qayta yechish</Button>}
              <Button fullWidth disabled={busy} onClick={() => { setAttempt(null); setStep(0); setShowSolution(true); }}>
                <Icon name="BookOpen" size={16} /> Yechimni ko‘rish
              </Button>
              <Button fullWidth disabled={busy} color="inherit" onClick={() => setAttempt(null)}>
                <Icon name="ArrowLeft" size={16} /> {run.finished ? "Natijalarga qaytish" : "Mashqqa qaytish"}
              </Button>
            </div>
          ) : <>
          {run.mode === "race" ? <RaceClock seconds={seconds} finished={run.finished} waiting={waiting} /> : !run.finished && <div className="focus-primary-stat">
            <span>
              {run.expires_at && !run.finished
                ? "Qolgan vaqt"
                : "Yechilgan masala"}
            </span>
            <strong
              role={run.expires_at && !run.finished ? "timer" : undefined}
              aria-label={
                run.expires_at && !run.finished ? "Qolgan vaqt" : undefined
              }
              className={
                run.expires_at && !run.finished && seconds <= 20
                  ? "time-low"
                  : ""
              }
            >
              {run.expires_at && !run.finished ? clock : run.score}
            </strong>
          </div>}
          {run.mode === "race" && (typeof standings === "function" ? standings(run) : standings)}
          <div className="focus-stats">
            <div>
              <strong>{run.score}</strong>
              <span>To‘g‘ri</span>
            </div>
            <div>
              <strong>{run.mistakes}</strong>
              <span>Xato</span>
            </div>
            <div>
              <strong>
                {run.mode === "practice" ? run.rating : run.combo}
              </strong>
              <span>{run.mode === "practice" ? "Reyting" : "Seriya"}</span>
            </div>
          </div>
          {!run.finished && <div
            className={
              "focus-feedback" +
              (run.puzzle_done
                ? run.correct === false
                  ? " is-wrong"
                  : " is-correct"
                : "")
            }
            role="status"
          >
            {run.puzzle_done && (
              <Icon name={run.correct === false ? "X" : "Check"} size={18} />
            )}
            <span>{status}</span>
          </div>}
          {moveError && (
            <Button size="small" onClick={reload}>
              <Icon name="RotateCcw" size={15} /> Qayta yuklash
            </Button>
          )}
          {!run.finished && (run.puzzle_done ? (
            <div className="focus-next">
              <Button
                variant={continuing ? "text" : "contained"}
                fullWidth
                disabled={busy || clockExpired}
                onClick={() => action("next")}
              >
                {continuing ? "Keyingisiga o‘tilmoqda…" : "Keyingi masala"}
                <Icon name="ArrowRight" size={17} />
              </Button>
              {run.solution && !timed && <Tooltip title={showSolution ? "Yechimni yopish" : "Yechimni ko‘rish"}><IconButton className="focus-solution-quick" aria-label={showSolution ? "Yechimni yopish" : "Yechimni ko‘rish"} aria-expanded={showSolution} aria-controls="puzzle-solution" onClick={() => { setShowSolution((value) => !value); setStep(null); }}><Icon name="BookOpen" size={20} /></IconButton></Tooltip>}
            </div>
          ) : !waiting ? (
            <Button
              fullWidth
              color="inherit"
              disabled={busy || clockExpired}
              onClick={() => action("reveal")}
              className="puzzle-skip"
            >
              {timed ? "O‘tkazish" : "Yechimni ochish"}
              {run.mode === "storm" && <small>−10 s</small>}
            </Button>
          ) : null)}
          {!run.finished && !timed && !run.puzzle_done && (
            <small className="focus-note">
              Yechimni ochish xato urinish sifatida saqlanadi.
            </small>
          )}
          {!!run.results?.length && run.finished && <TrainingResults results={run.results} selectedId={reviewed?.puzzle_id || run.puzzle?.id} errorsOnly={errorsOnly} onFilterChange={filterResults} onSelect={selectResult} />}
          {canReview && (
            <Button className="retry-puzzle" fullWidth disabled={busy} onClick={retryPuzzle}>
              <Icon name="RotateCcw" size={16} /> Qayta yechish
            </Button>
          )}
          {solution && canReview && (
            <div className="focus-solution">
              <Button
                fullWidth
                aria-expanded={showSolution}
                aria-controls="puzzle-solution"
                onClick={() => {
                  setShowSolution((value) => !value);
                  setStep(reviewed ? 0 : null);
                }}
              >
                {showSolution ? "Yechimni yopish" : "Yechimni ko‘rish"}
                <Icon
                  name={showSolution ? "ChevronDown" : "BookOpen"}
                  size={16}
                />
              </Button>
              <Collapse in={showSolution} unmountOnExit>
                <div id="puzzle-solution" className="solution">
                  <p>{solution.explanation}</p>
                  <div className="solution-moves">
                    <ButtonBase
                      className={step === 0 ? "active" : ""}
                      onClick={() => setStep(0)}
                      aria-label="Boshlang‘ich vaziyat"
                    >
                      <Icon name="RotateCcw" size={14} />
                    </ButtonBase>
                    {solution.san.map((move, i) => (
                      <ButtonBase
                        key={i}
                        className={step === i + 1 ? "active" : ""}
                        aria-pressed={step === i + 1}
                        onClick={() => setStep(i + 1)}
                      >
                        {move}
                      </ButtonBase>
                    ))}
                  </div>
                  <Button
                    component={Link}
                    to={analysisLink(solution.fen, location.pathname + location.search, solution.moves, step ?? 0)}
                    fullWidth
                  >
                    Tahlilda ko‘rish <Icon name="ArrowUpRight" size={15} />
                  </Button>
                  {solution.source_url && (
                    <a
                      className="source-link"
                      href={solution.source_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Asl partiya · Lichess{" "}
                      <Icon name="ExternalLink" size={13} />
                    </a>
                  )}
                </div>
              </Collapse>
            </div>
          )}
          {run.finished && (
            <div className="focus-result-actions">
              <Button
                variant="contained"
                fullWidth
                disabled={busy}
                onClick={restart}
              >
                Yana mashq qilish <Icon name="RotateCcw" size={17} />
              </Button>
              {run.mistakes > 0 && (
                <Button component={Link} to="/puzzles?mode=review" fullWidth>
                  Xatolarni mashq qilish
                </Button>
              )}
              <Button
                component={Link}
                to="/dashboard"
                fullWidth
                color="inherit"
              >
                Natijalarim
              </Button>
            </div>
          )}
          {run.mode !== "race" && (typeof standings === "function" ? standings(run) : standings)}
          {embedded && !run.finished && (
            <Button
              fullWidth
              size="small"
              color="inherit"
              onClick={stop}
              disabled={busy}
            >
              Poygani yakunlash
            </Button>
          )}
          </>}
        </Paper>
      </div>
    </>
  );
}
