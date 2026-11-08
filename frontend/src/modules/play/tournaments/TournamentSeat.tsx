import { Link } from "react-router";
import { Button, Paper } from "@mui/material";
import { Icon } from "../../../shared/Icon";
import type { Tournament } from "./types";
import { pointsText } from "./types";
import { useTournamentSeconds } from "./useTournament";
import { clockText } from "../chess-utils";

export function TournamentSeat({
  tournament,
  userId,
  busy,
  onJoin,
  onLeave,
}: {
  tournament: Tournament;
  userId?: number;
  busy: boolean;
  onJoin: () => void;
  onLeave: () => void;
}) {
  const game = tournament.games.find((item) => item.id === tournament.my_game);
  const ready = useTournamentSeconds(game?.last_move_at, tournament.server_now);
  const countdown = useTournamentSeconds(
    tournament.next_round_at || tournament.starts_at,
    tournament.server_now,
  );
  const countdownText =
    countdown && countdown >= 3600
      ? `${Math.floor(countdown / 3600)}:${String(Math.floor(countdown / 60) % 60).padStart(2, "0")}:${String(countdown % 60).padStart(2, "0")}`
      : clockText((countdown || 0) * 1000);
  const current = tournament.games.find(
    (item) =>
      item.round === tournament.current_round &&
      (item.white_id === userId || item.black_id === userId),
  );
  const row = tournament.standings.find((item) => item.user_id === userId);
  const finished =
    tournament.status === "finished" || tournament.status === "cancelled";
  const left = tournament.round_games - tournament.round_finished;
  if (finished && !row) return null;
  let title = tournament.can_join ? "Ishtirok etish" : "Ro‘yxat yopilgan";
  let text = tournament.can_join ? "" : "Yangi ishtirokchilar qabul qilinmaydi.";
  let icon = "Users";
  if (game) {
    title =
      ready && ready > 0
        ? `Tur ${ready} soniyadan keyin boshlanadi`
        : "Partiyangiz";
    text = `${game.white_id === userId ? "Oq" : "Qora"} bilan o‘ynaysiz · ${game.white_id === userId ? game.black : game.white}`;
    icon = "Swords";
  } else if (finished) {
    title =
      tournament.status === "cancelled"
        ? "Turnir bekor qilindi"
        : row
          ? `${row.rank}-o‘rin · ${pointsText(row.points)} ochko`
          : "Turnir yakunlandi";
    text = "";
    icon = "Trophy";
  } else if (row?.withdrawn) {
    title = "Siz tanaffusdasiz";
    text = tournament.can_join
      ? "Keyingi turdan davom etasiz."
      : "Qayta qo‘shilish yopilgan.";
    icon = "Pause";
  } else if (tournament.joined && tournament.status === "registration") {
    title = "Ro‘yxatdasiz";
    text = tournament.starts_at
      ? countdown === 0 && tournament.active_players < 2
        ? "Boshlash uchun kamida ikki o‘yinchi kerak."
        : ""
      : tournament.owner_id === userId ? "" : "Tashkilotchi boshlashi kutilmoqda.";
    icon = "CheckCircle2";
  } else if (tournament.joined && tournament.my_bye) {
    title = "Raqibsiz tur · +1 ochko";
    text = "";
    icon = "Pause";
  } else if (tournament.joined && current) {
    title = "Partiyangiz yakunlandi";
    text =
      left > 0
        ? `${left} ta partiya davom etmoqda.`
        : tournament.auto_rounds
          ? ""
          : "Keyingi turni tashkilotchi boshlaydi.";
    icon = "CheckCircle2";
  } else if (tournament.joined) {
    title = "Keyingi turdan o‘ynaysiz";
    text = "Joriy tur tugashi kutilmoqda.";
    icon = "Clock3";
  } else if (tournament.owner_id === userId) {
    title = "Ishtirok etmayapsiz";
    text = "";
    icon = "Trophy";
  }
  return (
    <Paper
      component="section"
      className={"tournament-seat" + (game ? " is-ready" : "")}
      aria-label="Turnirdagi holatingiz"
    >
      <div className="tournament-seat-heading" role="status">
        <span className="tournament-seat-icon">
          <Icon name={icon} size={22} />
        </span>
        <div>
          <h2>{title}</h2>
          {text && <p>{text}</p>}
        </div>
      </div>
      {game ? (
        <Button
          component={Link}
          to={`/play/${game.id}`}
          variant="contained"
          fullWidth
        >
          Partiyaga o‘tish
          <Icon name="ArrowRight" size={17} />
        </Button>
      ) : !finished && !tournament.joined && tournament.can_join ? (
        <Button
          variant="contained"
          fullWidth
          disabled={
            busy ||
            (!tournament.registered &&
              tournament.participants >= tournament.max_players)
          }
          onClick={onJoin}
        >
          {tournament.registered
            ? "Qayta qo‘shilish"
            : tournament.participants >= tournament.max_players
              ? "Ro‘yxat to‘lgan"
              : "Turnirga qo‘shilish"}
          <Icon name="UserPlus" size={17} />
        </Button>
      ) : null}
      {!game &&
        !finished &&
        (tournament.next_round_at ||
          (tournament.status === "registration" && tournament.starts_at)) && (
          <div
            className="tournament-round-countdown"
            role="timer"
            aria-label={
              tournament.status === "registration"
                ? "Turnir boshlanishigacha"
                : "Keyingi turgacha"
            }
          >
            <span>
              {tournament.status === "registration"
                ? "Startgacha"
                : "Keyingi tur"}
            </span>
            <strong>
              {countdown
                ? countdownText
                : tournament.status === "registration" &&
                    tournament.active_players < 2
                  ? "O‘yinchi kutilmoqda"
                  : "Boshlanmoqda…"}
            </strong>
          </div>
        )}
      {tournament.joined && !finished && (
        <Button fullWidth color="inherit" disabled={busy} onClick={onLeave}>
          {tournament.status === "registration"
            ? "Ro‘yxatdan chiqish"
            : "Turnirdan chiqish"}
        </Button>
      )}
    </Paper>
  );
}
