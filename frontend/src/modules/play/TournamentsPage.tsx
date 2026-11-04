import {
  TournamentListSkeleton,
  TournamentDetailSkeleton,
} from "./PlaySkeletons";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  Button,
  TextField,
  Select,
  MenuItem,
  Dialog,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";
import {
  PageIntro,
  ErrorMessage,
  Empty,
  Pill,
  SectionTitle,
} from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { useResource } from "../../shared/useResource";
import { DataTable } from "../../shared/DataTable";
import { api, post } from "../../shared/api";

interface Tournament {
  id: string;
  title: string;
  owner_id: number;
  status: string;
  rounds: number;
  current_round: number;
  minutes: number;
  increment: number;
  joined: boolean;
  my_game: string | null;
  standings: {
    user_id: number;
    name: string;
    points: number;
    buchholz: number;
    wins: number;
    byes: number;
  }[];
  games: {
    id: string;
    round: number;
    white: string;
    black: string;
    result: string;
    status: string;
  }[];
}
interface Summary {
  id: string;
  title: string;
  status: string;
  rounds: number;
  current_round: number;
  participants: number;
  minutes: number;
  increment: number;
}
export default function TournamentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, ensureUser } = useSession();
  const list = useResource<Summary[]>(id ? null : "/tournaments/");
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [create, setCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [rounds, setRounds] = useState(3);
  const [minutes, setMinutes] = useState(5);
  const [increment, setIncrement] = useState(3);
  const notify = useToast();
  useEffect(() => {
    if (!id) {
      setTournament(null);
      return;
    }
    let active = true;
    const load = () =>
      api<Tournament>(`/tournaments/${id}/`)
        .then((t) => {
          if (active) {
            setTournament(t);
            setError("");
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    load();
    const timer = window.setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);
  const act = async (kind: "create" | "join" | "advance" | "leave") => {
    setBusy(true);
    setError("");
    try {
      await ensureUser();
      let t: Tournament;
      if (kind === "create")
        t = await post<Tournament>("/tournaments/", {
          title,
          rounds,
          minutes,
          increment,
        });
      else if (kind === "leave")
        t = await api<Tournament>(`/tournaments/${id}/`, { method: "DELETE" });
      else
        t = await post<Tournament>(
          `/tournaments/${id}/${kind === "advance" ? "advance/" : ""}`,
        );
      setTournament(t);
      setCreate(false);
      if (kind === "create") navigate(`/play/tournaments/${t.id}`);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const statusName = (status: string) =>
    status === "registration"
      ? "Ro‘yxatdan o‘tish"
      : status === "active"
        ? "Davom etmoqda"
        : "Yakunlangan";
  return (
    <>
      <Link to={id ? "/play/tournaments" : "/play"} className="back-link">
        <Icon name="ArrowLeft" size={16} /> {id ? "Do‘stona turnirlar" : "O‘ynash"}
      </Link>
      <PageIntro
        eyebrow="TURNIRLAR"
        title={tournament?.title || "Do‘stona turnirlar"}
        description={
          tournament
            ? `${tournament.rounds} tur · ${tournament.minutes} + ${tournament.increment} · Do‘stona turnir. Ochko, Buxgolts va g‘alabalar bo‘yicha tartiblanadi.`
            : "Turnir yarating, do‘stlaringizni taklif qiling, natijalarni kuzating."
        }
        action={
          !id ? (
            <Button variant="contained" onClick={() => setCreate(true)}>
              Turnir yaratish
              <Icon name="Trophy" size={18} />
            </Button>
          ) : (
            <Button
              variant="outlined"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  notify("Turnir taklif havolasi nusxalandi.", "success");
                } catch {
                  notify("Havolani manzil satridan nusxalang.", "info");
                }
              }}
            >
              Taklif havolasi
              <Icon name="Copy" size={16} />
            </Button>
          )
        }
      />
      <ErrorMessage
        message={error || list.error}
        onRetry={list.error ? list.reload : undefined}
      />
      {!id ? (
        <>
          {list.loading && <TournamentListSkeleton />}
          {list.data?.length === 0 && (
            <Empty
              title="Hozircha turnir yo‘q"
              text="Do‘stlaringiz bilan o‘ynash uchun nom, tur soni va vaqt nazoratini tanlash kifoya."
            />
          )}
          <div className="tournament-list">
            {list.data?.map((t) => (
              <Paper
                component={Link}
                key={t.id}
                to={`/play/tournaments/${t.id}`}
                className="tournament-card panel"
              >
                <div className="tournament-icon">
                  <Icon name="Trophy" size={30} />
                </div>
                <div>
                  <Pill>{statusName(t.status)}</Pill>
                  <h3>{t.title}</h3>
                  <p>
                    {t.participants} ishtirokchi · {t.rounds} tur · {t.minutes}{" "}
                    + {t.increment}
                  </p>
                </div>
                <Icon name="ArrowUpRight" size={19} />
              </Paper>
            ))}
          </div>
        </>
      ) : !tournament ? (
        error ? null : (
          <TournamentDetailSkeleton />
        )
      ) : (
        <>
          <div className="tournament-toolbar">
            <Pill>{statusName(tournament.status)}</Pill>
            <span>
              {tournament.current_round} / {tournament.rounds} tur
            </span>
            {tournament.status === "registration" &&
              (!tournament.joined ? (
                <Button
                  variant="contained"
                  disabled={busy}
                  onClick={() => act("join")}
                >
                  Turnirga qo‘shilish
                </Button>
              ) : tournament.owner_id !== user?.id ? (
                <Button disabled={busy} onClick={() => act("leave")}>
                  Ro‘yxatdan chiqish
                </Button>
              ) : null)}
            {tournament.owner_id === user?.id &&
              tournament.status !== "finished" && (
                <Button
                  variant="contained"
                  disabled={
                    busy ||
                    tournament.standings.length < 2 ||
                    tournament.games.some((g) => g.status === "active")
                  }
                  onClick={() => act("advance")}
                >
                  {tournament.status === "registration"
                    ? "Turnirni boshlash"
                    : tournament.current_round === tournament.rounds
                      ? "Turnirni yakunlash"
                      : "Keyingi turni boshlash"}
                  <Icon name="ArrowRight" size={16} />
                </Button>
              )}
          </div>
          {tournament.my_game && (
            <Paper className="tournament-my-game" role="status">
              <Icon name="Swords" size={24} />
              <div>
                <strong>Partiyangiz tayyor</strong>
                <p>Soat ishlayapti. Doskaga o‘tib, o‘yinni boshlang.</p>
              </div>
              <Button component={Link} to={`/play/${tournament.my_game}`}>
                Partiyaga o‘tish
                <Icon name="ArrowRight" size={17} />
              </Button>
            </Paper>
          )}
          <DataTable label="Turnir ishtirokchilari va ochkolari">
            <Table className="tournament-standings">
              <TableHead>
                <TableRow>
                  <TableCell className="standing-rank">O‘rin</TableCell>
                  <TableCell>Shaxmatchi</TableCell>
                  <TableCell>Ochko</TableCell>
                  <TableCell>Buxgolts</TableCell>
                  <TableCell>G‘alaba</TableCell>
                  <TableCell>Raqibsiz tur</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tournament.standings.map((p, i) => (
                  <TableRow key={p.user_id}>
                    <TableCell>
                      <span className={`rank-badge rank-${i + 1}`}>
                        {i + 1}
                      </span>
                    </TableCell>
                    <TableCell>
                      {p.name}
                      {p.user_id === user?.id ? " · siz" : ""}
                      <small className="standing-mobile-facts">
                        Buxgolts {p.buchholz} · G‘alaba {p.wins}
                        {p.byes ? ` · Raqibsiz tur: ${p.byes}` : ""}
                      </small>
                    </TableCell>
                    <TableCell>
                      <strong>{p.points}</strong>
                    </TableCell>
                    <TableCell>{p.buchholz}</TableCell>
                    <TableCell>{p.wins}</TableCell>
                    <TableCell>{p.byes}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTable>
          {tournament.games.length > 0 && (
            <section className="home-section">
              <SectionTitle title="Tur partiyalari" />
              <Paper component="div" className="game-history">
                {tournament.games.map((g) => (
                  <Link
                    className="game-history-row"
                    key={g.id}
                    to={`/play/${g.id}`}
                  >
                    <Pill>{g.round}-tur</Pill>
                    <div>
                      <strong>
                        {g.white} — {g.black}
                      </strong>
                    </div>
                    <Pill>
                      {g.status === "finished" ? g.result : "O‘ynalmoqda"}
                    </Pill>
                    <Icon name="ArrowUpRight" size={16} />
                  </Link>
                ))}
              </Paper>
            </section>
          )}
          <div className="info-callout">
            <Icon name="CircleHelp" />
            <p>
              G‘alaba — 1, durang — ½ ochko. Ishtirokchilar soni toq bo‘lsa,
              bir kishi shu turda raqibsiz qoladi va bir ochko oladi.
              Juftlash imkon qadar avvalgi raqibni
              takrorlamaydi. Keyingi turni tashkilotchi barcha partiyalar
              yakunlangach boshlaydi.
            </p>
          </div>
        </>
      )}
      <Dialog
        open={create}
        onClose={() => setCreate(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Yangi turnir</DialogTitle>
        <DialogContent>
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              void act("create");
            }}
          >
            <TextField
              label="Turnir nomi"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              inputProps={{ minLength: 3, maxLength: 100 }}
            />
            <label className="field-label">
              Turlar soni
              <Select
                inputProps={{ "aria-label": "Turlar soni" }}
                value={rounds}
                onChange={(e) => setRounds(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <MenuItem key={n} value={n}>
                    {n} tur
                  </MenuItem>
                ))}
              </Select>
            </label>
            <div className="time-select">
              <label className="field-label">
                Daqiqa
                <Select
                  inputProps={{ "aria-label": "Daqiqa" }}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                >
                  {[1, 3, 5, 10, 15, 30].map((n) => (
                    <MenuItem key={n} value={n}>
                      {n}
                    </MenuItem>
                  ))}
                </Select>
              </label>
              <label className="field-label">
                Qo‘shimcha soniya
                <Select
                  inputProps={{ "aria-label": "Qo‘shimcha soniya" }}
                  value={increment}
                  onChange={(e) => setIncrement(Number(e.target.value))}
                >
                  {[0, 2, 3, 5, 10, 15].map((n) => (
                    <MenuItem key={n} value={n}>
                      +{n}
                    </MenuItem>
                  ))}
                </Select>
              </label>
            </div>
            <Button type="submit" variant="contained" disabled={busy}>
              Turnir yaratish
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
