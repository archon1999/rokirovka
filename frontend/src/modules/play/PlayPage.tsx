import { pageIntros } from "../../shared/pageIntros";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  FormControl,
  FormLabel,
  Button,
  MenuItem,
  TextField,
  Typography,
  ButtonBase,
  IconButton,
  Tooltip,
  Paper,
} from "@mui/material";
import { Icon } from "../../shared/Icon";
import { PageIntro, ErrorMessage, SectionTitle, Pill } from "../../shared/ui";
import { useSession } from "../../app/Session";
import { useResource } from "../../shared/useResource";
import { api, post } from "../../shared/api";
import type { Game } from "./types";
import { authLink } from "../../shared/navigation";

import { SetupModePicker, type SetupMode } from "../../shared/SetupModePicker";
import { readSetup, rememberSetup, timePresets } from "./time-controls";
import { useToast } from "../../app/providers/Toast";
import { uzbekDate, uzbekDateTime } from "../../shared/date";

const playModes: SetupMode[] = [
  {
    value: "computer",
    title: "Kompyuter bilan",
    icon: "Swords",
  },
  {
    value: "friend",
    title: "Do‘st bilan",
    icon: "Users",
  },
  {
    value: "rated",
    title: "Raqib topish",
    icon: "Trophy",
  },
  {
    value: "local",
    title: "Bir doskada",
    icon: "Grid2X2",
  },
];
const playTitles: Record<string, string> = {
  computer: "Stockfish bilan o‘ynash",
  friend: "Do‘st bilan partiya",
  rated: "Onlayn raqib topish",
  local: "Bir doskada o‘ynash",
};

export default function PlayPage() {
  const { user, ensureUser, refresh, loading: sessionLoading } = useSession();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode = ["computer", "friend", "rated", "local"].includes(
    params.get("mode") || "",
  )
    ? params.get("mode")!
    : "computer";
  const [initial] = useState(() => readSetup(params));
  const [color, setColor] = useState(initial.color);
  const [level, setLevel] = useState(initial.level);
  const [minutes, setMinutes] = useState(initial.minutes);
  const [increment, setIncrement] = useState(initial.increment);
  const [customTime, setCustomTime] = useState(
    !timePresets.some(
      (p) => p.minutes === initial.minutes && p.increment === initial.increment,
    ),
  );
  const creating = useRef(false);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const notify = useToast();
  const history = useResource<Game[]>(user ? "/games/" : null, user?.id || 0);
  const config = { mode, color, level, minutes, increment };
  const liveMode = mode === "friend" || mode === "rated";
  const until = liveMode && user?.live_play_until && Date.parse(user.live_play_until) > Date.now()
    ? user.live_play_until : null;
  useEffect(() => {
    if (!until) return;
    const update = () => { if (!document.hidden) void refresh().catch(() => {}); };
    const timer = window.setInterval(update, 15000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, [until, refresh]);
  useEffect(() => {
    if (!waiting) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const data = await post<{ game: Game | null }>("/matchmaking/", {
          minutes,
          increment,
        });
        if (data.game && !cancelled) {
          setWaiting(false);
          navigate(`/play/${data.game.id}`);
        }
      } catch (e) {
        if (!cancelled) {
          notify((e as Error).message);
          setWaiting(false);
          void refresh().catch(() => {});
        }
      }
    }, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [waiting, minutes, increment, navigate, notify, refresh]);
  const start = async () => {
    if (creating.current || sessionLoading || until) return;
    if (mode === "rated" && (!user || user.is_guest)) {
      navigate(
        authLink(
          "login",
          "/play?" +
            new URLSearchParams({
              mode: "rated",
              minutes: String(minutes),
              increment: String(increment),
            }),
        ),
      );
      return;
    }
    creating.current = true;
    setBusy(true);
    try {
      await ensureUser();
      if (mode === "rated") {
        const data = await post<{ game: Game | null }>("/matchmaking/", config);
        rememberSetup(config);
        if (data.game) navigate(`/play/${data.game.id}`);
        else setWaiting(true);
      } else {
        const game = await post<Game>("/games/", config);
        if (mode !== "local") rememberSetup(config);
        navigate(`/play/${game.id}`);
      }
    } catch (e) {
      notify((e as Error).message);
      if (liveMode) void refresh().catch(() => {});
    } finally {
      creating.current = false;
      setBusy(false);
    }
  };
  return (
    <>
      <PageIntro
        {...pageIntros["/play"]}
        action={
          <Button component={Link} to="/analysis" variant="outlined">
            <Icon name="Focus" size={18} />
            Tahlil doskasi
          </Button>
        }
      />
      <div className="activity-setup">
        <aside className="setup-sidebar">
          <SetupModePicker
            label="O‘yin turi"
            modes={playModes}
            value={mode}
            disabled={busy || waiting}
            onChange={(value) => {
              setParams({ mode: value });
            }}
          />
          <div className="setup-secondary-links">
            <Button
              component={Link}
              to="/play/tournaments"
              size="small"
              color="inherit"
            >
              <Icon name="Trophy" size={16} />
              Do‘stona turnirlar
            </Button>
            <Button component={Link} to="/games" size="small" color="inherit">
              <Icon name="Grid2X2" size={16} />
              O‘quv o‘yinlari
            </Button>
          </div>
        </aside>
        <Paper
          component="form"
          className="setup-card"
          onSubmit={(event) => {
            event.preventDefault();
            void start();
          }}
          aria-labelledby="play-setup-title"
        >
          <div className="setup-card-header">
            <Typography component="h2" id="play-setup-title">
              {playTitles[mode]}
            </Typography>
            {until ? (
              <Typography component="p" role="status">Halol o‘yin tekshiruvi sababli jonli o‘yin {uzbekDateTime(until)} gacha cheklangan (Toshkent vaqti).</Typography>
            ) : mode !== "computer" && (
              <Typography component="p">
                {mode === "friend"
                  ? "O‘yin yaratilgach, taklif havolasi beriladi."
                  : mode === "rated"
                    ? "Bir xil vaqt nazoratini tanlagan raqib qidiriladi."
                    : "Ikki kishi, bitta qurilma. Vaqt cheklanmagan."}
              </Typography>
            )}
          </div>
          {mode !== "local" && <div className="setup-card-body">
            {mode === "computer" && (
              <TextField
                select
                className="setup-field"
                label="Kompyuter darajasi"
                value={level}
                fullWidth
                size="small"
                disabled={busy || waiting}
                onChange={(event) => setLevel(Number(event.target.value))}
              >
                {[
                  "Boshlang‘ich",
                  "O‘rganayotgan",
                  "Havaskor",
                  "Tajribali",
                  "Kuchli",
                  "Eng kuchli",
                ].map((title, index) => (
                  <MenuItem key={title} value={index + 1}>
                    {index + 1} · {title}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {mode !== "rated" && mode !== "local" && (
              <FormControl component="fieldset" className="setup-fieldset">
                <FormLabel component="legend">Dona rangi</FormLabel>
                <div className="setup-colors">
                  {[
                    ["white", "Oq"],
                    ["random", "Tasodifiy"],
                    ["black", "Qora"],
                  ].map(([value, title]) => (
                    <ButtonBase
                      type="button"
                      key={value}
                      className={
                        "setup-color" + (color === value ? " is-selected" : "")
                      }
                      aria-pressed={color === value}
                      disabled={busy || waiting}
                      onClick={() => setColor(value)}
                    >
                      {value === "random" ? (
                        <Icon name="Shuffle" size={16} />
                      ) : (
                        <span
                          className={
                            value === "white" ? "white-dot" : "black-dot"
                          }
                        />
                      )}
                      {title}
                    </ButtonBase>
                  ))}
                </div>
              </FormControl>
            )}
            {mode !== "local" && (
              <FormControl component="fieldset" className="setup-fieldset">
                <FormLabel component="legend">Vaqt nazorati</FormLabel>
                <div className="setup-time-presets">
                  {timePresets.map((preset) => (
                    <ButtonBase
                      type="button"
                      key={preset.minutes + "+" + preset.increment}
                      className={
                        "setup-time-preset" +
                        (minutes === preset.minutes &&
                        increment === preset.increment
                          ? " is-selected"
                          : "")
                      }
                      aria-pressed={
                        minutes === preset.minutes &&
                        increment === preset.increment
                      }
                      disabled={busy || waiting}
                      onClick={() => {
                        setMinutes(preset.minutes);
                        setIncrement(preset.increment);
                        setCustomTime(false);
                      }}
                    >
                      <strong>
                        {preset.minutes} <span>+</span> {preset.increment}
                      </strong>
                      <span>{preset.title}</span>
                    </ButtonBase>
                  ))}
                </div>
                <Accordion
                  className="setup-custom-time"
                  disableGutters
                  expanded={customTime}
                  disabled={busy || waiting}
                  onChange={(_, expanded) => setCustomTime(expanded)}
                >
                  <AccordionSummary
                    expandIcon={<Icon name="ChevronDown" size={15} />}
                  >
                    Vaqtni sozlash
                  </AccordionSummary>
                  <AccordionDetails>
                    <TextField
                      select
                      label="Daqiqa"
                      size="small"
                      value={minutes}
                      disabled={busy || waiting}
                      onChange={(event) =>
                        setMinutes(Number(event.target.value))
                      }
                    >
                      {[1, 3, 5, 10, 15, 30].map((n) => (
                        <MenuItem key={n} value={n}>
                          {n} daqiqa
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      label="Har yurishga"
                      size="small"
                      value={increment}
                      disabled={busy || waiting}
                      onChange={(event) =>
                        setIncrement(Number(event.target.value))
                      }
                    >
                      {[0, 2, 3, 5, 10, 15].map((n) => (
                        <MenuItem key={n} value={n}>
                          +{n} soniya
                        </MenuItem>
                      ))}
                    </TextField>
                  </AccordionDetails>
                </Accordion>
              </FormControl>
            )}
            {mode === "rated" && (!user || user.is_guest) && (
              <Typography component="p" className="setup-account-note">
                <Icon name="UserRound" size={16} />
                Reytingli partiya uchun akkauntga kiring.
              </Typography>
            )}
          </div>}
          {waiting ? (
            <div className="setup-match-waiting" role="status">
              <div>
                <span className="waiting-pulse" />
                <strong>Raqib qidirilmoqda</strong>
                <p>
                  {minutes} + {increment} · Juftlik topilgach doska ochiladi.
                </p>
              </div>
              <Button
                type="button"
                color="inherit"
                onClick={async () => {
                  try {
                    await api("/matchmaking/", { method: "DELETE" });
                    setWaiting(false);
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
              >
                Qidiruvni to‘xtatish
              </Button>
            </div>
          ) : (
            <div className="setup-footer">
              <div className="setup-selection-summary">
                <Icon name={mode === "local" ? "Users" : "Clock3"} size={18} />
                <div>
                  <strong>
                    {mode === "local"
                      ? "Vaqtsiz partiya"
                      : `${minutes} + ${increment}`}
                  </strong>
                  <span>
                    {mode === "computer"
                      ? `${level}-daraja · ${color === "white" ? "Oq" : color === "black" ? "Qora" : "Tasodifiy rang"}`
                      : mode === "friend"
                        ? "Havola orqali taklif"
                        : mode === "rated"
                          ? "Reytingli partiya"
                          : "Bitta qurilmada"}
                  </span>
                </div>
              </div>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={busy || sessionLoading || !!until}
              >
                {busy
                  ? "Tayyorlanmoqda…"
                  : mode === "friend"
                    ? "Taklif yaratish"
                    : mode === "rated"
                      ? !user || user.is_guest
                        ? "Akkauntga kirish"
                        : "Raqib qidirish"
                      : "O‘yinni boshlash"}
                <Icon name="ArrowRight" size={18} />
              </Button>
            </div>
          )}
        </Paper>
      </div>
      <ErrorMessage
        message={
          history.error
            ? "Partiyalar tarixini yuklab bo‘lmadi. " + history.error
            : ""
        }
        onRetry={history.reload}
      />
      {history.data && history.data.length > 0 && (
        <section className="home-section">
          <SectionTitle title="So‘nggi partiyalaringiz" />
          <Paper component="div" className="game-history">
            {history.data.slice(0, 8).map((game) => (
              <div className="game-history-entry" key={game.id}>
                <Link className="game-history-row" to={`/play/${game.id}`}>
                  <Icon name="Swords" />
                  <div>
                    <strong>{game.white.name} — {game.black.name}</strong>
                    <small>
                      {uzbekDate(game.created_at)}
                      {game.san.length > 0 && ` · ${Math.ceil(game.san.length / 2)} yurish`}
                    </small>
                  </div>
                  <Pill>
                    {game.status === "finished"
                      ? game.result === "*" ? "Bekor qilindi" : game.result === "1/2-1/2" ? "½–½" : game.result
                      : game.status === "waiting" ? "Taklif" : "Davom etish"}
                  </Pill>
                  {game.status !== "finished" && <Icon name="ArrowUpRight" size={16} />}
                </Link>
                {game.status === "finished" && game.san.length > 0 && (
                  <Tooltip title="Partiyani tahlil qilish">
                    <IconButton component={Link} to={`/analysis?game=${game.id}`}
                      aria-label={`${game.white.name} — ${game.black.name} partiyasini tahlil qilish`}>
                      <Icon name="Focus" size={19} />
                    </IconButton>
                  </Tooltip>
                )}
              </div>
            ))}
          </Paper>
        </section>
      )}
    </>
  );
}
