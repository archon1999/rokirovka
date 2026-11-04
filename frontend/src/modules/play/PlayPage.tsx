import { pageIntros } from "../../shared/pageIntros";
import { ChessIllustration } from "../../shared/ChessIllustration";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  MenuItem,
  TextField,
  Typography,
  ButtonBase,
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
import { initialTimeControl, timePresets } from "./time-controls";
import { useToast } from "../../app/providers/Toast";
import { uzbekDate } from "../../shared/date";

const playModes: SetupMode[] = [
  {
    value: "computer",
    title: "Kompyuter bilan",
    description: "Stockfish · 6 daraja",
    icon: "Swords",
  },
  {
    value: "friend",
    title: "Do‘st bilan",
    description: "Havola yuborib taklif qiling",
    icon: "Users",
  },
  {
    value: "rated",
    title: "Raqib topish",
    description: "Reytingli onlayn partiya",
    icon: "Trophy",
  },
  {
    value: "local",
    title: "Bir doskada",
    description: "Ikki kishi, bitta qurilma",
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
  const { user, ensureUser, loading: sessionLoading } = useSession();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode = ["computer", "friend", "rated", "local"].includes(
    params.get("mode") || "",
  )
    ? params.get("mode")!
    : "computer";
  const [color, setColor] = useState("white");
  const [level, setLevel] = useState(3);
  const initial = initialTimeControl(params);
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
        }
      }
    }, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [waiting, minutes, increment, navigate, notify]);
  const start = async () => {
    if (creating.current || sessionLoading) return;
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
        if (data.game) navigate(`/play/${data.game.id}`);
        else setWaiting(true);
      } else {
        const game = await post<Game>("/games/", config);
        navigate(`/play/${game.id}`);
      }
    } catch (e) {
      notify((e as Error).message);
    } finally {
      creating.current = false;
      setBusy(false);
    }
  };
  return (
    <>
      <PageIntro
        eyebrow="O‘YIN"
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
            <ChessIllustration variant={mode === "computer" ? "strategy" : "castle"} className="setup-chess-illustration" />
            <Typography component="h2" id="play-setup-title">
              {playTitles[mode]}
            </Typography>
            <Typography component="p">
              {mode === "computer"
                ? "O‘zingizga mos daraja va vaqtni tanlang."
                : mode === "friend"
                  ? "Taklif havolasini do‘stingizga yuborasiz."
                  : mode === "rated"
                    ? "Bir xil vaqt tanlagan o‘yinchi bilan juftlanasiz."
                    : "Bitta qurilmada navbat bilan yuring. Vaqt cheklanmaydi."}
            </Typography>
          </div>
          <div className="setup-card-body">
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
              <Box component="fieldset" className="setup-fieldset">
                <Typography component="legend">Dona rangi</Typography>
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
              </Box>
            )}
            {mode !== "local" && (
              <Box component="fieldset" className="setup-fieldset">
                <Typography component="legend">Vaqt nazorati</Typography>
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
              </Box>
            )}
            {mode === "local" && (
              <div className="setup-local-note">
                <Icon name="Users" size={24} />
                <div>
                  <strong>Ikki kishi, bir doska</strong>
                  <p>
                    Oq birinchi yuradi. Har bir yurishdan keyin navbat ikkinchi
                    o‘yinchiga o‘tadi.
                  </p>
                </div>
              </div>
            )}
            {mode === "rated" && (!user || user.is_guest) && (
              <Typography component="p" className="setup-account-note">
                <Icon name="UserRound" size={16} />
                Reytingli partiya uchun akkauntga kiring.
              </Typography>
            )}
          </div>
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
                disabled={busy || sessionLoading}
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
              <Link
                className="game-history-row"
                to={`/play/${game.id}`}
                key={game.id}
              >
                <Icon name="Swords" />
                <div>
                  <strong>
                    {game.white.name} — {game.black.name}
                  </strong>
                  <small>
                    {uzbekDate(game.created_at)} · {game.san.length} yarim
                    yurish
                  </small>
                </div>
                <Pill>
                  {game.status === "finished"
                    ? game.result
                    : game.status === "waiting"
                      ? "Taklif"
                      : "Davom etmoqda"}
                </Pill>
                <Icon name="ArrowUpRight" size={16} />
              </Link>
            ))}
          </Paper>
        </section>
      )}
    </>
  );
}
