import { WorkspaceSkeleton } from "./PlaySkeletons";
import { useCallback, useEffect, useRef, useState } from "react";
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
import { api, post } from "../../shared/api";
import { ErrorMessage, Pill } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import Board from "../../shared/Board";
import { clockText, replayFen } from "./chess-utils";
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
  const moving = useRef(false);
  const terminal = useRef(false);
  const latest = useRef({ id: id || "", revision: -1 });
  const moveList = useRef<HTMLDivElement>(null);
  const count = index ?? game?.moves.length ?? 0;
  const selectPosition = useCallback(
    (position: number | null) => {
      const total = game?.moves.length ?? 0;
      setIndex(
        position === null || position >= total ? null : Math.max(0, position),
      );
    },
    [game?.moves.length],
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
    if (element && index === null) element.scrollTop = element.scrollHeight;
  }, [game?.moves.length, index]);
  const receive = useCallback((incoming: Game) => {
    if (
      incoming.id !== latest.current.id ||
      incoming.revision < latest.current.revision
    )
      return;
    setError("");
    latest.current = { id: incoming.id, revision: incoming.revision };
    terminal.current = incoming.status === "finished";
    setGame((previous) =>
      !previous ||
      previous.id !== incoming.id ||
      incoming.revision >= previous.revision
        ? incoming
        : previous,
    );
    setOffset(new Date(incoming.server_now).getTime() - Date.now());
  }, []);
  useEffect(() => {
    let active = true;
    setGame(null);
    setIndex(null);
    setError("");
    setFlipped(false);
    setConfirm(false);
    terminal.current = false;
    latest.current = { id: id || "", revision: -1 };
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
    const clock = window.setInterval(() => {
      if (!terminal.current) setNow(Date.now());
    }, 200);
    return () => {
      active = false;
      controller.abort();
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [id, receive]);
  const move = async (uci: string) => {
    if (!game || moving.current) return;
    moving.current = true;
    setBusy(true);
    setError("");
    try {
      receive(
        await post<Game>(`/games/${id}/move/`, {
          move: uci,
          revision: game.revision,
        }),
      );
      setIndex(null);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      moving.current = false;
      setBusy(false);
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
  const fen =
    index === null ? game.fen : replayFen(game.start_fen, game.moves, count);
  const orientation = flipped
    ? game.viewer_color === "black"
      ? "white"
      : "black"
    : game.viewer_color || "white";
  const elapsed =
    active && game.last_move_at
      ? Math.max(0, now + offset - new Date(game.last_move_at).getTime())
      : 0;
  const clock = (color: "white" | "black") =>
    game.mode === "local"
      ? "∞"
      : clockText(
          (color === "white" ? game.white_ms : game.black_ms) -
            (active && game.turn === color ? elapsed : 0),
        );
  const playerCard = (color: "white" | "black") => (
    <div
      className={`player-bar ${active && game.turn === color ? "on-turn" : ""}`}
    >
      <div className="player-avatar">
        {game[color].kind === "computer" ? (
          <Icon name="Swords" size={22} />
        ) : (
          game[color].name.charAt(0)
        )}
      </div>
      <div>
        <strong>{game[color].name}</strong>
        <small>
          {game[color].rating
            ? `${game[color].rating} · Rokirovka`
            : "Mashq partiyasi"}
        </small>
      </div>
      <span
        aria-label={`${color === "white" ? "Oq" : "Qora"} vaqti: ${clock(color)}`}
        className={`game-clock ${active && game.turn === color ? "running" : ""}`}
      >
        {clock(color)}
      </span>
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
              <small>
                {index !== null && active
                  ? "Partiya davom etmoqda"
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
                    stalemate: "Pat",
                    insufficient_material: "Mot uchun dona yetarli emas",
                    agreement: "Kelishilgan durang",
                    claim: "Durang talabi",
                    cancelled: "Taklif bekor qilindi",
                  } as Record<string, string>
                )[game.termination] || game.termination}
              </p>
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
              <Button component={Link} to={`/analysis?game=${id}`} fullWidth>
                Partiyani tahlil qilish
                <Icon name="Focus" size={17} />
              </Button>
              <Button
                component={Link}
                to={
                  game.tournament
                    ? `/play/tournaments/${game.tournament}`
                    : "/play"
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
                        ? "Boshqa doskalarda o‘yin davom etmoqda. Keyingi raqibingiz shu yerda ko‘rinadi."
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
            onMove={move}
            disabled={
              !active || readySeconds > 0 || !myTurn || busy || index !== null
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
