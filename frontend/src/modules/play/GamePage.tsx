import { WorkspaceSkeleton } from "./PlaySkeletons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Paper,
  ButtonBase,
} from "@mui/material";
import { useSession } from "../../app/Session";
import { uzbekDateTime } from "../../shared/date";
import { api, post } from "../../shared/api";
import { ErrorMessage, Pill } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import Board from "../../shared/Board";
import { optimisticFen } from "../../shared/board-motion";
import { clockText, replayFen } from "./chess-utils";
import { materialBalance, pieceNames } from "./material";
import type { Game } from "./types";
import { usePageTitle } from "../../shared/usePageTitle";
import { FocusHeader } from "../../shared/FocusHeader";
import { useToast } from "../../app/providers/Toast";
import { analysisMoveRows } from "./analysis-model";
import {
  useTournament,
  useTournamentSeconds,
} from "./tournaments/useTournament";

export default function GamePage() {
  const { id } = useParams();
  return <GameWorkspace key={id} id={id!} />;
}

function MaterialDifference({ pieces, advantage }: ReturnType<typeof materialBalance>["white"]) {
  if (!pieces.length) return null;
  const description = pieces.map(({ type, count }) => `${count} ta ${pieceNames[type]}`).join(", ");
  const label = `Dona farqi: ${description}${advantage ? `. Material bo‘yicha +${advantage}` : ""}`;
  return (
    <Tooltip title={label}>
      <span className="game-material" role="img" aria-label={label}>
        {pieces.map(({ type, count }) => (
          <span key={type}>
            <img alt="" width="16" height="16" src={`/pieces/standard-v1/b${type.toUpperCase()}.svg`} />
            {count > 1 && count}
          </span>
        ))}
        {advantage > 0 && <b>+{advantage}</b>}
      </span>
    </Tooltip>
  );
}

function GameClock({ game, color, offset }: { game: Game; color: "white" | "black"; offset: number }) {
  const running = game.status === "active" && game.turn === color;
  const start = running && game.last_move_at && game.mode !== "local" ? Date.parse(game.last_move_at) - offset : null;
  const [now, setNow] = useState(Date.now);
  const remaining = (color === "white" ? game.white_ms : game.black_ms) - (start ? Math.max(0, now - start) : 0);
  const low = game.status === "active" && game.mode !== "local" && remaining < 10000;
  useEffect(() => {
    if (!start) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), low ? 100 : 250);
    return () => window.clearInterval(timer);
  }, [start, low]);
  const text = game.mode === "local" ? "∞" : clockText(remaining, low);
  return (
    <span
      aria-label={`${color === "white" ? "Oq" : "Qora"} vaqti: ${text}`}
      className={`game-clock${running ? " running" : ""}${low ? " time-low" : ""}`}
    >
      {text}
    </span>
  );
}

function GameWorkspace({ id }: { id: string }) {
  const { user, ensureUser, refresh } = useSession();
  const notify = useToast();
  const [game, setGame] = useState<Game | null>(null);
  const { data: tournament } = useTournament(game?.tournament || undefined);
  const nextRoundSeconds = useTournamentSeconds(
    tournament?.next_round_at,
    tournament?.server_now,
  );
  usePageTitle(game ? `${game.white.name} — ${game.black.name}` : undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [offset, setOffset] = useState(0);
  const [index, setIndex] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [intent, setIntent] = useState<{ ply: number; move: string | null } | null>(null);
  const computerReply = useRef<string | null>(null);
  const queueRequest = useRef(Promise.resolve());
  const queueVersion = useRef(0);
  const moving = useRef(false);
  const terminal = useRef(false);
  const latest = useRef({ id, revision: -1, time: "" });
  const moveList = useRef<HTMLDivElement>(null);
  const count = index ?? game?.moves.length ?? 0;
  const replay = useMemo(() => index !== null && game ? replayFen(game.start_fen, game.moves, index) : null,
    [game?.start_fen, game?.moves, index]);
  const fen = replay ?? preview ?? game?.fen ?? "";
  const material = useMemo(() => materialBalance(fen), [fen]);
  useEffect(() => {
    if (game?.termination === "fair_play" && game.viewer_color) void refresh().catch(() => {});
  }, [game?.termination, game?.viewer_color, refresh]);
  const receive = useCallback((incoming: Game) => {
    const last = latest.current;
    if (incoming.id !== last.id || incoming.revision < last.revision ||
      (incoming.revision === last.revision && incoming.server_now < last.time)) return;
    latest.current = { id: incoming.id, revision: incoming.revision, time: incoming.server_now };
    terminal.current = incoming.status === "finished";
    setError("");
    setGame(incoming);
    setOffset(Date.parse(incoming.server_now) - Date.now());
  }, []);
  const changePremove = useCallback((uci: string | null) => {
    if (!game || !game.viewer_color) return;
    const ply = game.moves.length;
    if (game.mode === "computer") {
      computerReply.current = uci;
      setIntent({ ply, move: uci });
      return;
    }
    const version = ++queueVersion.current;
    setIntent({ ply, move: uci });
    queueRequest.current = queueRequest.current.then(async () => {
      if (latest.current.id !== id || version !== queueVersion.current) return;
      try {
        receive(await post<Game>(`/games/${id}/premove/`, { move: uci, ply }));
      } catch (e) {
        if (latest.current.id === id && version === queueVersion.current) notify((e as Error).message);
      } finally {
        if (latest.current.id === id && version === queueVersion.current) setIntent(null);
      }
    });
  }, [game, id, notify, receive]);
  const queued = game && intent?.ply === game.moves.length ? intent.move : game?.premove ?? null;
  useEffect(() => {
    if (!queued) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        event.preventDefault();
        changePremove(null);
      }
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [queued, changePremove]);
  const selectPosition = useCallback(
    (position: number | null) => {
      const total = game?.moves.length ?? 0;
      if (position !== null && position < total && queued) changePremove(null);
      setIndex(
        position === null || position >= total ? null : Math.max(0, position),
      );
    },
    [game?.moves.length, queued, changePremove],
  );
  useEffect(() => {
    if (!game) return;
    const navigate = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        target?.closest(
          'input, textarea, select, [contenteditable="true"], .chessboard, [role="grid"], [role="slider"]',
        ) ||
        document.querySelector('[role="dialog"]')
      )
        return;
      if (event.key === "ArrowLeft") selectPosition(count - 1);
      else if (event.key === "ArrowRight") selectPosition(count + 1);
      else if (event.key === "Home") selectPosition(0);
      else if (event.key === "End") selectPosition(null);
      else if (event.key.toLowerCase() === "f" && !event.repeat)
        setFlipped((value) => !value);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [game?.id, count, selectPosition]);
  useEffect(() => {
    const element = moveList.current;
    if (!element) return;
    if (index === null) element.scrollTop = element.scrollHeight;
    else if (index === 0) element.scrollTop = 0;
    else {
      const cell = element.querySelector('[aria-current="step"]')?.getBoundingClientRect();
      const viewport = element.getBoundingClientRect();
      if (cell && cell.top < viewport.top) element.scrollTop += cell.top - viewport.top;
      else if (cell && cell.bottom > viewport.bottom) element.scrollTop += cell.bottom - viewport.bottom;
    }
  }, [game?.moves.length, index]);
  useEffect(() => {
    if (game?.status !== "active" || (!game.ready_at && !game.first_move_deadline)) return;
    const deadline = Math.max(Date.parse(game.ready_at || "") || 0, Date.parse(game.first_move_deadline || "") || 0);
    setNow(Date.now());
    if (deadline <= Date.now() + offset) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (deadline <= Date.now() + offset) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [game?.status, game?.ready_at, game?.first_move_deadline, offset]);
  useEffect(() => {
    let active = true;
    setGame(null);
    setIndex(null);
    setError("");
    setFlipped(false);
    setConfirm(false);
    terminal.current = false;
    latest.current = { id, revision: -1, time: "" };
    const controller = new AbortController();
    let loading = false;
    const load = () => {
      if (moving.current || terminal.current || loading) return;
      loading = true;
      api<Game>(`/games/${id}/`, { signal: controller.signal })
        .then((g) => {
          if (active) receive(g);
        })
        .catch((e) => {
          if (active && e.name !== "AbortError") setError(e.message);
        })
        .finally(() => {
          loading = false;
        });
    };
    load();
    const poll = window.setInterval(load, 1500);
    return () => {
      active = false;
      latest.current.id = "";
      computerReply.current = null;
      controller.abort();
      clearInterval(poll);
    };
  }, [id, receive]);
  const move = async (uci: string) => {
    if (!game || moving.current) return;
    moving.current = true;
    setBusy(true);
    setError("");
    try {
      let position = game;
      let next: string | null = uci;
      while (next) {
        setPreview(optimisticFen(position.fen, next));
        const result: Game = await post<Game>(`/games/${id}/move/`, { move: next, revision: position.revision });
        if (latest.current.id !== id) return;
        receive(result);
        // The computer's reply comes back in the same response as our move.
        next = computerReply.current;
        computerReply.current = null;
        if (result.mode !== "computer" || result.status !== "active" ||
          result.moves.length !== position.moves.length + 2 || !next || !optimisticFen(result.fen, next)) break;
        position = result;
        setIntent(null);
      }
    } catch (e) {
      notify((e as Error).message);
    } finally {
      moving.current = false;
      setBusy(false);
      setPreview(null);
      computerReply.current = null;
      if (game.mode === "computer") setIntent(null);
    }
  };
  const act = async (action: string) => {
    setBusy(true);
    setError("");
    try {
      await ensureUser();
      receive(await post<Game>(`/games/${id}/action/`, { action }));
      setConfirm(false);
      await refresh();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const join = async () => {
    setBusy(true);
    try {
      await ensureUser();
      receive(await post<Game>(`/games/${id}/join/`));
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (!game)
    return (
      <>
        <FocusHeader
          title="Shaxmat partiyasi"
          backTo="/play"
          backLabel="Barcha o‘yinlar"
        />
        {error ? (
          <ErrorMessage message={error} />
        ) : (
          <WorkspaceSkeleton kind="game" header={false} />
        )}
      </>
    );
  const myTurn =
    game.mode === "local"
      ? !!game.viewer_color
      : game.viewer_color === game.turn;
  const active = game.status === "active";
  const readySeconds = game.ready_at
    ? Math.max(0, Math.ceil((Date.parse(game.ready_at) - now - offset) / 1000))
    : 0;
  const firstMoveSeconds = game.first_move_deadline
    ? Math.max(
        0,
        Math.ceil((Date.parse(game.first_move_deadline) - now - offset) / 1000),
      )
    : null;
  const nextGame =
    game.status === "finished" &&
    tournament?.my_game &&
    tournament.my_game !== game.id
      ? tournament.my_game
      : null;
  const canPremove = active && !!game.viewer_color && index === null && !confirm && readySeconds === 0 &&
    (game.mode === "computer" ? !!preview : game.mode !== "local" && !myTurn && !busy);
  const orientation = flipped
    ? game.viewer_color === "black"
      ? "white"
      : "black"
    : game.viewer_color || "white";
  const playerCard = (color: "white" | "black") => (
    <div
      className={`player-bar ${active && game.turn === color ? "on-turn" : ""}`}
    >
      <span className={color === "white" ? "white-dot" : "black-dot"} aria-label={color === "white" ? "Oq" : "Qora"} />
      <div>
        <strong>{game[color].name}</strong>
        {game[color].rating ? <small>{game[color].rating}</small> : null}
      </div>
      <MaterialDifference {...material[color]} />
      <GameClock game={game} color={color} offset={offset} />
    </div>
  );
  return (
    <>
      <p className="sr-only">
        {game.white.name} — {game.black.name}: shaxmat partiyasi
      </p>
      <FocusHeader
        backTo={
          game.tournament ? `/play/tournaments/${game.tournament}` : "/play"
        }
        backLabel={game.tournament ? "Turnir jadvali" : "Barcha o‘yinlar"}
        title={
          game.rated
            ? "Reytingli"
            : game.mode === "computer"
              ? "Kompyuter bilan"
              : game.mode === "local"
                ? "Bir doskada"
                : game.mode === "tournament"
                  ? "Turnir partiyasi"
                  : "Do‘st bilan"
        }
      >
        {game.tournament_info && (
          <Pill>
            {game.tournament_info.round} / {game.tournament_info.rounds} tur
          </Pill>
        )}
      </FocusHeader>
      <ErrorMessage message={error} />
      <div className="focus-layout game-focus-layout">
        <Paper
          component="aside"
          className="focus-panel game-tools"
          aria-label="Partiya boshqaruvlari"
        >
          {game.tournament_info && (
            <Link
              to={`/play/tournaments/${game.tournament}`}
              className="game-tournament-context"
            >
              <Icon name="Trophy" size={17} />
              <div>
                <strong>{game.tournament_info.title}</strong>
                <span>
                  {game.tournament_info.round}-tur ·{" "}
                  {game.tournament_info.rounds} turdan
                </span>
              </div>
            </Link>
          )}
          <div
            className={
              "game-status" +
              (active && myTurn && !busy && index === null ? " is-my-turn" : "")
            }
            role="status"
          >
            <span className="game-status-mark">
              <Icon
                name={
                  index !== null
                    ? "Layers"
                    : game.status === "finished"
                      ? "Flag"
                      : busy
                        ? "Cpu"
                        : "Swords"
                }
                size={18}
              />
            </span>
            <span className="game-status-copy">
              {index !== null
                ? "Tarix ko‘rinishi"
                : game.status === "waiting"
                  ? "Raqib kutilmoqda"
                  : game.status === "finished"
                    ? "Partiya yakunlandi"
                    : readySeconds > 0
                      ? `Tur boshlanishiga ${readySeconds} s`
                      : busy
                        ? game.mode === "computer"
                          ? "Stockfish o‘ylayapti…"
                          : "Yurish saqlanmoqda…"
                        : game.mode === "local"
                          ? `${game.turn === "white" ? "Oq" : "Qora"} yuradi`
                          : myTurn
                            ? "Sizning yurishingiz"
                            : "Raqibning yurishi"}
              <small className={canPremove && !queued ? "premove-hint" : undefined}>
                {index !== null && active
                  ? "Partiya davom etmoqda"
                  : canPremove
                    ? "Oldindan yurish mumkin"
                  : game.mode === "computer"
                    ? "Kompyuter bilan mashq"
                    : game.rated
                      ? "Reytingli partiya"
                      : "Erkin partiya"}
              </small>
            </span>
            {game.check && active && index === null && <Pill>Shax</Pill>}
            {active && game.viewer_color && (
              <Tooltip title="Taslim bo‘lish">
                <IconButton
                  className="game-resign-quick"
                  aria-label="Taslim bo‘lish"
                  disabled={busy}
                  onClick={() => setConfirm(true)}
                >
                  <Icon name="Flag" size={18} />
                </IconButton>
              </Tooltip>
            )}
          </div>
          {queued && active && index === null && (
            <div className="game-premove">
              <span role="status">Oldindan yurish <strong>{queued.slice(0, 2)} → {queued.slice(2, 4)}{queued[4]?.toUpperCase()}</strong></span>
              <Tooltip title="Bekor qilish · Esc">
                <IconButton aria-label="Oldindan yurishni bekor qilish" size="small" onClick={() => changePremove(null)}>
                  <Icon name="X" size={17} />
                </IconButton>
              </Tooltip>
            </div>
          )}
          {active && firstMoveSeconds !== null && readySeconds === 0 && (
            <div className="game-first-move">
              <span>
                {myTurn
                  ? "Birinchi yurishingiz uchun"
                  : "Raqibning birinchi yurishigacha"}
              </span>
              <strong>{firstMoveSeconds} s</strong>
            </div>
          )}
          <div className="game-compact-players">
            {playerCard(orientation === "white" ? "black" : "white")}
            {playerCard(orientation === "white" ? "white" : "black")}
          </div>
          {active && (
            <div className="game-facts">
              <span>
                <Icon name="UserRound" size={15} />
                {game.mode === "local"
                  ? "Ikki kishi, bir doska"
                  : game.viewer_color
                    ? `Siz: ${game.viewer_color === "white" ? "oq" : "qora"}`
                    : "Kuzatuvchi"}
              </span>
              <span>
                <Icon name="Clock3" size={15} />
                {game.mode === "local"
                  ? "Vaqtsiz o‘yin"
                  : game.increment_ms
                    ? `Har yurishga +${game.increment_ms / 1000} soniya`
                    : "Qo‘shimcha vaqtsiz"}
              </span>
            </div>
          )}
          {game.status === "waiting" && (
            <div className="invite-card">
              <Icon name="Users" size={32} />
              <h3>Do‘stingizni taklif eting.</h3>
              <p>
                Havolani boshqa qurilmada yoki boshqa brauzer profilida oching.
              </p>
              {game.viewer_color ? (
                <>
                  <div className="invite-url">{window.location.href}</div>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          window.location.href,
                        );
                        notify("Havola nusxalandi.", "success");
                      } catch {
                        notify("Havolani manzil satridan nusxalang.", "info");
                      }
                    }}
                  >
                    Havolani nusxalash
                    <Icon name="Copy" size={16} />
                  </Button>
                  <Button fullWidth onClick={() => act("cancel")}>
                    Taklifni bekor qilish
                  </Button>
                </>
              ) : (
                <Button
                  fullWidth
                  variant="contained"
                  onClick={join}
                  disabled={busy}
                >
                  O‘yinga qo‘shilish
                  <Icon name="ArrowRight" size={17} />
                </Button>
              )}
            </div>
          )}
          {game.status === "finished" && (
            <div className="game-result">
              <Icon name="Flag" size={30} />
              <strong>
                {game.result === "1/2-1/2"
                  ? "Durang"
                  : game.result === "*"
                    ? "Bekor qilindi"
                    : `${game.result === "1-0" ? "Oq" : "Qora"} g‘alaba qozondi`}
              </strong>
              <p>
                {(
                  {
                    checkmate: "Mot",
                    resignation: "Taslim bo‘lish",
                    time: "Vaqt tugadi",
                    no_show: "Birinchi yurish vaqtida bajarilmadi",
                    withdrawal: "O‘yinchi turnirdan chiqdi",
                    tournament_cancelled: "Turnir bekor qilindi",
                    fair_play: "Partiya halol o‘yin qoidalari asosida yakunlandi",
                    stalemate: "Pat",
                    insufficient_material: "Mot uchun dona yetarli emas",
                    agreement: "Kelishilgan durang",
                    claim: "Durang talabi",
                    cancelled: "Taklif bekor qilindi",
                  } as Record<string, string>
                )[game.termination] || game.termination}
              </p>
              {game.termination === "fair_play" && game.viewer_color && user?.live_play_until &&
                Date.parse(user.live_play_until) > Date.now() &&
                <p role="status">Jonli o‘yin siz uchun {uzbekDateTime(user.live_play_until)} gacha cheklangan (Toshkent vaqti).</p>}
              <Button
                component={Link}
                to={`/review/${id}`}
                variant="contained"
                fullWidth
                disabled={!game.viewer_color || game.result === "*"}
              >
                Xatolardan mashq qilish
                <Icon name="Target" size={17} />
              </Button>
              <Button component={Link} to={`/analysis?game=${id}${index === null ? "" : "&ply=" + index}`} fullWidth>
                Partiyani tahlil qilish
                <Icon name="Focus" size={17} />
              </Button>
              <Button
                component={Link}
                to={
                  game.tournament
                    ? `/play/tournaments/${game.tournament}`
                    : `/play?mode=${game.rated ? "rated" : game.mode}`
                }
                fullWidth
              >
                {game.tournament ? "Turnir jadvaliga qaytish" : "Yangi partiya"}
              </Button>
            </div>
          )}
          {game.status === "finished" &&
            tournament &&
            tournament.status === "active" &&
            game.viewer_color && (
              <div className="game-next-round" role="status">
                <p>
                  {nextGame
                    ? "Keyingi turdagi partiyangiz tayyor."
                    : nextRoundSeconds !== null
                      ? `Keyingi tur ${nextRoundSeconds} soniyadan so‘ng.`
                      : tournament.round_games > tournament.round_finished
                        ? "Boshqa partiyalar tugashi kutilmoqda."
                        : "Keyingi turni tashkilotchi boshlaydi."}
                </p>
                {nextGame && (
                  <Button
                    component={Link}
                    to={`/play/${nextGame}`}
                    variant="contained"
                    fullWidth
                  >
                    Keyingi partiyaga o‘tish
                    <Icon name="ArrowRight" size={16} />
                  </Button>
                )}
              </div>
            )}
          <nav className="game-tool-list" aria-label="Doska asboblari">
            <Tooltip title="Doskani aylantirish · F">
              <Button
                aria-label="Doskani aylantirish"
                onClick={() => setFlipped((value) => !value)}
              >
                <Icon name="RotateCcw" size={17} />
                <span className="game-tool-text">Doskani aylantirish</span>
                <kbd>F</kbd>
              </Button>
            </Tooltip>
            <Tooltip title="Partiyani PGN sifatida yuklab olish">
              <Button
                component="a"
                href={`/api/games/${id}/pgn/`}
                download
                aria-label="PGN yuklab olish"
              >
                <Icon name="Download" size={17} />
                <span className="game-tool-text">PGN yuklab olish</span>
              </Button>
            </Tooltip>
            <Button
              component={Link}
              to={
                game.tournament
                  ? `/play/tournaments/${game.tournament}`
                  : "/play"
              }
              className="game-tool-back"
            >
              <Icon name={game.tournament ? "Trophy" : "Swords"} size={17} />
              <span>
                {game.tournament ? "Turnir jadvali" : "O‘yin tanlash"}
              </span>
            </Button>
          </nav>
          {active && game.viewer_color && (
            <div className="game-actions">
              {game.draw_offer_by && game.draw_offer_by !== user?.id && (
                <Alert
                  severity="info"
                  action={
                    <Button onClick={() => act("accept_draw")}>
                      Qabul qilish
                    </Button>
                  }
                >
                  Raqib durang taklif qildi.
                </Alert>
              )}
              {game.mode !== "computer" && game.mode !== "local" && (
                <Button disabled={busy} onClick={() => act("offer_draw")}>
                  Durang taklif qilish
                </Button>
              )}
              {game.can_claim_draw && (
                <Button onClick={() => act("claim_draw")}>
                  Durang talab qilish
                </Button>
              )}
              <Button
                className="game-resign"
                color="inherit"
                onClick={() => setConfirm(true)}
                disabled={busy}
              >
                Taslim bo‘lish
                <Icon name="Flag" size={15} />
              </Button>
            </div>
          )}
        </Paper>
        <div className="game-board-column">
          {playerCard(orientation === "white" ? "black" : "white")}
          <Board
            fen={fen}
            lastMove={game.moves[count - 1]}
            orientation={orientation}
            onMove={(uci) => { void move(uci); }}
            premove={canPremove && game.viewer_color ? { color: game.viewer_color, queued, change: changePremove } : undefined}
            disabled={
              !canPremove && (!active || readySeconds > 0 || !myTurn || busy || index !== null || confirm)
            }
          />
          {playerCard(orientation === "white" ? "white" : "black")}
        </div>
        <Paper
          component="aside"
          className="focus-panel game-sidebar"
          aria-label="Partiya yurishlari va navigatsiya"
        >
          <div className="move-list-heading">
            <span>
              <Icon name="Layers" size={16} />
              Yurishlar
            </span>
            <small>{Math.ceil(game.san.length / 2)} yurish</small>
          </div>
          <div
            className="move-list focus-move-list"
            ref={moveList}
            role="region"
            aria-label="Partiya yurishlari"
            tabIndex={0}
          >
            {game.san.length === 0 ? (
              <div className="game-empty-notation">Hali yurish yo‘q.</div>
            ) : (
              analysisMoveRows(game.start_fen, game.san).map((row) => (
                <div className="move-pair" key={row.number}>
                  <span>{row.number}.</span>
                  {(["white", "black"] as const).map((side) => {
                    const cell = row[side];
                    return cell ? (
                      <ButtonBase
                        key={side}
                        className={count === cell.index ? "active" : ""}
                        aria-current={count === cell.index ? "step" : undefined}
                        onClick={() => selectPosition(cell.index)}
                      >
                        {cell.san}
                      </ButtonBase>
                    ) : (
                      <span key={side} />
                    );
                  })}
                </div>
              ))
            )}
          </div>
          <nav
            className="game-replay-controls"
            aria-label="Yurishlar navigatsiyasi"
          >
            <Tooltip title="Boshlang‘ich vaziyat · Home">
              <span>
                <IconButton
                  aria-label="Boshiga"
                  disabled={count === 0}
                  onClick={() => selectPosition(0)}
                >
                  <Icon name="ChevronsLeft" size={19} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Oldingi yurish · ←">
              <span>
                <IconButton
                  aria-label="Oldingi yurish"
                  disabled={count === 0}
                  onClick={() => selectPosition(count - 1)}
                >
                  <Icon name="ChevronLeft" size={20} />
                </IconButton>
              </span>
            </Tooltip>
            <span
              className="game-ply-count"
              aria-label={`${count} / ${game.moves.length}`}
            >
              {count}
              <span> / {game.moves.length}</span>
            </span>
            <Tooltip title="Keyingi yurish · →">
              <span>
                <IconButton
                  aria-label="Keyingi yurish"
                  disabled={count >= game.moves.length}
                  onClick={() => selectPosition(count + 1)}
                >
                  <Icon name="ChevronRight" size={20} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip
              title={
                active
                  ? "Jonli vaziyatga qaytish · End"
                  : "Oxirgi vaziyat · End"
              }
            >
              <span>
                <IconButton
                  aria-label={
                    active ? "Jonli vaziyatga qaytish" : "Oxirgi vaziyat"
                  }
                  className={index !== null ? "game-return-live" : undefined}
                  disabled={index === null}
                  onClick={() => selectPosition(null)}
                >
                  <Icon
                    name={active ? "Activity" : "ChevronsRight"}
                    size={19}
                  />
                </IconButton>
              </span>
            </Tooltip>
          </nav>
          <span className="game-navigation-hint">
            <span>← → yurishlar</span>
            <span>End · oxiriga</span>
          </span>
        </Paper>
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Partiyani taslim bo‘lib yakunlaysizmi?</DialogTitle>
        <DialogContent>
          Natija raqib g‘alabasi sifatida saqlanadi.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Davom ettirish</Button>
          <Button onClick={() => act("resign")} color="error" disabled={busy}>
            Taslim bo‘lish
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
