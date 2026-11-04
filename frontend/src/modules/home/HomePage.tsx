import { SkText } from "../../shared/LoadingSkeleton";
import {
  HomeSkeleton,
  HomeStagesSkeleton,
  HomePlayersSkeleton,
} from "./HomeSkeleton";
import { PlanSkeleton } from "../dashboard/DashboardSkeleton";
import { GuideCardsSkeleton } from "../guides/GuideSkeletons";
import { MasterRowsSkeleton } from "../archive/ArchiveSkeletons";
import { useState } from "react";
import { Link } from "react-router";
import { Button, IconButton, Tooltip, Paper, Stack } from "@mui/material";
import { Chess } from "chess.js";
import Board from "../../shared/Board";
import { Icon } from "../../shared/Icon";
import { ChessIllustration, type ChessScene } from "../../shared/ChessIllustration";
import {
  ErrorMessage,
  PageIntro,
  ProgressBar,
  SectionTitle,
} from "../../shared/ui";
import { useSession } from "../../app/Session";
import { useResource } from "../../shared/useResource";
import type { Dashboard, Stage, TrainingCatalog } from "../../shared/types";
import { LearningPlanCard } from "../../shared/LearningPlanCard";
import { dailyPuzzleLink } from "../../shared/training";
import type { Archive, MasterGameCatalog } from "../archive/types";
import { MasterGameRow } from "../archive/UzbekistanPage";
import type { GuideSummary } from "../guides/types";
import { GuideCard } from "../guides/GuideCard";
import { PlayerPhoto } from "../archive/PlayerPhoto";
import { ratingPeriod, sortPlayers } from "../archive/ratings";

const SAMPLE = "7k/8/5KQ1/8/8/8/8/8 w - - 0 1";
const modes = [
  {
    key: "practice",
    title: "O‘z darajangizda",
    text: "Vaqtsiz o‘ylang. Eng kuchli davomni toping.",
    icon: "Target",
    tag: "REYTINGLI",
    scene: "strategy" as ChessScene,
  },
  {
    key: "storm",
    title: "Puzzle Storm",
    text: "Uch daqiqada ko‘proq masala yeching. Xato vaqtni kamaytiradi.",
    icon: "Zap",
    tag: "3 DAQIQA",
    scene: "storm" as ChessScene,
  },
  {
    key: "streak",
    title: "Puzzle Streak",
    text: "Birinchi xatogacha qancha uzoqqa borasiz?",
    icon: "Flame",
    tag: "BIR IMKONIYAT",
    scene: "streak" as ChessScene,
  },
];
export default function HomePage() {
  const { user, loading: sessionLoading } = useSession();
  const {
    data: dashboard,
    loading: planLoading,
    error: planError,
    reload: reloadPlan,
  } = useResource<Dashboard>(user ? "/dashboard/" : null, user?.id || 0);
  const {
    data: stages,
    loading: stagesLoading,
    error: lessonError,
    reload: reloadLessons,
  } = useResource<Stage[]>("/curriculum/", user?.id || 0);
  const { data: training, loading: trainingLoading } =
    useResource<TrainingCatalog>("/training/");
  const { data: guides, loading: guidesLoading } = useResource<GuideSummary[]>(
    "/guides/",
    user?.id || 0,
  );
  const { data: archive, loading: archiveLoading } =
    useResource<Archive>("/uzbekistan/");
  const { data: masterGames, loading: masterGamesLoading } =
    useResource<MasterGameCatalog>("/master-games/");
  const [sample, setSample] = useState(SAMPLE);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState("");
  const total = stages?.reduce((sum, stage) => sum + stage.lessons.length, 0);
  const nextLesson = stages
    ?.flatMap((stage) => stage.lessons)
    .find((lesson) => !lesson.completed);
  const completed =
    stages
      ?.flatMap((stage) => stage.lessons)
      .filter((lesson) => lesson.completed).length || 0;
  const featuredGuides = [
    "maxsus-yurishlar",
    "taktik-naqshlar",
    "xatodan-rejaga",
  ]
    .map((slug) => guides?.find((guide) => guide.slug === slug))
    .filter((guide): guide is GuideSummary => !!guide);
  const players = sortPlayers(
    archive?.players || [],
    "standard",
    "rating",
  ).slice(0, 3);
  const trySample = (uci: string) => {
    const board = new Chess(SAMPLE);
    board.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    if (board.isCheckmate()) {
      setSample(board.fen());
      setSolved(true);
      setFeedback("Mot! Farzin va shoh birga ishladi.");
    } else
      setFeedback(
        "Bu yurish mot emas. Qora shohning qochish kataklarini tekshiring.",
      );
  };
  if (sessionLoading) return <HomeSkeleton />;
  return (
    <>
      {user && (
        <>
          <PageIntro
            eyebrow="MENING MASHG‘ULOTIM"
            title="Bugungi mashg‘ulot"
            description="Qolgan joyingizdan davom eting yoki bugungi rejangizdagi vazifani tanlang."
            action={
              <Stack direction="row" spacing={1}>
                <Button component={Link} to={dailyPuzzleLink} variant="contained"
                  startIcon={<Icon name="Sun" size={16} />}>
                  Kunlik masala
                </Button>
                <Button component={Link} to="/dashboard">
                  Barcha natijalar
                  <Icon name="ArrowRight" size={16} />
                </Button>
              </Stack>
            }
          />
          <ErrorMessage message={planError} onRetry={reloadPlan} />
          {planLoading ? (
            <PlanSkeleton />
          ) : (
            <LearningPlanCard plan={dashboard?.learning_plan} />
          )}
        </>
      )}
      {!user && (
        <section className="home-hero">
          <div className="hero-copy">
            <span className="hero-kicker">Darslar, mashqlar va partiyalar</span>
            <h1>
              Shaxmatni <span>o‘zbekcha</span> o‘rganing.
            </h1>
            <p>
              Qoidalardan boshlab partiya tahliligacha. Darsni o‘qing, doskada
              mashq qiling va o‘rganganingizni o‘yinda sinang.
            </p>
            <div className="hero-buttons">
              <Button
                component={Link}
                to={user ? "/dashboard" : "/learn"}
                size="large"
                variant="contained"
              >
                {user ? "Mashg‘ulotlarim" : "Darslarni ochish"}
                <Icon name="ArrowRight" size={18} />
              </Button>
              <Button
                component={Link}
                to="/play"
                size="large"
                variant="outlined"
              >
                <Icon name="Swords" size={18} />
                O‘ynash
              </Button>
            </div>
            <Link className="hero-quiet-link" to={dailyPuzzleLink}>
              <Icon name="Sun" size={16} />
              Kunlik masala
              <Icon name="ArrowUpRight" size={14} />
            </Link>
          </div>
          <div className="hero-art">
            <span className="hero-art-caption">
              Avval bitta vaziyatni sinang
            </span>
            <Paper component="div" className="hero-board-shell">
              <div className="hero-board-title">
                <span>
                  <span
                    className={solved ? "sample-success-dot" : "white-dot"}
                  />
                  {solved ? "Mot qo‘yildi" : "Oq yuradi"}
                </span>
                <span>1 yurishda mot</span>
              </div>
              <Board
                fen={sample}
                onMove={trySample}
                disabled={solved}
                label="Bir yurishdagi mot namunasi"
              />
              <div className="hero-board-note" aria-live="polite">
                <span>
                  <Icon
                    name={solved ? "CheckCircle2" : "Lightbulb"}
                    size={18}
                  />
                  {feedback || "Farzinni yurgizib, mot qo‘yib ko‘ring."}
                </span>
                <Tooltip title={solved ? "Qayta sinash" : "Ishora"}>
                  <IconButton
                    aria-label={
                      solved ? "Namunani qayta boshlash" : "Namunaga ishora"
                    }
                    onClick={() => {
                      if (solved) {
                        setSample(SAMPLE);
                        setSolved(false);
                        setFeedback("");
                      } else
                        setFeedback(
                          "Farzin g7 ga borsa, shohning barcha yo‘llari yopiladi.",
                        );
                    }}
                  >
                    <Icon
                      name={solved ? "RotateCcw" : "ArrowUpRight"}
                      size={17}
                    />
                  </IconButton>
                </Tooltip>
              </div>
            </Paper>
            <div className="hero-art-footer">
              <span>O‘quv namunasi</span>
              <Link to="/puzzles">
                Yana masala yechish
                <Icon name="ArrowUpRight" size={14} />
              </Link>
            </div>
          </div>
        </section>
      )}
      <nav className="home-catalog-line" aria-label="O‘quv materiallari">
        <Link to="/learn">
          <strong>
            {stagesLoading ? <SkText width={45} /> : (total ?? "—")}
          </strong>
          <span>amaliy dars</span>
        </Link>
        <Link to="/puzzles">
          <strong>
            {trainingLoading ? (
              <SkText width={75} />
            ) : (
              training?.total.toLocaleString() || "—"
            )}
          </strong>
          <span>saralangan masala</span>
        </Link>
        <Link to="/guides">
          <strong>
            {guidesLoading ? <SkText width={45} /> : (guides?.length ?? "—")}
          </strong>
          <span>o‘zbekcha qo‘llanma</span>
        </Link>
        <Link to="/games">
          <strong>6</strong>
          <span>o‘quv o‘yini</span>
        </Link>
      </nav>
      <section className="home-section home-journey">
        <SectionTitle
          eyebrow="YO‘L XARITASI"
          title="Darslar va yo‘l xaritasi"
          to="/learn"
          label="To‘liq yo‘l xaritasi"
        />
        <ErrorMessage message={lessonError} onRetry={reloadLessons} />
        {!lessonError && (
          <div className="home-study-layout">
            <Paper component="aside" className="home-lesson-pick">
              <span className="home-lesson-label">
                <Icon name="GraduationCap" size={18} />
                {user ? "Navbatdagi dars" : "Shu darsdan boshlang"}
              </span>
              <h3>
                {stagesLoading ? (
                  <SkText width="80%" />
                ) : (
                  nextLesson?.title ||
                  (stages ? "Darslar bajarildi" : "Darslar yuklanmoqda")
                )}
              </h3>
              <p>
                {stagesLoading ? (
                  <SkText lines={3} width="85%" />
                ) : (
                  nextLesson?.summary ||
                  (stages
                    ? "O‘rganganlaringizni masala va partiyalarda sinab ko‘ring."
                    : "Qoidalar, taktika va endshpil bo‘yicha amaliy darslar.")
                )}
              </p>
              {nextLesson && (
                <span className="home-lesson-meta">
                  <Icon name="Clock3" size={14} />
                  {nextLesson.minutes} daqiqa<span>·</span>
                  {nextLesson.exercise_count} amaliy mashq
                </span>
              )}
              {user && !!total && (
                <div className="home-learning-progress">
                  <span>
                    {completed} / {total} dars bajarildi
                  </span>
                  <ProgressBar
                    value={(completed / total) * 100}
                    label="Bajarilgan darslar"
                  />
                </div>
              )}
              <Button
                component={Link}
                to={nextLesson ? "/learn/" + nextLesson.slug : "/puzzles"}
                variant="contained"
                disabled={!stages}
              >
                {nextLesson
                  ? completed
                    ? "Darsni davom ettirish"
                    : "Birinchi darsni ochish"
                  : "Masalalarni ochish"}
                <Icon name="ArrowRight" size={16} />
              </Button>
              <Link className="text-link" to="/guides/birinchi-hafta">
                Birinchi hafta uchun reja
                <Icon name="ArrowUpRight" size={14} />
              </Link>
            </Paper>
            <div className="home-stage-list">
              {stagesLoading && <HomeStagesSkeleton />}
              {stages?.map((stage) => (
                <Link
                  key={stage.slug}
                  className="home-stage-row"
                  to={"/learn?stage=" + stage.slug}
                >
                  <span className="home-stage-number">
                    {String(stage.order).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{stage.title}</h3>
                    <span>
                      {stage.lessons.length} dars ·{" "}
                      {stage.lessons.reduce(
                        (sum, lesson) => sum + lesson.minutes,
                        0,
                      )}{" "}
                      daqiqa
                    </span>
                  </div>
                  {user && (
                    <small>
                      {
                        stage.lessons.filter((lesson) => lesson.completed)
                          .length
                      }
                      /{stage.lessons.length}
                    </small>
                  )}
                  <Icon name="ArrowUpRight" size={17} />
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
      <section className="home-section">
        <SectionTitle
          eyebrow="MASALALAR"
          title="Mashq rejimlari"
          to="/puzzles"
          label="Barcha mashqlar"
        />
        <div className="home-training-grid">
          {modes.map((mode) => (
            <Paper
              component={Link}
              to={"/puzzles?mode=" + mode.key}
              className={"home-training-card " + mode.key}
              key={mode.key}
            >
              <ChessIllustration variant={mode.scene} className="home-training-illustration" />
              <div className="home-training-top">
                <span className="home-training-icon">
                  <Icon name={mode.icon} size={23} />
                </span>
                <span>{mode.tag}</span>
                <Icon name="ArrowUpRight" size={18} />
              </div>
              <h3>{mode.title}</h3>
              <p>{mode.text}</p>
              <span className="training-card-link">
                Boshlash
                <Icon name="ArrowRight" size={16} />
              </span>
            </Paper>
          ))}
        </div>
        <Paper component={Link} className="home-race-strip" to="/puzzles/race">
          <span>
            <Icon name="Users" size={22} />
          </span>
          <div>
            <strong>Masalalar poygasi</strong>
            <span>2–8 kishi · bir xil vaziyatlar · 3 daqiqa</span>
          </div>
          <Icon name="ArrowUpRight" size={20} />
        </Paper>
      </section>
      <section className="home-section">
        <SectionTitle
          eyebrow="O‘QISH UCHUN"
          title="O‘zbekcha qo‘llanmalar"
          to="/guides"
          label="Barcha qo‘llanmalar"
        />
        {guidesLoading ? (
          <GuideCardsSkeleton className="home-guide-grid" count={3} />
        ) : (
          <div className="home-guide-grid">
            {featuredGuides.map((guide) => (
              <GuideCard guide={guide} key={guide.slug} />
            ))}
          </div>
        )}
      </section>
      <section className="home-uzbek-section">
        <div className="home-uzbek-copy">
          <span className="hero-kicker">
            <Icon name="Flag" size={16} />
            O‘zbekiston shaxmati
          </span>
          <h2>Shaxmatchilar va natijalar</h2>
          <p>
            FIDE reytinglari, tanlangan musobaqalar natijalari va qayta ko‘rish
            uchun partiyalar.
          </p>
          <Button component={Link} to="/uzbekistan" variant="contained">
            Arxivni ochish
            <Icon name="ArrowUpRight" size={17} />
          </Button>
        </div>
        <Paper component="div" className="home-players">
          <div className="home-players-heading">
            <span>O‘zbekiston vakillari</span>
            <span>FIDE · klassik</span>
          </div>
          {archiveLoading && <HomePlayersSkeleton />}
          {players.map((player) => (
            <Link to={"/uzbekistan/players/" + player.slug} key={player.slug}>
              <PlayerPhoto name={player.name} photo={player.details.photo} />
              <div>
                <strong>{player.name}</strong>
                <span>{player.title} · O‘zbekiston</span>
              </div>
              <div>
                <strong>{player.rating?.standard || "—"}</strong>
                <span>
                  {player.rating ? ratingPeriod(player.rating.period) : "—"}
                </span>
              </div>
              <Icon name="ArrowUpRight" size={16} />
            </Link>
          ))}
          <span className="home-players-source">
            <Icon name="CheckCircle2" size={13} />
            Reytinglar sanasi va manbasi profilda ko‘rsatilgan.
          </span>
        </Paper>
      </section>
      {(masterGamesLoading || (masterGames?.games.length || 0) > 0) && (
        <section className="home-section">
          <SectionTitle
            title="Mashhur partiyalar"
            to="/master-games"
            label="To‘plamni ochish"
          />
          {masterGamesLoading ? (
            <MasterRowsSkeleton />
          ) : (
            <Paper component="div" className="panel">
              {[
                "morphy-opera-1858",
                "wei-yi-sindarov-2025-world-cup-final",
              ].map((slug) => {
                const game = masterGames?.games.find((g) => g.slug === slug);
                return game ? (
                  <MasterGameRow game={game} key={game.slug} />
                ) : null;
              })}
            </Paper>
          )}
        </section>
      )}
    </>
  );
}
