import { DashboardSkeleton } from "./DashboardSkeleton";
import { SkeletonLayout, SkIntro } from "../../shared/LoadingSkeleton";
import { useState } from "react";
import { useToast } from "../../app/providers/Toast";
import { uzbekDate } from "../../shared/date";
import { Link } from "react-router";
import { Button, Alert, TextField, Paper, MenuItem } from "@mui/material";
import { useSession } from "../../app/Session";
import { useResource } from "../../shared/useResource";
import {
  PageIntro,
  Empty,
  ErrorMessage,
  ProgressBar,
  SectionTitle,
} from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import type { Dashboard } from "../../shared/types";
import { post, api } from "../../shared/api";
import { trainingName } from "../../shared/training";
import { LearningPlanCard } from "../../shared/LearningPlanCard";

export default function DashboardPage() {
  const {
    user,
    loading: sessionLoading,
    ensureUser,
    setUser,
    refresh,
  } = useSession();
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  const [nameDraft, setNameDraft] = useState<{ userId: number; name: string } | null>(null);
  const [savingName, setSavingName] = useState(false);
  const displayName = user && nameDraft?.userId === user.id ? nameDraft.name : user?.name ?? "";
  const { data, loading, error, reload } = useResource<Dashboard>(
    user ? "/dashboard/" : null,
    user?.id || 0,
  );
  const start = async () => {
    setBusy(true);
    try {
      await ensureUser();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (sessionLoading)
    return (
      <SkeletonLayout>
        <SkIntro action />
        <DashboardSkeleton />
      </SkeletonLayout>
    );
  if (!user)
    return (
      <>
        <PageIntro
          eyebrow="PROFIL"
          title="Mashg‘ulotlarim"
        />
        <Empty
          title="Hozircha mashg‘ulotlar yo‘q"
          text="Mehmon sifatida boshlang yoki akkauntingizga kiring."
        />
        <div className="center-actions">
          <Button
            variant="contained"
            size="large"
            onClick={start}
            disabled={busy}
          >
            Mehmon sifatida boshlash
            <Icon name="ArrowUpRight" />
          </Button>
          <Button component={Link} to="/login?next=%2Fdashboard">
            <Icon name="LogIn" size={17} />
            Akkauntga kirish
          </Button>
        </div>
      </>
    );
  const stats = [
    [
      "BookOpen",
      "Tugallangan dars",
      data?.completed_lessons || 0,
      `${data?.total_lessons || 30} ta darsdan`,
    ],
    [
      "Target",
      "Yechilgan masala",
      data?.puzzles_solved || 0,
      "",
    ],
    [
      "Flame",
      "Ketma-ket mashq kunlari",
      `${data?.streak || 0} kun`,
      "",
    ],
    [
      "Zap",
      "Storm rekordi",
      data?.storm_best || 0,
      "",
    ],
  ];
  const allLessonsDone =
    !!data &&
    data.total_lessons > 0 &&
    data.completed_lessons >= data.total_lessons;
  return (
    <>
      <PageIntro
        eyebrow="MENING MASHG‘ULOTIM"
        title="Mashg‘ulotlarim"
        action={
          <div className="profile-rating">
            <Icon name="Target" />
            <strong>{user.puzzle_rating}</strong>
            <span>Masalalar reytingi</span>
          </div>
        }
      />
      {user.is_guest && (
        <Alert
          severity="info"
          action={
            <Button
              color="inherit"
              component={Link}
              to="/register?next=%2Fdashboard"
            >
              Akkaunt yaratish
            </Button>
          }
          sx={{ mb: 3 }}
        >
          Natijalaringizni boshqa qurilmada ham ochish uchun akkaunt yarating.
        </Alert>
      )}
      <ErrorMessage message={error} onRetry={error ? reload : undefined} />
      {loading ? (
        <DashboardSkeleton />
      ) : error ? null : (
        <>
          <LearningPlanCard plan={data?.learning_plan} />
          <div className="stats-grid">
            {stats.map(([icon, title, value, note]) => (
              <Paper component="div" className="stat-card" key={String(title)}>
                <span>
                  <Icon name={String(icon)} />
                  {title}
                </span>
                <strong>{value}</strong>
                {note && <small>{note}</small>}
              </Paper>
            ))}
          </div>
          {data?.continue_training && (
            <Paper component="section" className="resume-training panel">
              <span className="resume-training-icon">
                <Icon name="Play" size={23} />
              </span>
              <div>
                <span className="overline">Qolgan joyingizdan</span>
                <h2>{trainingName(data.continue_training.mode)}</h2>
                <p>
                  {data.continue_training.score} ta yechim
                  {data.continue_training.expires_at
                    ? " · Taymer davom etmoqda"
                    : " · Saqlangan mashg‘ulot"}
                </p>
              </div>
              <Button
                component={Link}
                to={data.continue_training.url}
                variant="contained"
              >
                Mashqni davom ettirish
                <Icon name="ArrowRight" size={17} />
              </Button>
            </Paper>
          )}
          <div className="dashboard-grid">
            <Paper component="section" className="continue-card">
              <div className="eyebrow">
                <span />
                NAVBATDAGI QADAM
              </div>
              <h2>
                {allLessonsDone
                  ? "Barcha darslar bajarildi"
                  : data?.continue_lesson?.title ||
                    "64 katak va birinchi yurish"}
              </h2>
              <p>
                {allLessonsDone
                  ? "Takrorlash uchun dars tanlashingiz yoki masala yechishingiz mumkin."
                  : data?.continue_lesson?.summary ||
                    "Doska bilan tanishing va birinchi amaliy mashqingizni bajaring."}
              </p>
              <Button
                component={Link}
                to={
                  allLessonsDone
                    ? "/puzzles"
                    : `/learn/${data?.continue_lesson?.slug || "doska-va-rux"}`
                }
                variant="contained"
              >
                {allLessonsDone ? "Mashqqa o‘tish" : "Darsni davom ettirish"}
                <Icon name="ArrowUpRight" size={18} />
              </Button>
              <div className="dashboard-course-progress">
                <span>
                  Umumiy o‘quv yo‘li
                  <strong>
                    {data?.completed_lessons || 0} / {data?.total_lessons || 30}
                  </strong>
                </span>
                <ProgressBar
                  value={
                    ((data?.completed_lessons || 0) /
                      (data?.total_lessons || 30)) *
                    100
                  }
                />
              </div>
            </Paper>
            <Paper component="section" className="daily-goal-card">
              <div
                className="goal-ring"
                style={
                  {
                    "--goal": `${Math.min(100, ((data?.today_solved || 0) / user.daily_goal) * 100)}%`,
                  } as React.CSSProperties
                }
              >
                <div>
                  <strong>{data?.today_solved || 0}</strong>
                  <span>/ {user.daily_goal}</span>
                </div>
              </div>
              <h3>Bugungi maqsad</h3>
              <p>
                {(data?.today_solved || 0) >= user.daily_goal
                  ? "Bugungi maqsad bajarildi."
                  : `${Math.max(0, user.daily_goal - (data?.today_solved || 0))} ta masala qoldi.`}
              </p>
              <Button component={Link} to="/puzzles">
                Mashq qilish
                <Icon name="ArrowRight" size={16} />
              </Button>
            </Paper>
          </div>
          <Paper component="section" className="panel activity-panel">
            <SectionTitle
              eyebrow="SO‘NGGI 28 KUN"
              title="Mashg‘ulot kunlaringiz"
            />
            <div className="activity-grid">
              {data?.activity.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.puzzles} masala`}
                  className={d.active ? "active" : ""}
                  style={
                    d.active
                      ? { opacity: Math.min(1, 0.4 + d.puzzles / 12) }
                      : {}
                  }
                >
                  <span>{new Date(d.date + "T00:00:00").getDate()}</span>
                </div>
              ))}
            </div>
            <div className="activity-caption">
              <span>Dars, masala va yakunlangan o‘yinlar</span>
              <span>
                Kamroq <i />
                <i />
                <i /> Ko‘proq
              </span>
            </div>
          </Paper>
          <div className="dashboard-grid">
            <Paper component="section" className="panel">
              <SectionTitle title="Takrorlashlar" />
              {data?.review_lessons.length ? (
                data.review_lessons.map((l) => (
                  <Link
                    className="simple-row"
                    to={`/learn/${l.slug}?review=1`}
                    key={l.slug}
                  >
                    <Icon name="RotateCcw" />
                    <span>{l.title}</span>
                    <Icon name="ChevronRight" size={17} />
                  </Link>
                ))
              ) : (
                <p className="muted">
                  Hozircha rejalangan takrorlash yo‘q.
                </p>
              )}
            </Paper>
            <Paper component="section" className="panel">
              <SectionTitle title="So‘nggi mashqlar" />
              {data?.history.length ? (
                data.history.slice(0, 5).map((r) => (
                  <Link className="simple-row" key={r.id} to={r.url}>
                    <Icon name={r.mode === "storm" ? "Zap" : "Target"} />
                    <span>
                      {trainingName(r.mode)}
                      <small>
                        {uzbekDate(r.date)} ·{" "}
                        {r.finished ? "Yakunlangan" : "Davom ettirish"}
                      </small>
                    </span>
                    <strong>{r.score} ta</strong>
                    <Icon name="ChevronRight" size={16} />
                  </Link>
                ))
              ) : (
                <p className="muted">
                  Hozircha mashq tarixi yo‘q.
                </p>
              )}
            </Paper>
          </div>
          <section className="profile-settings">
            <SectionTitle title="Profil sozlamalari" />
            <div className="profile-controls">
              <form
                className="profile-name"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (savingName || !displayName.trim() || displayName.trim() === user.name) return;
                  setSavingName(true);
                  try {
                    await api("/preferences/", {
                      method: "PATCH",
                      body: JSON.stringify({ name: displayName.trim() }),
                    });
                    await refresh();
                    setNameDraft(null);
                    notify("Ismingiz saqlandi.", "success");
                  } catch (error) {
                    notify((error as Error).message);
                  } finally {
                    setSavingName(false);
                  }
                }}
              >
                <TextField
                  size="small"
                  label="Ismingiz"
                  value={displayName}
                  onChange={(event) => setNameDraft({ userId: user.id, name: event.target.value })}
                  autoComplete="name"
                  disabled={savingName}
                  slotProps={{ htmlInput: { minLength: 2, maxLength: 80 } }}
                  required
                />
                <Button type="submit" disabled={savingName || !displayName.trim() || displayName.trim() === user.name}>
                  {savingName ? "Saqlanmoqda…" : "Saqlash"}
                </Button>
              </form>
              <TextField
                select
                id="daily-goal"
                label="Kunlik masalalar soni"
                size="small"
                fullWidth
                value={user.daily_goal}
                onChange={async (e) => {
                  try {
                    await api("/preferences/", {
                      method: "PATCH",
                      body: JSON.stringify({
                        daily_goal: Number(e.target.value),
                      }),
                    });
                    await refresh();
                  } catch (err) {
                    notify((err as Error).message);
                  }
                }}
              >
                {[5, 10, 20, 30].map((n) => (
                  <MenuItem key={n} value={n}>
                    {n} ta masala
                  </MenuItem>
                ))}
              </TextField>
              <Button
                color="inherit"
                onClick={async () => {
                  try {
                    await post("/auth/logout/");
                    setUser(null);
                  } catch (error) {
                    notify((error as Error).message);
                  }
                }}
              >
                Profildan chiqish
                <Icon name="LogOut" size={16} />
              </Button>
            </div>
          </section>
        </>
      )}
    </>
  );
}
