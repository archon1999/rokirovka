import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, MenuItem, Select, Paper, ButtonBase } from "@mui/material";
import { useResource } from "../../shared/useResource";
import {
  Empty,
  ErrorMessage,
  Loading,
  PageIntro,
  ProgressBar,
} from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { SearchField } from "../../shared/SearchField";
import { searchText } from "../../shared/text";
import { useSession } from "../../app/Session";
import type { Stage } from "../../shared/types";

const stageNames: Record<string, string> = {
  poydevor: "Qoidalar va donalar",
  xavfsizlik: "Dona xavfsizligi",
  taktika: "Taktik g‘oyalar",
  endshpil: "Endshpil",
  debyut: "Debyut tamoyillari",
  amaliyot: "O‘yin va tahlil",
};
export default function LearnPage() {
  const { user } = useSession();
  const { data, loading, error, reload } = useResource<Stage[]>(
    "/curriculum/",
    user?.id || 0,
  );
  const [params, setParams] = useSearchParams();
  const requested = params.get("stage") || "all";
  const active = data?.some((stage) => stage.slug === requested)
    ? requested
    : "all";
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const query = params.get("q") || "";
  const matchingStages =
    data
      ?.filter((stage) => active === "all" || active === stage.slug)
      .map((stage) => ({
        ...stage,
        lessons: stage.lessons.filter((lesson) =>
          searchText(
            `${lesson.title} ${lesson.summary} ${stage.title}`,
          ).includes(searchText(query)),
        ),
      }))
      .filter((stage) => stage.lessons.length > 0) || [];
  const lessons = data?.flatMap((stage) => stage.lessons) || [];
  const completed = lessons.filter((lesson) => lesson.completed).length;
  const matchingLessons = matchingStages.flatMap((stage) => stage.lessons);
  const next = matchingLessons.find((lesson) => !lesson.completed);
  const total = lessons.length;
  const select = (slug: string) => {
    const next = new URLSearchParams(params);
    if (slug === "all") next.delete("stage");
    else next.set("stage", slug);
    setExpanded({});
    setParams(next);
  };
  return (
    <>
      <PageIntro
        eyebrow="TA’LIM"
        title="O‘rganish yo‘l xaritasi"
        description="Olti bosqich: donalar, xavfsizlik, taktika, endshpil, debyut va partiya tahlili. Darsni o‘qing va doskada sinang."
        action={
          <Button
            component={Link}
            to="/guides/birinchi-hafta"
            variant="outlined"
          >
            <Icon name="Map" size={17} />
            Birinchi hafta rejasi
          </Button>
        }
      />
      <ErrorMessage message={error} onRetry={reload} />
      {loading ? (
        <Loading />
      ) : error ? null : (
        <div className="curriculum-layout">
          <aside className="curriculum-sidebar">
            <Paper component="div" className="course-progress">
              <span>
                <Icon name="GraduationCap" size={18} />
                Sizning yo‘lingiz
              </span>
              <div>
                <strong>{completed}</strong>
                <span>/ {total} dars</span>
                <small>
                  {total ? Math.round((completed / total) * 100) : 0}%
                </small>
              </div>
              <ProgressBar
                value={total ? (completed / total) * 100 : 0}
                label="Yo‘l xaritasi progressi"
              />
            </Paper>
            <nav
              className="course-stage-nav"
              aria-label="O‘rganish bosqichlari"
            >
              <ButtonBase
                className={active === "all" ? "active" : ""}
                aria-pressed={active === "all"}
                onClick={() => select("all")}
              >
                <Icon name="Layers" size={18} />
                <span>Barcha bosqichlar</span>
                <small>{data?.length}</small>
              </ButtonBase>
              {data?.map((stage) => (
                <ButtonBase
                  key={stage.slug}
                  className={active === stage.slug ? "active" : ""}
                  aria-pressed={active === stage.slug}
                  onClick={() => select(stage.slug)}
                >
                  <Icon name={stage.icon} size={18} />
                  <span>{stageNames[stage.slug] || stage.title}</span>
                  <small>
                    {stage.lessons.filter((lesson) => lesson.completed).length}/
                    {stage.lessons.length}
                  </small>
                </ButtonBase>
              ))}
            </nav>
            <div className="course-mobile-select">
              <Select
                fullWidth
                size="small"
                value={active}
                onChange={(event) => select(event.target.value)}
                inputProps={{ "aria-label": "O‘rganish bosqichi" }}
              >
                <MenuItem value="all">Barcha bosqichlar</MenuItem>
                {data?.map((stage) => (
                  <MenuItem key={stage.slug} value={stage.slug}>
                    {stage.order}. {stageNames[stage.slug] || stage.title}
                  </MenuItem>
                ))}
              </Select>
            </div>
            <Link to="/glossary" className="course-glossary-link">
              <Icon name="BookOpen" size={18} />
              <span>
                Atama tushunarsizmi?<strong>Lug‘atni oching</strong>
              </span>
              <Icon name="ArrowUpRight" size={15} />
            </Link>
            <Link to="/studies" className="course-glossary-link">
              <Icon name="Target" size={18} />
              <span>
                Doskada mashq qiling<strong>Interaktiv darslar</strong>
              </span>
              <Icon name="ArrowUpRight" size={15} />
            </Link>
          </aside>
          <div className="curriculum-content">
            <div className="course-lesson-search">
              <SearchField
                label="Dars yoki mavzu"
                value={query}
                onChange={(value) => {
                  const next = new URLSearchParams(params);
                  if (value) next.set("q", value);
                  else next.delete("q");
                  setExpanded({});
                  setParams(next, { replace: true });
                }}
              />
              <span role="status">
                {query.trim()
                  ? `${matchingLessons.length} ta dars topildi`
                  : `${matchingLessons.length} dars · ${matchingStages.length} bosqich`}
              </span>
            </div>
            {matchingLessons.length > 0 && (
              <Paper component="div" className="course-continue">
                <span className="course-continue-icon">
                  <Icon name={next ? "Play" : "Crown"} size={25} />
                </span>
                <div>
                  <span>
                    {next
                      ? completed
                        ? "Qolgan joyingizdan"
                        : "Tavsiya etilgan boshlanish"
                      : query.trim()
                        ? "Topilgan darslar bajarildi"
                        : active === "all"
                          ? "Barcha darslar bajarildi"
                          : "Bu bosqich bajarildi"}
                  </span>
                  <h2>{next?.title || "Endi bilimingizni amalda sinang."}</h2>
                  <p>
                    {next
                      ? next.minutes +
                        " daqiqa · " +
                        next.exercise_count +
                        " amaliy mashq"
                      : "Puzzle, partiya yoki yangi qo‘llanma tanlang."}
                  </p>
                </div>
                <Button
                  component={Link}
                  to={next ? "/learn/" + next.slug : "/puzzles"}
                  variant="contained"
                >
                  {next
                    ? completed
                      ? "Davom etish"
                      : "Darsni ochish"
                    : "Puzzlelarni ochish"}
                  <Icon name="ArrowRight" size={16} />
                </Button>
              </Paper>
            )}
            {matchingLessons.length === 0 && (
              <Empty
                title="Dars topilmadi"
                text="Boshqa mavzu bilan qidiring yoki tanlangan bosqichni o‘zgartiring."
                action="Qidiruvni tozalash"
                onAction={() => {
                  const next = new URLSearchParams(params);
                  next.delete("q");
                  setExpanded({});
                  setParams(next);
                }}
              />
            )}
            <div className="course-sections">
              {matchingStages.map((stage) => {
                const open =
                  expanded[stage.slug] ??
                  (Boolean(query.trim()) ||
                    active !== "all" ||
                    (next?.stage ?? matchingStages[0]?.slug) === stage.slug);
                const done = stage.lessons.filter(
                  (lesson) => lesson.completed,
                ).length;
                return (
                  <Paper
                    component="section"
                    className={"course-section" + (open ? " is-open" : "")}
                    key={stage.slug}
                  >
                    <h2>
                      <ButtonBase
                        className="course-section-toggle"
                        onClick={() => {
                          setExpanded((value) => ({
                            ...value,
                            [stage.slug]: !open,
                          }));
                        }}
                        aria-expanded={open}
                        aria-controls={"stage-" + stage.slug}
                      >
                        <span className="course-stage-icon">
                          <Icon name={stage.icon} size={23} />
                        </span>
                        <span>
                          <small>
                            {String(stage.order).padStart(2, "0")} — BOSQICH
                          </small>
                          <strong>{stage.title}</strong>
                        </span>
                        <span className="course-stage-count">
                          {done}/{stage.lessons.length}
                        </span>
                        <Icon name="ChevronDown" size={18} />
                      </ButtonBase>
                    </h2>
                    <div id={"stage-" + stage.slug} hidden={!open}>
                      <p className="course-section-description">
                        {stage.description}
                      </p>
                      <div className="course-lessons">
                        {stage.lessons.map((lesson) => (
                          <Link
                            key={lesson.slug}
                            to={"/learn/" + lesson.slug}
                            className={
                              "course-lesson" +
                              (lesson.completed ? " completed" : "")
                            }
                          >
                            <span className="course-lesson-status">
                              {lesson.completed ? (
                                <Icon name="Check" size={17} />
                              ) : (
                                stage.order + "." + lesson.order
                              )}
                            </span>
                            <div>
                              <h3>{lesson.title}</h3>
                              <p>{lesson.summary}</p>
                            </div>
                            <span className="course-lesson-meta">
                              <Icon name="Clock3" size={13} />
                              {lesson.minutes} daqiqa
                            </span>
                            <Icon name="ArrowUpRight" size={16} />
                          </Link>
                        ))}
                      </div>
                      <div className="course-outcomes">
                        {stage.objectives.map((objective) => (
                          <span key={objective}>
                            <Icon name="CheckCircle2" size={14} />
                            {objective}
                          </span>
                        ))}
                      </div>
                      {stage.study_plan && (
                        <div className="stage-study-plan">
                          <div>
                            <span className="overline">
                              15 daqiqalik amaliyot
                            </span>
                            <h3>{stage.study_plan.goal}</h3>
                          </div>
                          <ol>
                            {stage.study_plan.routine.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                          <p>
                            <strong>Keyingi bosqichga tayyormisiz?</strong>{" "}
                            {stage.study_plan.checkpoint}
                          </p>
                          <Link to={"/guides/" + stage.study_plan.guide}>
                            Bosqich qo‘llanmasini ochish
                            <Icon name="ArrowUpRight" size={15} />
                          </Link>
                        </div>
                      )}
                    </div>
                  </Paper>
                );
              })}
            </div>
            <div className="course-note">
              <Icon name="CircleHelp" size={17} />
              <p>
                Barcha darslar ochiq. Bosqichlar — tavsiya etilgan ketma-ketlik;
                kerakli mavzuga istalgan payt qayting.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
