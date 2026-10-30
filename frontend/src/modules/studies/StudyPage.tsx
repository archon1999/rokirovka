import { StudyIntroSkeleton } from "./StudySkeletons";
import { WorkspaceSkeleton } from "../play/PlaySkeletons";
import { useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { Button, IconButton, Paper } from "@mui/material";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { post } from "../../shared/api";
import Board from "../../shared/Board";
import { FocusHeader } from "../../shared/FocusHeader";
import { Icon } from "../../shared/Icon";
import { ErrorMessage, PageIntro, ProgressBar } from "../../shared/ui";
import { useResource } from "../../shared/useResource";
import { usePageTitle } from "../../shared/usePageTitle";
import type { StudyLesson, StudySession } from "./types";

export default function StudyPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const run = params.get("run");
  const navigate = useNavigate();
  const { ensureUser } = useSession();
  const notify = useToast();
  const {
    data: lesson,
    loading: lessonLoading,
    error: lessonError,
    reload: reloadLesson,
  } = useResource<StudyLesson>(run ? null : `/studies/${slug}/`);
  const {
    data: initial,
    loading: sessionLoading,
    error: sessionError,
    reload: reloadSession,
  } = useResource<StudySession>(run ? `/study-sessions/${run}/` : null);
  const [updated, setUpdated] = useState<StudySession | null>(null);
  const session = updated?.id === run ? updated : initial;
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [flipped, setFlipped] = useState(false);
  const [before, setBefore] = useState(false);
  usePageTitle(session?.title || lesson?.title);
  const start = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await ensureUser();
      const data = await post<StudySession>(`/studies/${slug}/`, {});
      setUpdated(data);
      navigate(`/studies/${slug}?run=${data.id}`);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const act = async (action: string, move?: string) => {
    if (!session || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const data = await post<StudySession>(`/study-sessions/${session.id}/`, {
        index: session.index,
        action,
        move,
      });
      setUpdated(data);
      if (data.message) notify(data.message, "warning");
      setBefore(false);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const play = async (index: number) => {
    if (!session || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const result = await post<{ url: string }>(
        `/study-sessions/${session.id}/play/`,
        { index },
      );
      navigate(result.url);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  if ((run && sessionLoading && !session) || (!run && lessonLoading))
    return (
      <>{run ? <WorkspaceSkeleton kind="study" /> : <StudyIntroSkeleton />}</>
    );
  if (sessionError || lessonError)
    return (
      <ErrorMessage
        message={sessionError || lessonError}
        onRetry={run ? reloadSession : reloadLesson}
      />
    );
  if (!run && lesson)
    return (
      <>
        <Link className="back-link" to="/studies">
          <Icon name="ChevronLeft" size={16} /> Barcha interaktiv darslar
        </Link>
        <PageIntro
          eyebrow="INTERAKTIV DARS"
          title={lesson.title}
          description={lesson.summary}
        />
        <div className="study-intro">
          <Board
            fen={lesson.preview_fen}
            disabled
            label="Darsning birinchi vaziyati"
          />
          <Paper component="section" className="study-intro-copy">
            <span className="overline">
              {lesson.kind === "master"
                ? "USTANING YURISHINI TOPING"
                : "Endshpil kursi"}
            </span>
            <h2>{lesson.count} vaziyatda o‘zingiz yuring</h2>
            <p>
              Avval yurishni mustaqil tanlang. Ishorani ochishingiz yoki
              yechimni ko‘rishingiz mumkin. Har javobdan keyin qisqa izoh
              beriladi.
            </p>
            <p className="muted">
              {lesson.minutes} daqiqa · natijangiz profilingizda saqlanadi
            </p>
            <Button variant="contained" onClick={start} disabled={busy}>
              {busy
                ? "Ochilmoqda…"
                : lesson.completed
                  ? "Qayta mashq qilish"
                  : "Darsni boshlash"}
              <Icon name="ArrowRight" size={17} />
            </Button>
            {lesson.game_slug && (
              <Button
                component={Link}
                to={`/analysis?master=${lesson.game_slug}`}
              >
                Partiyani to‘liq ko‘rish
              </Button>
            )}
          </Paper>
        </div>
      </>
    );
  if (!session)
    return (
      <>{run ? <WorkspaceSkeleton kind="study" /> : <StudyIntroSkeleton />}</>
    );
  const backTo = session.source_game
    ? `/review/${session.source_game}`
    : "/studies";
  if (session.finished)
    return (
      <>
        <FocusHeader
          title={session.title}
          backTo={backTo}
          backLabel="Darslar ro‘yxatiga qaytish"
        />
        <Paper component="section" className="study-finish">
          <Icon name="CheckCircle2" size={36} />
          <h2>Dars yakunlandi</h2>
          <p>
            {session.total} vaziyatdan {session.independent} tasi birinchi
            urinishda, ishorasiz yechildi.
          </p>
          <div className="study-finish-actions">
            <Button component={Link} to={backTo} variant="contained">
              {session.source_game
                ? "Partiya tahliliga qaytish"
                : "Boshqa darsni tanlash"}
              <Icon name="ArrowRight" size={17} />
            </Button>
            <Button component={Link} to="/dashboard">
              Mashg‘ulotlarim
            </Button>
          </div>
        </Paper>
        <div className="study-recap">
          {session.recap?.map((point, index) => (
            <Paper component="article" key={index}>
              <small>
                {index + 1}-vaziyat ·{" "}
                {point.correct
                  ? point.hint
                    ? "Ishora bilan"
                    : "Yechilgan"
                  : "Yechim ko‘rilgan"}
              </small>
              <h3>{point.solution}</h3>
              <p>{point.explanation}</p>
              {session.kind === "endgame" && (
                <Button disabled={busy} onClick={() => play(index)}>
                  Shu vaziyatdan kompyuter bilan o‘ynash
                  <Icon name="Swords" size={16} />
                </Button>
              )}
            </Paper>
          ))}
        </div>
      </>
    );
  const point = session.current!;
  const orientation = flipped
    ? point.color === "white"
      ? "black"
      : "white"
    : point.color;
  return (
    <>
      <FocusHeader
        title={session.title}
        backTo={backTo}
        backLabel="Mashqdan chiqish"
      >
        <IconButton
          aria-label="Doskani aylantirish"
          onClick={() => setFlipped(!flipped)}
        >
          <Icon name="RotateCcw" size={17} />
        </IconButton>
      </FocusHeader>
      <div className="focus-layout study-workspace">
        <div className="study-board-column">
          <div className="study-board-label">
            <span>
              <i
                className={point.color === "white" ? "white-dot" : "black-dot"}
              />
              {point.color === "white" ? "Oq" : "Qora"} yuradi
            </span>
            <span>
              {session.index + 1} / {session.total}
            </span>
          </div>
          <Board
            fen={before ? point.start_fen : point.fen}
            orientation={orientation}
            onMove={(move) => act("move", move)}
            disabled={busy || point.resolved}
            lastMove={before ? null : point.last_move}
            label="Interaktiv dars doskasi"
          />
          <div className="focus-board-hint">
            Donani suring yoki ikkita katakni bosing
          </div>
        </div>
        <Paper component="aside" className="focus-panel study-question">
          <span className="overline">{session.index + 1}-VAZIYAT</span>
          <ProgressBar
            value={(session.resolved / session.total) * 100}
            label="Bajarilgan vaziyatlar ulushi"
          />
          <h2>{point.prompt}</h2>
          {point.hint && !point.resolved && (
            <div className="study-hint">
              <Icon name="Lightbulb" size={18} />
              <p>{point.hint}</p>
            </div>
          )}
          {!point.resolved ? (
            <div className="study-question-actions">
              <Button
                variant="outlined"
                disabled={busy || point.hint_used}
                onClick={() => act("hint")}
              >
                <Icon name="Lightbulb" size={17} /> Ishora
              </Button>
              <Button
                color="inherit"
                disabled={busy}
                onClick={() => act("reveal")}
              >
                Yechimni ko‘rish
              </Button>
            </div>
          ) : (
            <div className="study-answer" aria-live="polite">
              <strong>
                <Icon name={point.correct ? "CheckCircle2" : "Eye"} size={19} />
                {point.correct ? "To‘g‘ri" : "Yechim ochildi"} ·{" "}
                {point.solution}
              </strong>
              {point.alternative && (
                <p className="muted">
                  Yurishingiz ham kuchli davom. Quyida namunaviy yurish
                  izohlangan.
                </p>
              )}
              <p>{point.explanation}</p>
              <Button size="small" onClick={() => setBefore(!before)}>
                <Icon name="RotateCcw" size={15} />
                {before ? "Yurishdan keyin" : "Dastlabki vaziyat"}
              </Button>
              <Button
                fullWidth
                variant="contained"
                disabled={busy}
                onClick={() => act("next")}
              >
                {session.index + 1 === session.total
                  ? "Darsni yakunlash"
                  : "Keyingi vaziyat"}
                <Icon name="ArrowRight" size={17} />
              </Button>
              <Button component={Link} to={point.analysis_url!} size="small">
                Tahlil doskasida ochish
                <Icon name="ArrowUpRight" size={15} />
              </Button>
            </div>
          )}
        </Paper>
      </div>
    </>
  );
}
