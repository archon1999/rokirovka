import { pageIntros } from "../../shared/pageIntros";
import { ChessIllustration } from "../../shared/ChessIllustration";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Button,
  MenuItem,
  TextField,
  Paper,
  Typography,
  List,
  ListItem,
} from "@mui/material";
import { PageIntro, ErrorMessage, Pill } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { useResource } from "../../shared/useResource";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { post } from "../../shared/api";
import type { Dashboard, Run, TrainingCatalog } from "../../shared/types";
import { SkeletonLayout, SkText, SkField } from "../../shared/LoadingSkeleton";
import { TopicsSkeleton } from "./SetupSkeleton";
import { trainingLaunch, trainingName as modeName } from "../../shared/training";
import { TrainingSession } from "./TrainingSession";
import { SetupModePicker } from "../../shared/SetupModePicker";
import { FocusHeader } from "../../shared/FocusHeader";
import { WorkspaceSkeleton } from "../play/PlaySkeletons";

const modes = [
  {
    key: "practice",
    title: "O‘z darajangizda",
    subtitle: "Reyting va mavzular",
    description:
      "Sizning darajangizga yaqin vaziyatlar. Birinchi mustaqil urinish reytingga ta’sir qiladi.",
    icon: "Target",
    color: "#dbe8ce",
    tag: "REYTINGLI",
  },
  {
    key: "storm",
    title: "Puzzle Storm",
    subtitle: "Vaqt bilan bellashing",
    description:
      "Uch daqiqada ko‘proq masala yeching. Ketma-ket to‘g‘ri yurishlar qo‘shimcha vaqt beradi; har xato 10 soniyani olib tashlaydi.",
    icon: "Zap",
    color: "#f1dcb9",
    tag: "3 DAQIQA",
  },
  {
    key: "streak",
    title: "Puzzle Streak",
    subtitle: "Birinchi xatogacha",
    description:
      "Vaqt cheklanmagan. Birinchi xatogacha iloji boricha ko‘p vaziyatni yeching.",
    icon: "Flame",
    color: "#e9d7e2",
    tag: "BITTA IMKONIYAT",
  },
  {
    key: "daily",
    title: "Kunlik masala",
    subtitle: "Har kun yangi vaziyat",
    description:
      "Bugun hamma uchun bir xil vaziyat. Shoshilmay yeching va yechimni doskada qayta ko‘ring.",
    icon: "Sun",
    color: "#e8e4c3",
    tag: "KUNLIK",
  },
  {
    key: "review",
    title: "Xatolardan o‘rganing",
    subtitle: "Xato vaziyatlarga qayting",
    description:
      "Oldin xato qilingan vaziyatlarga qayting. G‘oyani mustahkamlang va javobni mustaqil toping.",
    icon: "RotateCcw",
    color: "#cddfe8",
    tag: "TAKRORLASH",
  },
];
const modeFacts: Record<string, string[][]> = {
  practice: [
    ["Target", "Shaxsiy reyting"],
    ["Clock3", "Vaqtsiz"],
  ],
  storm: [
    ["Clock3", "3 daqiqa"],
    ["X", "Xato −10 s"],
    ["ArrowRight", "Avtomatik davom"],
  ],
  streak: [
    ["Flame", "Birinchi xatogacha"],
    ["Clock3", "Vaqtsiz"],
  ],
  daily: [
    ["Sun", "Kuniga bitta"],
    ["Users", "Barchaga bir xil"],
  ],
  review: [
    ["RotateCcw", "Oldingi xatolar"],
    ["Clock3", "Vaqtsiz"],
  ],
};
const topicDetails: Record<string, string[]> = {
  mateIn1: ["Crown", "Bir yurishda yakuniy zarba"],
  fork: ["Swords", "Bir yurish bilan ikki nishon"],
  pin: ["LockKeyhole", "Harakati cheklangan dona"],
  hangingPiece: ["Shield", "Himoyasiz donani toping"],
  endgame: ["Flag", "Kam dona bilan aniq o‘yin"],
  promotion: ["ArrowUp", "Piyodani oxirgi qatorga olib boring"],
};
function TrainingLaunch({ options }: { options: NonNullable<ReturnType<typeof trainingLaunch>> }) {
  const { ensureUser, loading } = useSession();
  const [, setParams] = useSearchParams();
  const request = useRef<Promise<Run> | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (loading) return;
    let active = true;
    request.current ??= ensureUser().then(() => post<Run>("/training/start/", options));
    void request.current.then((run) => {
      if (!active) return;
      setParams({
        mode: options.mode,
        run: run.id,
        ...("theme" in options ? { theme: options.theme, count: String(options.count) } : {}),
      }, { replace: true });
    }, (failure: Error) => {
      if (active) setError(failure.message);
    });
    return () => { active = false; };
  }, [attempt, ensureUser, loading, options, setParams]);

  return (
    <>
      <FocusHeader title={modeName(options.mode)} backTo="/puzzles" backLabel="Barcha mashqlar" />
      {error ? (
        <ErrorMessage message={error} onRetry={() => {
          request.current = null;
          setError("");
          setAttempt((value) => value + 1);
        }} />
      ) : <WorkspaceSkeleton header={false} />}
    </>
  );
}

export default function PuzzlesPage() {
  const [params] = useSearchParams();
  const launch = useMemo(() => trainingLaunch(params), [params]);
  return launch ? <TrainingLaunch key={JSON.stringify(launch)} options={launch} /> : <PuzzleSetup />;
}

function PuzzleSetup() {
  const [params, setParams] = useSearchParams();
  const { ensureUser, user, loading: sessionLoading } = useSession();
  const notify = useToast();
  const { data, loading, error, reload } =
    useResource<TrainingCatalog>("/training/");
  const theme = params.get("theme") || "all";
  const setTheme = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("theme");
    else next.set("theme", value);
    setParams(next);
  };
  const [busy, setBusy] = useState(false);
  const starting = useRef(false);
  const selected = modes.some((mode) => mode.key === params.get("mode"))
    ? params.get("mode")!
    : "practice";
  const review = useResource<Pick<Dashboard, "mistakes">>(
    selected === "review" && user && !params.get("run") ? "/dashboard/" : null,
    user?.id || 0,
  );
  const reviewLoading =
    selected === "review" &&
    (sessionLoading ||
      (!!user && (review.loading || (!review.data && !review.error))));
  const reviewEmpty =
    selected === "review" &&
    !sessionLoading &&
    (!user || (!review.loading && review.data?.mistakes.length === 0));
  const availableThemes: TrainingCatalog["themes"] = (
    data?.themes || [{ key: "all", title: "Aralash", count: 0 }]
  ).filter((t) => t.key === "all" || t.count > 0);
  const activeTheme = availableThemes.some((item) => item.key === theme)
    ? theme
    : "all";
  const topic = availableThemes.find((item) => item.key === activeTheme);
  const runId = params.get("run");
  const begin = async (mode: string) => {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    try {
      await ensureUser();
      const run = await post<Run>("/training/start/", {
        mode,
        theme: activeTheme,
        ...(mode === "practice" && params.get("count")
          ? { count: Number(params.get("count")) }
          : {}),
      });
      setParams({
        mode,
        run: run.id,
        ...(params.get("count") ? { count: params.get("count")! } : {}),
        ...(activeTheme === "all" ? {} : { theme: activeTheme }),
      });
    } catch (e) {
      notify((e as Error).message);
    } finally {
      starting.current = false;
      setBusy(false);
    }
  };
  if (runId)
    return (
      <TrainingSession
        key={runId}
        id={runId}
        onRestart={async (mode) => {
          const run = await post<Run>("/training/start/", {
            mode,
            theme: activeTheme,
            ...(mode === "practice" && params.get("count")
              ? { count: Number(params.get("count")) }
              : {}),
          });
          setParams({
            mode,
            run: run.id,
            ...(params.get("count") ? { count: params.get("count")! } : {}),
            ...(activeTheme === "all" ? {} : { theme: activeTheme }),
          });
        }}
      />
    );
  return (
    <>
      <PageIntro
        eyebrow="KUNDALIK MASHG‘ULOT"
        {...pageIntros["/puzzles"]}
        action={
          <Pill>
            {loading ? (
              <SkText width={105} />
            ) : (
              `${data?.total.toLocaleString("uz-UZ") || "—"} ta masala`
            )}
          </Pill>
        }
      />
      <ErrorMessage message={error} onRetry={error ? reload : undefined} />
      <div className="activity-setup">
        <aside className="setup-sidebar">
          <SetupModePicker
            label="Mashq turi"
            modes={[
              ...modes.map((mode) => ({
                value: mode.key,
                title: mode.title,
                description: mode.subtitle,
                icon: mode.icon,
              })),
              {
                value: "race",
                title: "Masalalar poygasi",
                description: "2–8 kishi, bir xil vaziyatlar",
                icon: "Users",
                to: "/puzzles/race",
              },
            ]}
            value={selected}
            disabled={busy}
            onChange={(mode) => {
              setParams({
                mode,
                ...(activeTheme === "all" ? {} : { theme: activeTheme }),
              });
            }}
          />
        </aside>
        <Paper
          component="form"
          className="setup-card"
          id="puzzle-setup"
          aria-busy={busy || loading}
          aria-labelledby="puzzle-setup-title"
          onSubmit={(event) => {
            event.preventDefault();
            void begin(reviewEmpty ? "practice" : selected);
          }}
        >
          <div className="setup-card-header">
            <ChessIllustration variant={selected === "storm" ? "storm" : selected === "streak" ? "streak" : "strategy"} className="setup-chess-illustration" />
            <Typography component="h2" id="puzzle-setup-title">
              {modeName(selected)}
            </Typography>
            <Typography component="p">
              {modes.find((mode) => mode.key === selected)?.description}
            </Typography>
          </div>
          <List disablePadding className="setup-facts">
            {modeFacts[selected].map(([icon, text]) => (
              <ListItem disablePadding key={text}>
                <Icon name={icon} size={15} />
                <span>{text}</span>
              </ListItem>
            ))}
          </List>
          <div className="setup-card-body">
            {reviewEmpty && (
              <div className="setup-local-note">
                <Icon name="CheckCircle2" size={23} />
                <div>
                  <strong>Hali xato qayd etilmagan</strong>
                  <p>
                    Oddiy mashqdan boshlang. Xato qilingan vaziyatlar keyin shu
                    bo‘limda to‘planadi.
                  </p>
                </div>
              </div>
            )}
            {reviewLoading && (
              <Typography component="div" className="setup-loading-note">
                <SkeletonLayout>
                  <SkField />
                </SkeletonLayout>
              </Typography>
            )}
            {selected === "review" && (
              <ErrorMessage message={review.error} onRetry={review.reload} />
            )}
            {selected !== "daily" &&
              !reviewEmpty &&
              !reviewLoading &&
              (loading ? (
                <SkeletonLayout>
                  <SkField />
                </SkeletonLayout>
              ) : (
                <TextField
                  select
                  className="setup-field"
                  id="puzzle-theme"
                  label="Mavzu"
                  value={activeTheme}
                  onChange={(event) => {
                    setTheme(event.target.value);
                  }}
                  size="small"
                  fullWidth
                  disabled={busy}
                >
                  {availableThemes.map((item) => (
                    <MenuItem value={item.key} key={item.key}>
                      {item.title} · {item.count.toLocaleString("uz-UZ")}
                    </MenuItem>
                  ))}
                </TextField>
              ))}
            {selected !== "daily" &&
              !reviewEmpty &&
              !reviewLoading &&
              activeTheme !== "all" &&
              topic?.description && (
                <div className="setup-topic-note">
                  <Icon name="Lightbulb" size={18} />
                  <div>
                    <strong>{topic.title}</strong>
                    <p>{topic.description}</p>
                    {topic.guide && (
                      <Link to={"/guides/" + topic.guide}>
                        Qo‘llanmani o‘qish{" "}
                        <Icon name="ArrowUpRight" size={13} />
                      </Link>
                    )}
                  </div>
                </div>
              )}
          </div>
          <div className="setup-footer">
            <div className="setup-selection-summary">
              <Icon name={selected === "daily" ? "Sun" : "Target"} size={18} />
              <div>
                <strong>
                  {reviewEmpty
                    ? "Xatolar ro‘yxati bo‘sh"
                    : selected === "daily"
                      ? "Bugungi vaziyat"
                      : topic?.title || "Aralash"}
                </strong>
                <span>
                  {loading ? (
                    <SkText width={130} />
                  ) : reviewEmpty ? (
                    "Oddiy mashqda boshlang"
                  ) : selected === "review" ? (
                    "Oldingi xatolaringizdan"
                  ) : selected === "daily" ? (
                    "Barcha uchun bir xil"
                  ) : selected === "practice" && params.get("count") ? (
                    `${params.get("count")} ta vaziyat · qisqa mashq`
                  ) : (
                    `${(topic?.count || data?.total || 0).toLocaleString("uz-UZ")} ta vaziyat`
                  )}
                </span>
              </div>
            </div>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={
                busy ||
                !data?.total ||
                reviewLoading ||
                (selected === "review" && !!review.error)
              }
            >
              {busy
                ? "Tayyorlanmoqda…"
                : loading || reviewLoading
                  ? "Yuklanmoqda…"
                  : reviewEmpty
                    ? "Oddiy mashqni boshlash"
                    : selected === "storm"
                      ? "Storm’ni boshlash"
                      : selected === "streak"
                        ? "Streak’ni boshlash"
                        : selected === "daily"
                          ? "Kunlik masalani ochish"
                          : "Mashqni boshlash"}
              <Icon name="ArrowRight" size={18} />
            </Button>
          </div>
          <Typography component="p" className="setup-guest-note">
            Mehmon sifatida ham boshlash mumkin. Natijalar saqlanadi.
          </Typography>
        </Paper>
      </div>
      {(loading || data) && (
        <section
          className="setup-topics"
          aria-labelledby="topic-explorer-title"
        >
          <div className="setup-topics-heading">
            <Typography component="h2" id="topic-explorer-title">
              Mavzu bo‘yicha mashqlar
            </Typography>
            <Typography component="p">
              Bir mavzuni tanlab, shu turdagi vaziyatlarni yeching.
            </Typography>
          </div>
          {loading ? (
            <TopicsSkeleton />
          ) : (
            <div className="setup-topic-grid">
              {data?.themes
                .filter((item) => item.key in topicDetails && item.count > 0)
                .map((item) => (
                  <Paper
                    component={Link}
                    key={item.key}
                    to={"/puzzles?mode=practice&theme=" + item.key}
                    className={
                      "setup-topic-card" +
                      (activeTheme === item.key ? " is-selected" : "")
                    }
                    onClick={() =>
                      requestAnimationFrame(() =>
                        document
                          .getElementById("puzzle-setup")
                          ?.scrollIntoView({
                            block: "start",
                            behavior: "smooth",
                          }),
                      )
                    }
                  >
                    <span className="setup-topic-icon">
                      <Icon name={topicDetails[item.key][0]} size={21} />
                    </span>
                    <div>
                      <Typography component="h3">{item.title}</Typography>
                      <Typography component="p">
                        {topicDetails[item.key][1]}
                      </Typography>
                      <span className="setup-topic-count">
                        {item.count.toLocaleString("uz-UZ")} ta masala
                      </span>
                    </div>
                    <Icon name="ArrowUpRight" size={16} />
                  </Paper>
                ))}
            </div>
          )}
          <Button
            component={Link}
            to="/guides/20-daqiqalik-mashgulot"
            color="inherit"
            size="small"
            className="setup-study-link"
          >
            <Icon name="BookOpen" size={17} />
            20 daqiqalik mashg‘ulot rejasi{" "}
            <Icon name="ArrowUpRight" size={14} />
          </Button>
        </section>
      )}
    </>
  );
}
