import { pageIntros } from "../../shared/pageIntros";
import { SkeletonLayout, SkText } from "../../shared/LoadingSkeleton";
import { StudyListSkeleton } from "./StudySkeletons";
import { Link, useSearchParams } from "react-router";
import { Button, ButtonBase, Paper } from "@mui/material";
import { useSession } from "../../app/Session";
import { useResource } from "../../shared/useResource";
import { ErrorMessage, PageIntro, Pill } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import type { StudyLesson } from "./types";

export default function StudiesPage() {
  const { user } = useSession();
  const { data, loading, error, reload } = useResource<StudyLesson[]>(
    "/studies/",
    user?.id || 0,
  );
  const [params, setParams] = useSearchParams();
  const kind = ["master", "endgame"].includes(params.get("kind") || "")
    ? params.get("kind")!
    : "all";
  const lessons =
    data?.filter((lesson) => kind === "all" || lesson.kind === kind) || [];
  return (
    <>
      <PageIntro eyebrow="INTERAKTIV DARSLAR" {...pageIntros["/studies"]} />
      <div className="study-catalog-toolbar">
        <div className="segmented-control" aria-label="Interaktiv dars turi">
          {[
            ["all", "Barchasi"],
            ["master", "Mashhur partiyalar"],
            ["endgame", "Endshpil kursi"],
          ].map(([value, label]) => (
            <ButtonBase
              key={value}
              aria-pressed={kind === value}
              onClick={() => setParams(value === "all" ? {} : { kind: value })}
            >
              {label}
            </ButtonBase>
          ))}
        </div>
        {loading ? (
          <span>
            <SkeletonLayout>
              <SkText width={150} />
            </SkeletonLayout>
          </span>
        ) : (
          data && (
            <span>
              {lessons.length} dars ·{" "}
              {lessons.reduce((sum, lesson) => sum + lesson.count, 0)} vaziyat
            </span>
          )
        )}
      </div>
      <ErrorMessage message={error} onRetry={reload} />
      {loading ? (
        <StudyListSkeleton />
      ) : (
        <Paper component="section" className="study-catalog-list">
          {lessons.map((lesson, index) => (
            <Link
              key={lesson.slug}
              to={lesson.url}
              className="study-catalog-row"
            >
              <span className="study-order">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h2>{lesson.title}</h2>
                <p>{lesson.summary}</p>
                <small>
                  {lesson.count} vaziyat · {lesson.minutes} daqiqa
                </small>
              </div>
              {lesson.completed && <Pill>O‘tilgan</Pill>}
              <Icon name="ArrowUpRight" size={18} />
            </Link>
          ))}
        </Paper>
      )}
      <div className="info-callout">
        <Icon name="BookOpen" />
        <p>
          Har vaziyatda o‘zingiz qaror qabul qilasiz. To‘g‘ri javobdan keyin
          izohni o‘qing; bir nechta kuchli davom bo‘lsa, ular ham qabul
          qilinadi.
        </p>
        <Button component={Link} to="/master-games">
          Partiyalar arxivi
        </Button>
      </div>
    </>
  );
}
