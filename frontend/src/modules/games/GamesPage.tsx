import { WorkspaceSkeleton } from "../play/PlaySkeletons";
import { SkeletonLayout, SkText } from "../../shared/LoadingSkeleton";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Paper,
} from "@mui/material";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { useResource } from "../../shared/useResource";
import { PageIntro, ErrorMessage } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import Board from "../../shared/Board";
import { MiniBoard } from "../../shared/MiniBoard";
import { api, post } from "../../shared/api";
import { FocusHeader } from "../../shared/FocusHeader";
import { usePageTitle } from "../../shared/usePageTitle";

const games = [
  {
    key: "coordinates",
    title: "Koordinatalar",
    icon: "Focus",
    color: "#dbe8ce",
    description:
      "Doska xaritasini yodda tuting. Aytilgan katakni tez va aniq toping.",
    tag: "DOSKANI TANISH",
  },
  {
    key: "knight",
    title: "Ot safari",
    icon: "Compass",
    color: "#d8d3eb",
    description: "Otni a1 dan h8 ga eng kam yurishda olib boring.",
    tag: "TASAVVUR VA YO‘L",
  },
  {
    key: "memory",
    title: "Doska xotirasi",
    icon: "Layers",
    color: "#cddfe8",
    description:
      "Vaziyatni besh soniya ko‘ring. Doska yopilgach donani eslang.",
    tag: "VIZUAL XOTIRA",
  },
  {
    key: "hanging",
    title: "Himoyasiz dona",
    icon: "Shield",
    color: "#f1dcb9",
    description: "Oq hujum qilayotgan, himoyasiz qolgan qora donani aniqlang.",
    tag: "XAVFNI KO‘RISH",
  },
  {
    key: "guess",
    title: "Grossmeyster yurishi",
    icon: "Crown",
    color: "#ead4c8",
    description:
      "Haqiqiy partiyada o‘ynalgan yurishni toping. O‘z fikringizni ustaning tanlovi bilan solishtiring.",
    tag: "USTADAN O‘RGANISH",
  },
  {
    key: "endgame",
    title: "Endshpil missiyasi",
    icon: "Flag",
    color: "#c6dfcf",
    description: "Rux va shoh bilan kompyuter himoyasini yengib, mot qo‘ying.",
    tag: "RUX BILAN MOT",
  },
];
const previews: Record<string, { fen: string; highlights?: string[] }> = {
  coordinates: { fen: "8/8/8/8/8/8/8/8", highlights: ["e4", "d5"] },
  knight: {
    fen: "8/8/8/8/8/8/8/N7",
    highlights: ["c2", "e3", "g4", "e5", "f7", "h8"],
  },
  memory: { fen: "7k/8/8/8/2B1P3/3P1N2/8/6K1" },
  hanging: { fen: "7k/8/8/3p4/8/8/8/3RK3", highlights: ["d5"] },
  guess: { fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R" },
  endgame: { fen: "7k/8/8/8/8/4K3/8/R7" },
};
interface Challenge {
  id: string;
  kind: string;
  score: number;
  finished: boolean;
  step: number;
  total: number;
  server_now: string;
  fen?: string;
  prompt?: string;
  target?: string;
  current?: string;
  visited?: string[];
  choices?: { value: string; label: string }[];
  preview_until?: string;
  hide_pieces?: boolean;
  source_url?: string;
  feedback?: { correct: boolean; message: string };
}
export default function GamesPage() {
  const [params, setParams] = useSearchParams();
  const { ensureUser, user } = useSession();
  const notify = useToast();
  const [statsRevision, setStatsRevision] = useState(0);
  const {
    data: stats,
    loading: statsLoading,
    error: statsError,
    reload: reloadStats,
  } = useResource<{ kind: string; played: number; best: number | null }[]>(
    "/drills/",
    `${user?.id || 0}:${statsRevision}`,
  );
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const answering = useRef(false);
  const [previewClock, setPreviewClock] = useState({ until: "", seconds: 0 });
  const preview = challenge?.preview_until
    ? previewClock.until === challenge.preview_until
      ? previewClock.seconds
      : Math.max(
          0,
          Math.ceil(
            (new Date(challenge.preview_until).getTime() -
              new Date(challenge.server_now).getTime()) /
              1000,
          ),
        )
    : 0;
  const id = params.get("attempt");
  const [loadingAttempt, setLoadingAttempt] = useState(!!id);
  useEffect(() => {
    setError("");
    if (!id) {
      setChallenge(null);
      setLoadingAttempt(false);
      return;
    }
    const controller = new AbortController();
    setLoadingAttempt(true);
    api<Challenge>(`/drills/${id}/`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setChallenge((current) =>
            current?.id === data.id && current.step > data.step
              ? current
              : data,
          );
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAttempt(false);
      });
    return () => controller.abort();
  }, [id]);
  useEffect(() => {
    if (!challenge?.preview_until) return;
    const offset = new Date(challenge.server_now).getTime() - Date.now();
    const tick = () =>
      setPreviewClock({
        until: challenge.preview_until!,
        seconds: Math.max(
          0,
          Math.ceil(
            (new Date(challenge.preview_until!).getTime() -
              Date.now() -
              offset) /
              1000,
          ),
        ),
      });
    tick();
    const timer = window.setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [challenge?.preview_until]);
  const start = async (kind: string) => {
    setBusy(true);
    setError("");
    try {
      await ensureUser();
      const c = await post<Challenge>("/drills/", { kind });
      setChallenge(c);
      setParams({ attempt: c.id });
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const answer = async (value: string) => {
    if (!challenge || answering.current || challenge.finished) return;
    answering.current = true;
    setBusy(true);
    setError("");
    try {
      const updated = await post<Challenge>(`/drills/${challenge.id}/answer/`, {
        answer: value,
        step: challenge.step,
      });
      setChallenge(updated);
      if (updated.feedback && !updated.finished)
        notify(
          updated.feedback.message,
          updated.feedback.correct ? "success" : "warning",
        );
      if (updated.finished) setStatsRevision((value) => value + 1);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      answering.current = false;
      setBusy(false);
    }
  };
  const current = games.find((g) => g.key === challenge?.kind);
  const memory = challenge?.kind === "memory";
  usePageTitle(current?.title || "O‘quv o‘yinlari");
  return (
    <>
      {id ? (
        <FocusHeader
          title={current?.title || "O‘quv o‘yini"}
          backTo="/games"
          backLabel="Barcha o‘yinlar"
        >
          {challenge && (
            <span className="focus-round-count">
              {Math.min(challenge.step + 1, challenge.total)} /{" "}
              {challenge.total}
            </span>
          )}
        </FocusHeader>
      ) : (
        <PageIntro
          eyebrow="O‘QUV O‘YINLARI"
          title={current?.title || "O‘quv o‘yinlari"}
          description={
            current?.description ||
            "Diqqat, xotira va tasavvur uchun oltita qisqa doska o‘yini."
          }
        />
      )}
      <ErrorMessage
        message={error || (!id ? statsError : "")}
        onRetry={statsError ? reloadStats : undefined}
      />
      {id && loadingAttempt && challenge?.id !== id ? (
        <WorkspaceSkeleton kind="drill" header={false} />
      ) : !challenge ? (
        <div className="educational-games">
          {games.map((game) => (
            <Paper
              component="article"
              className="educational-game"
              key={game.key}
            >
              <div
                className="educational-art"
                style={{ "--card-accent": game.color } as React.CSSProperties}
              >
                <span className="educational-symbol">
                  <Icon name={game.icon} size={26} />
                </span>
                <MiniBoard {...previews[game.key]} />
              </div>
              <div>
                <span className="overline">{game.tag}</span>
                <h2>{game.title}</h2>
                <p>{game.description}</p>
                <div className="drill-stats">
                  <span>
                    {statsLoading ? (
                      <SkeletonLayout>
                        <SkText width={170} />
                      </SkeletonLayout>
                    ) : statsError ? (
                      "Natijalar yuklanmadi"
                    ) : (
                      `${stats?.find((s) => s.kind === game.key)?.played || 0} ta yakunlangan mashq`
                    )}
                  </span>
                  {typeof stats?.find((s) => s.kind === game.key)?.best ===
                    "number" && (
                    <strong>
                      Rekord:{" "}
                      {stats?.find((s) => s.kind === game.key)?.best || 0}
                    </strong>
                  )}
                </div>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => start(game.key)}
                  disabled={busy}
                >
                  O‘yinni boshlash
                  <Icon name="ArrowUpRight" size={17} />
                </Button>
              </div>
            </Paper>
          ))}
        </div>
      ) : (
        <div
          className={
            "focus-layout drill-focus-layout" +
            (challenge.finished ? " is-finished" : "")
          }
        >
          {!challenge.finished && (
            <div className="drill-board">
              <div
                className="board-players focus-board-meta drill-prompt"
                role="status"
              >
                <span>
                  {memory && preview > 0
                    ? `${preview} soniya · Doskani eslab qoling`
                    : challenge.prompt}
                </span>
              </div>
              {challenge.fen && (
                <Board
                  fen={challenge.fen}
                  onSquare={
                    ["coordinates", "knight", "hanging"].includes(
                      challenge.kind,
                    )
                      ? (square) => answer(square)
                      : undefined
                  }
                  onMove={
                    challenge.kind === "endgame"
                      ? (move) => answer(move)
                      : undefined
                  }
                  highlighted={challenge.visited || []}
                  disabled={busy || challenge.finished}
                  hidePieces={
                    memory && (preview === 0 || challenge.hide_pieces)
                  }
                />
              )}
            </div>
          )}
          <Paper component="aside" className="focus-panel drill-controls">
            <div className="focus-primary-stat">
              <span>{challenge.kind === "knight" ? "YURISHLAR" : "OCHKO"}</span>
              <strong>
                {challenge.kind === "knight" ? challenge.step : challenge.score}
              </strong>
            </div>
            {challenge.feedback && challenge.finished && (
              <div
                className={
                  "focus-feedback" +
                  (challenge.feedback.correct ? " is-correct" : " is-wrong")
                }
                role="status"
              >
                <Icon
                  name={challenge.feedback.correct ? "Check" : "X"}
                  size={17}
                />
                {challenge.feedback.message}
              </div>
            )}
            {challenge.finished ? (
              <div className="focus-result-actions">
                <Icon name="CheckCircle2" size={30} />
                <h2>Mashq yakunlandi</h2>
                <p>Natija saqlandi.</p>
                <Button
                  variant="contained"
                  fullWidth
                  disabled={busy}
                  onClick={() => start(challenge.kind)}
                >
                  Yana mashq qilish
                  <Icon name="RotateCcw" size={16} />
                </Button>
                <Button component={Link} to="/games" color="inherit" fullWidth>
                  Boshqa o‘yinni tanlash
                </Button>
              </div>
            ) : (
              <>
                {challenge.target && (
                  <div className="target-square">{challenge.target}</div>
                )}
                {challenge.choices && (
                  <div className="drill-choices">
                    {challenge.choices.map((choice) => (
                      <Button
                        key={choice.value}
                        variant="outlined"
                        onClick={() => answer(choice.value)}
                        disabled={busy || (memory && preview > 0)}
                      >
                        {choice.label}
                      </Button>
                    ))}
                  </div>
                )}
                <Accordion className="focus-help" disableGutters>
                  <AccordionSummary
                    expandIcon={<Icon name="ChevronDown" size={16} />}
                  >
                    Qanday o‘ynaladi
                  </AccordionSummary>
                  <AccordionDetails>
                    <p className="muted">
                      {challenge.kind === "knight"
                        ? "Katakni bosib otni yurgizing. Eng qisqa yo‘l olti yurishdan iborat."
                        : challenge.kind === "coordinates"
                          ? "Donalarsiz doskada so‘ralgan katakni bosing."
                          : challenge.kind === "endgame"
                            ? "Shoh bilan raqibni cheklang, rux bilan uning maydonini qisqartiring. Patdan ehtiyot bo‘ling."
                            : memory
                              ? "Besh soniyadan keyin donalar yashiriladi. So‘ralgan katakdagi oq donani tanlang."
                              : "Vaziyatni ko‘rib, javobni tanlang."}
                    </p>
                    {challenge.source_url && (
                      <a
                        className="source-link"
                        href={challenge.source_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Asl partiya manbasi
                        <Icon name="ExternalLink" size={13} />
                      </a>
                    )}
                  </AccordionDetails>
                </Accordion>
              </>
            )}
          </Paper>
        </div>
      )}
    </>
  );
}
