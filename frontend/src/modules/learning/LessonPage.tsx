import { LessonSkeleton } from "./LearningSkeletons";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Button, Paper } from "@mui/material";
import { useToast } from "../../app/providers/Toast";
import { Chess } from "chess.js";
import { useResource } from "../../shared/useResource";
import { ErrorMessage, Pill, ProgressBar } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import Board from "../../shared/Board";
import { post } from "../../shared/api";
import { useSession } from "../../app/Session";
import type { Lesson } from "../../shared/types";
import { usePageTitle } from "../../shared/usePageTitle";
import { stagePractice } from "../../shared/study";

export default function LessonPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const review = params.has("review");
  const { ensureUser } = useSession();
  const {
    data: lesson,
    loading,
    error,
    reload,
  } = useResource<Lesson>(`/lessons/${slug}/`);
  usePageTitle(lesson?.title);
  const [index, setIndex] = useState(0);
  const [fen, setFen] = useState("");
  const [solved, setSolved] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviewSaved, setReviewSaved] = useState(false);
  const exercise = lesson?.exercises[index];
  useEffect(() => {
    setIndex(0);
    setSolved(review ? [] : lesson?.progress.solved || []);
    setAnswers({});
    setReviewSaved(false);
  }, [lesson, review]);
  useEffect(() => {
    setFen(exercise?.fen || "");
    setFeedback("");
    setCorrect(null);
  }, [exercise]);
  const move = async (uci: string) => {
    if (!lesson || !exercise || busy || correct) return;
    setBusy(true);
    try {
      await ensureUser();
      const data = await post<{
        correct: boolean;
        explanation: string;
        solved: string[];
        completed: boolean;
      }>(`/lessons/${slug}/answer/`, { exercise_id: exercise.id, move: uci });
      setCorrect(data.correct);
      setFeedback(data.correct ? data.explanation : "");
      if (!data.correct) notify(data.explanation, "warning");
      if (data.correct) {
        const game = new Chess(exercise.fen);
        game.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        });
        setFen(game.fen());
        setSolved((prev) => [...new Set([...prev, exercise.id])]);
        setAnswers((prev) => ({ ...prev, [exercise.id]: uci }));
      }
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const saveReview = async () => {
    setBusy(true);
    try {
      await post(`/lessons/${slug}/review/`, { answers });
      setReviewSaved(true);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (loading) return <LessonSkeleton />;
  if (error || !lesson)
    return (
      <ErrorMessage message={error || "Dars topilmadi."} onRetry={reload} />
    );
  const completed = solved.length === lesson.exercises.length;
  const practice = stagePractice[lesson.stage] || stagePractice.poydevor;
  return (
    <>
      <Link to={`/learn?stage=${lesson.stage}`} className="back-link">
        <Icon name="ChevronLeft" size={16} />
        {lesson.stage_title}
      </Link>
      <Button
        className="lesson-board-jump"
        component="a"
        href="#lesson-board"
        variant="outlined"
        size="small"
      >
        <Icon name="Grid2X2" size={16} />
        Doskadagi mashqqa o‘tish
      </Button>
      <div className="lesson-layout">
        <article className="lesson-article">
          <div className="eyebrow">
            <span />
            {review
              ? "TAKRORLASH"
              : `DARS ${String(lesson.order).padStart(2, "0")}`}
          </div>
          <h1>{lesson.title}</h1>
          <p className="article-lead">{lesson.summary}</p>
          <div className="article-meta">
            <span>
              <Icon name="Clock3" size={15} />
              {lesson.minutes} daqiqa
            </span>
            <span>
              <Icon name="Target" size={15} />
              {lesson.exercises.length} ta amaliy mashq
            </span>
            <span>Rokirovka darslari</span>
          </div>
          {lesson.sections.map((s, i) => (
            <section key={s.title}>
              <span className="article-section-number">0{i + 1}</span>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
            </section>
          ))}
          <div className="article-note">
            <Icon name="Lightbulb" />
            <p>
              Donani bosib, keyin manzilni bosing yoki doskada sudrab yuring.
              Doskaga o‘ng tugma bilan chiziqlar chizib fikringizni
              tekshirishingiz mumkin.
            </p>
          </div>
          <div className="sources">
            <span className="overline">QO‘SHIMCHA O‘RGANISH</span>
            {lesson.sources.map((s) => (
              <a href={s.url} target="_blank" rel="noreferrer" key={s.url}>
                {s.title}
                <Icon name="ExternalLink" size={14} />
              </a>
            ))}
            <small>Original o‘zbekcha dars va o‘quv pozitsiyalari.</small>
          </div>
          <Link
            className="lesson-reading-link"
            to={
              "/guides/" +
              ({
                poydevor: "birinchi-hafta",
                xavfsizlik: "yurishdan-oldin",
                taktika: "20-daqiqalik-mashgulot",
                debyut: "debyutni-tushunish",
                endshpil: "endshpil-hisoblash",
                amaliyot: "xatodan-rejaga",
              }[lesson.stage] || "birinchi-hafta")
            }
          >
            <Icon name="Compass" size={22} />
            <div>
              <span>Yana bir qarash</span>
              <strong>Mavzu bo‘yicha amaliy qo‘llanma</strong>
            </div>
            <Icon name="ArrowUpRight" size={17} />
          </Link>
          <nav className="lesson-pager" aria-label="Darslar orasida o‘tish">
            {lesson.previous_lesson && (
              <Link to={"/learn/" + lesson.previous_lesson.slug}>
                <Icon name="ArrowLeft" size={16} />
                <span>
                  <small>Oldingi dars</small>
                  <strong>{lesson.previous_lesson.title}</strong>
                </span>
              </Link>
            )}
            {lesson.next_lesson && (
              <Link to={"/learn/" + lesson.next_lesson.slug}>
                <span>
                  <small>Keyingi dars</small>
                  <strong>{lesson.next_lesson.title}</strong>
                </span>
                <Icon name="ArrowRight" size={16} />
              </Link>
            )}
          </nav>
        </article>
        <Paper component="aside" className="exercise-panel" id="lesson-board">
          <div className="exercise-heading">
            <Pill>
              <Icon name="Target" size={14} />
              Doskada sinab ko‘ring
            </Pill>
            <span>
              {index + 1} / {lesson.exercises.length}
            </span>
          </div>
          {exercise && (
            <>
              <h3>{exercise.prompt}</h3>
              <div className="turn-label">
                <span
                  className={
                    exercise.fen.split(" ")[1] === "w"
                      ? "white-dot"
                      : "black-dot"
                  }
                />
                {exercise.fen.split(" ")[1] === "w" ? "Oq" : "Qora"} yuradi
              </div>
              {fen && (
                <Board
                  fen={fen}
                  lastMove={correct ? answers[exercise.id] : undefined}
                  orientation={
                    exercise.fen.split(" ")[1] === "w" ? "white" : "black"
                  }
                  onMove={move}
                  disabled={busy || correct === true}
                />
              )}
              {feedback && (
                <div className="lesson-explanation" role="status">
                  <Icon
                    name={correct ? "CheckCircle2" : "Lightbulb"}
                    size={19}
                  />
                  <p>{feedback}</p>
                </div>
              )}
              <div className="exercise-controls">
                <Button
                  size="small"
                  onClick={() => {
                    setFen(exercise.fen);
                    setCorrect(null);
                    setFeedback("");
                  }}
                  startIcon={<Icon name="RotateCcw" size={16} />}
                >
                  Qayta urinish
                </Button>
                <Button
                  size="small"
                  onClick={() => {
                    setFeedback(exercise.hint);
                    setCorrect(false);
                  }}
                  startIcon={<Icon name="Lightbulb" size={16} />}
                >
                  Ishora
                </Button>
              </div>
              <div className="exercise-progress">
                <span>
                  {solved.length} / {lesson.exercises.length} mashq bajarildi
                </span>
                <ProgressBar
                  value={(solved.length / lesson.exercises.length) * 100}
                />
              </div>
              {index < lesson.exercises.length - 1 && (
                <Button
                  variant="contained"
                  fullWidth
                  onClick={() => setIndex((i) => i + 1)}
                  disabled={!solved.includes(exercise.id)}
                >
                  Keyingi mashq
                  <Icon name="ArrowRight" size={17} />
                </Button>
              )}
              {completed && (
                <div className="lesson-success">
                  <Icon name="CheckCircle2" size={28} />
                  <strong>
                    {reviewSaved
                      ? "Takrorlash saqlandi!"
                      : "Dars mashqlari bajarildi!"}
                  </strong>
                  <p>
                    {reviewSaved
                      ? "Navbatdagi takrorlash profilingizda ko‘rinadi."
                      : "G‘oyani tushundingiz va doskada qo‘lladingiz."}
                  </p>
                  {review && !reviewSaved ? (
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={saveReview}
                      disabled={
                        busy ||
                        Object.keys(answers).length !== lesson.exercises.length
                      }
                    >
                      Takrorlashni saqlash
                    </Button>
                  ) : (
                    <Button
                      component={Link}
                      to={
                        lesson.next_lesson
                          ? "/learn/" + lesson.next_lesson.slug
                          : "/learn"
                      }
                      fullWidth
                      variant="contained"
                    >
                      {lesson.next_lesson
                        ? "Keyingi dars"
                        : "Yo‘l xaritasiga qaytish"}
                      <Icon name="ArrowRight" size={17} />
                    </Button>
                  )}
                  <Button
                    component={Link}
                    to={practice.to}
                    fullWidth
                    variant="outlined"
                  >
                    <Icon name={practice.icon} size={17} />
                    {practice.title}
                  </Button>
                </div>
              )}
            </>
          )}
        </Paper>
      </div>
    </>
  );
}
