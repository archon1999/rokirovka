import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  TextField,
  Tooltip,
} from "@mui/material";
import {
  TournamentDetailSkeleton,
  TournamentListSkeleton,
} from "./PlaySkeletons";
import { PageIntro, ErrorMessage, Empty } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { post } from "../../shared/api";
import { searchText } from "../../shared/text";
import { uzbekDate } from "../../shared/date";
import { TournamentForm } from "./tournaments/TournamentForm";
import { TournamentStandings } from "./tournaments/TournamentStandings";
import { TournamentGames } from "./tournaments/TournamentGames";
import { TournamentSeat } from "./tournaments/TournamentSeat";
import { useTournament, useTournamentList } from "./tournaments/useTournament";
import {
  pointsText,
  statusLabel,
  type Tournament,
  type TournamentSettings,
} from "./tournaments/types";

export default function TournamentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, ensureUser } = useSession();
  const list = useTournamentList(!id, user?.id);
  const { data: tournament, error, busy, act, reload } = useTournament(id);
  const [form, setForm] = useState<"create" | "edit" | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [confirm, setConfirm] = useState<"cancel" | "leave" | null>(null);
  const pending = useRef(false);
  const notify = useToast();
  useEffect(() => {
    setForm(null);
    setConfirm(null);
  }, [id]);
  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === "q" });
  };
  const save = async (settings: TournamentSettings) => {
    if (pending.current) return;
    pending.current = true;
    setFormBusy(true);
    try {
      if (form === "edit") {
        if (await act("edit", settings)) {
          setForm(null);
          notify("Turnir sozlamalari saqlandi.", "success");
        }
      } else {
        await ensureUser();
        const result = await post<Tournament>("/tournaments/", settings);
        setForm(null);
        navigate(`/play/tournaments/${result.id}`);
      }
    } catch (e) {
      notify((e as Error).message);
    } finally {
      pending.current = false;
      setFormBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        window.location.origin + `/play/tournaments/${id}`,
      );
      notify("Turnir taklif havolasi nusxalandi.", "success");
    } catch {
      notify("Taklif havolasini pastdagi maydondan nusxalang.", "info");
    }
  };
  const query = params.get("q") || "";
  const filter = params.get("filter") || "open";
  const tournaments = (list.data || []).filter((item) => {
    const matches = searchText(`${item.title} ${item.owner_name}`).includes(
      searchText(query),
    );
    const allowed =
      filter === "all"
        ? true
        : filter === "mine"
          ? item.mine
          : filter === "finished"
            ? ["finished", "cancelled"].includes(item.status)
            : ["registration", "active"].includes(item.status);
    return matches && allowed;
  });
  const owner = tournament?.owner_id === user?.id;
  const finished =
    tournament && ["finished", "cancelled"].includes(tournament.status);
  const winners =
    tournament?.standings.filter((row) =>
      tournament.winner_ids.includes(row.user_id),
    ) || [];
  return (
    <>
      <Link to={id ? "/play/tournaments" : "/play"} className="back-link">
        <Icon name="ArrowLeft" size={16} />
        {id ? "Do‘stona turnirlar" : "O‘ynash"}
      </Link>
      {id && !tournament && !error ? (
        <TournamentDetailSkeleton />
      ) : (
        <>
          <PageIntro
            eyebrow={id ? "SWISS TURNIRI" : "DO‘STLAR BILAN"}
            title={tournament?.title || "Do‘stona turnirlar"}
            description={
              tournament?.description ||
              (id
                ? finished
                  ? "Tur natijalari va partiyalar arxivi."
                  : `${tournament?.rounds || 3} turlik do‘stona Swiss turniri.`
                : "Turnir yarating, havolani ulashing va birga o‘ynang.")
            }
            action={
              !id ? (
                <Button variant="contained" onClick={() => setForm("create")}>
                  <Icon name="Trophy" size={18} />
                  Turnir yaratish
                </Button>
              ) : (
                tournament && (
                  <Tooltip
                    title={
                      finished
                        ? "Natijalar va partiyalarni qayta ochishingiz mumkin"
                        : "Sahifadagi ma’lumotlar avtomatik yangilanadi"
                    }
                  >
                    <span className="tournament-live-indicator">
                      <i />
                      {finished ? "Natijalar saqlangan" : "Jonli yangilanish"}
                    </span>
                  </Tooltip>
                )
              )
            }
          />
          <ErrorMessage
            message={id ? error : list.error}
            onRetry={id ? reload : list.reload}
          />
          {!id ? (
            <>
              <div className="tournament-list-tools">
                <TextField
                  type="search"
                  size="small"
                  placeholder="Turnir yoki tashkilotchi"
                  value={query}
                  onChange={(event) => updateFilter("q", event.target.value)}
                  slotProps={{
                    htmlInput: { "aria-label": "Turnirlarni qidirish" },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Icon name="Search" size={18} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  select
                  size="small"
                  value={filter}
                  slotProps={{
                    htmlInput: { "aria-label": "Turnirlar filtri" },
                  }}
                  onChange={(event) =>
                    updateFilter("filter", event.target.value)
                  }
                >
                  <MenuItem value="open">Ochiq turnirlar</MenuItem>
                  <MenuItem value="mine">Mening turnirlarim</MenuItem>
                  <MenuItem value="finished">Yakunlangan</MenuItem>
                  <MenuItem value="all">Barcha turnirlar</MenuItem>
                </TextField>
                <Tooltip title="Ro‘yxatni yangilash">
                  <IconButton
                    aria-label="Turnirlar ro‘yxatini yangilash"
                    onClick={list.reload}
                  >
                    <Icon name="RotateCcw" size={18} />
                  </IconButton>
                </Tooltip>
              </div>
              {!list.data && !list.error ? (
                <TournamentListSkeleton />
              ) : tournaments.length ? (
                <div className="tournament-event-list">
                  {tournaments.map((item) => (
                    <Paper key={item.id}>
                      <ButtonBase
                        component={Link}
                        to={`/play/tournaments/${item.id}`}
                        className="tournament-event-row"
                      >
                        <span className="tournament-event-icon">
                          <Icon name="Trophy" size={22} />
                        </span>
                        <div className="tournament-event-name">
                          <span
                            className={"tournament-state is-" + item.status}
                          >
                            {statusLabel(item.status)}
                          </span>
                          <h2>{item.title}</h2>
                          <p>
                            {item.owner_name}
                            {item.mine ? " · sizning turniringiz" : ""}
                          </p>
                        </div>
                        <div className="tournament-event-facts">
                          <span>
                            <Icon name="Clock3" size={15} />
                            {item.minutes} + {item.increment}
                          </span>
                          <span>
                            <Icon name="Users" size={15} />
                            {item.participants} / {item.max_players}
                          </span>
                          <span>
                            <Icon name="Layers" size={15} />
                            {item.current_round
                              ? `${item.current_round} / `
                              : ""}
                            {item.rounds} tur
                          </span>
                        </div>
                        <Icon name="ArrowUpRight" size={19} />
                      </ButtonBase>
                    </Paper>
                  ))}
                </div>
              ) : (
                !list.error && (
                  <div className="tournament-empty">
                    <Empty
                      title={
                        query || filter === "mine"
                          ? "Mos turnir topilmadi"
                          : filter === "finished"
                            ? "Hozircha yakunlangan turnir yo‘q"
                            : "Yangi turnirni siz boshlang"
                      }
                      text={
                        query
                          ? "Boshqa nom bilan qidiring yoki filtrni o‘zgartiring."
                          : "3 + 2 blits, 5 + 3 yoki 10 + 5 rapid. Do‘stlaringizga havola yuborish kifoya."
                      }
                    />
                    {!query && (
                      <Button
                        onClick={() => setForm("create")}
                        variant="contained"
                      >
                        Turnir yaratish
                        <Icon name="ArrowRight" size={17} />
                      </Button>
                    )}
                  </div>
                )
              )}
              <div className="tournament-world-link">
                <Icon name="Globe" size={18} />
                <span>Professional musobaqalarni izlayapsizmi?</span>
                <Button component={Link} to="/tournaments">
                  Shaxmat olamidagi turnirlar
                  <Icon name="ArrowUpRight" size={15} />
                </Button>
              </div>
            </>
          ) : (
            tournament && (
              <>
                <div className="tournament-overview">
                  <span className={"tournament-state is-" + tournament.status}>
                    {statusLabel(tournament.status)}
                  </span>
                  <span>
                    <Icon name="Clock3" size={16} />
                    {tournament.minutes} + {tournament.increment}
                  </span>
                  <span>
                    <Icon name="Users" size={16} />
                    {finished
                      ? `${tournament.participants} ishtirokchi`
                      : `${tournament.active_players} / ${tournament.max_players} faol`}
                  </span>
                  <span>
                    <Icon name="Layers" size={16} />
                    {tournament.current_round
                      ? `${tournament.current_round} / `
                      : ""}
                    {tournament.rounds} tur
                  </span>
                  <span>
                    <Icon
                      name={tournament.auto_rounds ? "Zap" : "UserRound"}
                      size={16}
                    />
                    {tournament.auto_rounds
                      ? "Avtomatik turlar"
                      : "Tashkilotchi boshqaradi"}
                  </span>
                </div>
                {tournament.status === "finished" && (
                  <Paper className="tournament-finish-banner">
                    <span>
                      <Icon name="Trophy" size={29} />
                    </span>
                    <div>
                      <small>TURNIR YAKUNLANDI</small>
                      <h2>
                        {winners.length > 1
                          ? "Birinchi o‘rin bo‘lishildi"
                          : winners[0]?.name || "Natijalar tayyor"}
                      </h2>
                      <p>
                        {winners.length > 1
                          ? winners
                              .slice(0, 3)
                              .map((row) => row.name)
                              .join(" · ") +
                            (winners.length > 3
                              ? ` · yana ${winners.length - 3} kishi`
                              : "")
                          : winners[0]
                            ? `${pointsText(winners[0].points)} ochko · Buxgolts ${pointsText(winners[0].buchholz)}`
                            : ""}
                        {tournament.finish_reason === "no_pairings"
                          ? " · Barcha mavjud juftliklar o‘ynaldi."
                          : tournament.finish_reason === "not_enough_players"
                            ? " · Keyingi tur uchun faol o‘yinchilar yetarli emas."
                            : ""}
                      </p>
                    </div>
                    <Button
                      component="a"
                      href={`/api/tournaments/${id}/pgn/`}
                      download
                    >
                      <Icon name="Download" size={17} />
                      PGN
                    </Button>
                  </Paper>
                )}
                <div className="tournament-layout">
                  <div className="tournament-main-column">
                    {tournament.status === "active" && (
                      <div className="tournament-round-progress">
                        <div>
                          <strong>{tournament.current_round}-tur</strong>
                          <span>
                            {tournament.round_finished} /{" "}
                            {tournament.round_games} partiya yakunlandi
                          </span>
                        </div>
                        <LinearProgress
                          variant="determinate"
                          value={
                            tournament.round_games
                              ? (tournament.round_finished /
                                  tournament.round_games) *
                                100
                              : 0
                          }
                        />
                      </div>
                    )}
                    <TournamentStandings
                      tournament={tournament}
                      userId={user?.id}
                    />
                    <TournamentGames tournament={tournament} />
                  </div>
                  <aside className="tournament-side-column">
                    <TournamentSeat
                      tournament={tournament}
                      userId={user?.id}
                      busy={busy}
                      onJoin={() => void act("join")}
                      onLeave={() =>
                        tournament.status === "registration"
                          ? void act("leave")
                          : setConfirm("leave")
                      }
                    />
                    {owner && !finished && (
                      <Paper className="tournament-host">
                        <h2>
                          <Icon name="Settings2" size={17} />
                          Tashkilotchi uchun
                        </h2>
                        <Button
                          variant="contained"
                          fullWidth
                          disabled={busy || !tournament.can_advance}
                          onClick={() => void act("advance")}
                        >
                          {tournament.status === "registration"
                            ? tournament.starts_at
                              ? "Hoziroq boshlash"
                              : "Turnirni boshlash"
                            : "Keyingi turni boshlash"}
                          <Icon name="Play" size={17} />
                        </Button>
                        {!tournament.can_advance && (
                          <p>
                            {tournament.active_players < 2
                              ? "Boshlash uchun kamida ikki ishtirokchi kerak."
                              : "Joriy turdagi barcha partiyalar tugashi kerak."}
                          </p>
                        )}
                        {tournament.status === "registration" && (
                          <Button
                            fullWidth
                            disabled={busy}
                            onClick={() => setForm("edit")}
                          >
                            <Icon name="SlidersHorizontal" size={16} />
                            Sozlamalarni o‘zgartirish
                          </Button>
                        )}
                        <Button
                          fullWidth
                          color="inherit"
                          disabled={busy}
                          onClick={() => setConfirm("cancel")}
                        >
                          Turnirni bekor qilish
                        </Button>
                      </Paper>
                    )}
                    <Paper className="tournament-invite">
                      <h2>
                        <Icon name="Copy" size={17} />
                        Taklif havolasi
                      </h2>
                      <TextField
                        fullWidth
                        size="small"
                        value={
                          window.location.origin + `/play/tournaments/${id}`
                        }
                        slotProps={{
                          htmlInput: { "aria-label": "Turnir taklif havolasi" },
                          input: {
                            readOnly: true,
                            endAdornment: (
                              <InputAdornment position="end">
                                <Tooltip title="Taklif havolasini nusxalash">
                                  <IconButton
                                    aria-label="Turnir taklif havolasini nusxalash"
                                    onClick={() => void copy()}
                                  >
                                    <Icon name="Copy" size={17} />
                                  </IconButton>
                                </Tooltip>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    </Paper>
                    <Paper className="tournament-rules">
                      <h2>
                        <Icon name="CircleHelp" size={18} />
                        Turnir haqida
                      </h2>
                      <dl>
                        <div>
                          <dt>Tashkilotchi</dt>
                          <dd>{tournament.owner_name}</dd>
                        </div>
                        <div>
                          <dt>Tizim</dt>
                          <dd>Swiss · do‘stona</dd>
                        </div>
                        <div>
                          <dt>Ochko</dt>
                          <dd>1 / ½ / 0</dd>
                        </div>
                        <div>
                          <dt>Turlar oralig‘i</dt>
                          <dd>
                            {tournament.auto_rounds
                              ? `${tournament.round_interval} soniya`
                              : "Qo‘lda"}
                          </dd>
                        </div>
                        <div>
                          <dt>Yaratilgan</dt>
                          <dd>{uzbekDate(tournament.created_at)}</dd>
                        </div>
                      </dl>
                      <Accordion disableGutters>
                        <AccordionSummary
                          expandIcon={<Icon name="ChevronDown" size={16} />}
                        >
                          Qoidalar va hisoblash
                        </AccordionSummary>
                        <AccordionDetails>
                          <p>
                            G‘alaba — 1, durang — ½, mag‘lubiyat — 0 ochko.
                            Raqibsiz tur — 1 ochko.
                          </p>
                          <p>
                            Avval ochko, keyin raqiblarning jami ochkosi —
                            Buxgolts, so‘ng g‘alabalar soni hisoblanadi. Bular
                            ham teng bo‘lsa, o‘rin bo‘lishiladi.
                          </p>
                          <p>
                            Har turda yangi raqib tanlanadi. Yangi o‘yinchi
                            turnirning yarmigacha qo‘shilishi mumkin; o‘tkazib
                            yuborgan turlariga ochko berilmaydi.
                          </p>
                          <p>
                            Birinchi yurishga 60 soniya. Yurish qilmagan
                            o‘yinchi keyingi turlardan chiqariladi va qayta
                            qo‘shilishi mumkin. Do‘stona partiyalar reytingni
                            o‘zgartirmaydi.
                          </p>
                        </AccordionDetails>
                      </Accordion>
                      {tournament.games.length > 0 && (
                        <Button
                          component="a"
                          href={`/api/tournaments/${id}/pgn/`}
                          download
                          fullWidth
                        >
                          <Icon name="Download" size={16} />
                          Barcha partiyalarni yuklab olish
                        </Button>
                      )}
                    </Paper>
                  </aside>
                </div>
              </>
            )
          )}
        </>
      )}
      {form && (
        <TournamentForm
          key={`${form}-${id || "new"}`}
          initial={form === "edit" ? tournament || undefined : undefined}
          busy={formBusy || busy}
          onClose={() => setForm(null)}
          onSave={(settings) => void save(settings)}
        />
      )}
      <Dialog
        open={!!confirm}
        onClose={() => {
          if (!busy) setConfirm(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          {confirm === "cancel"
            ? "Turnirni bekor qilasizmi?"
            : "Turnirdan chiqasizmi?"}
        </DialogTitle>
        <DialogContent>
          <p>
            {confirm === "cancel"
              ? "Faol partiyalar bekor qilinadi. Yakunlangan partiyalar va natijalar arxivda qoladi."
              : "Faol partiyangiz bo‘lsa, unda taslim bo‘lasiz. Keyingi turlarda juftlanmaysiz; vaqt bo‘lsa qayta qo‘shilishingiz mumkin."}
          </p>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)} disabled={busy}>
            Qaytish
          </Button>
          <Button
            color="error"
            disabled={busy}
            onClick={async () => {
              if (await act(confirm === "cancel" ? "cancel" : "leave"))
                setConfirm(null);
            }}
          >
            {confirm === "cancel"
              ? "Turnirni bekor qilish"
              : "Turnirdan chiqish"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
