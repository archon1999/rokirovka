import { Paper } from "@mui/material";
import { useLocation } from "react-router";
import { useSession } from "./Session";
import { pageIntros } from "../shared/pageIntros";
import {
  SkeletonLayout,
  SkBack,
  SkBlock,
  SkButton,
  SkIntro,
  SkFocusHeader,
  SkSectionTitle,
  SkText,
} from "../shared/LoadingSkeleton";
import { HomeSkeleton } from "../modules/home/HomeSkeleton";
import {
  CurriculumSkeleton,
  LessonSkeleton,
  LetterSkeleton,
  TermsSkeleton,
} from "../modules/learning/LearningSkeletons";
import {
  GuideCardsSkeleton,
  GuideReaderSkeleton,
} from "../modules/guides/GuideSkeletons";
import { LibrarySkeleton } from "../modules/library/LibrarySkeleton";
import {
  EventSkeleton,
  MasterGamesSkeleton,
  PlayerCardsSkeleton,
  PlayerSkeleton,
  RatingsTableSkeleton,
  SeasonsSkeleton,
  WorldTournamentsSkeleton,
} from "../modules/archive/ArchiveSkeletons";
import {
  AnalysisSkeleton,
  RaceLobbySkeleton,
  RaceWelcomeSkeleton,
  ReviewSkeleton,
  TournamentDetailSkeleton,
  TournamentListSkeleton,
  WorkspaceSkeleton,
} from "../modules/play/PlaySkeletons";
import {
  StudyIntroSkeleton,
  StudyListSkeleton,
} from "../modules/studies/StudySkeletons";
import { DashboardSkeleton } from "../modules/dashboard/DashboardSkeleton";
import { SetupSkeleton } from "../modules/training/SetupSkeleton";
import { VisitorSkeleton } from "../modules/admin/VisitorSkeleton";
import { trainingLaunch } from "../shared/training";

function Toolbar({ count = 4 }: { count?: number }) {
  return (
    <div className="sk-toolbar">
      {Array.from({ length: count }, (_, i) => (
        <SkBlock key={i} width={i === 0 ? 230 : 110} height={40} />
      ))}
    </div>
  );
}

export function RouteSkeleton() {
  const { pathname, search } = useLocation();
  const { user } = useSession();
  const params = new URLSearchParams(search);
  if (/^\/admin(?:\/visitors)?\/?$/.test(pathname)) return <VisitorSkeleton />;
  if (pathname === "/") return <HomeSkeleton member={!!user} />;
  if (pathname.startsWith("/learn/")) return <LessonSkeleton />;
  if (pathname.startsWith("/guides/")) return <GuideReaderSkeleton />;
  if (pathname.startsWith("/uzbekistan/players/")) return <PlayerSkeleton />;
  if (pathname.startsWith("/uzbekistan/events/")) return <EventSkeleton />;
  if (pathname.startsWith("/play/") && !pathname.startsWith("/play/tournaments"))
    return <WorkspaceSkeleton kind="game" />;
  if (pathname.startsWith("/review/")) return <ReviewSkeleton />;
  if (pathname.startsWith("/studies/"))
    return params.has("run") ? (
      <WorkspaceSkeleton kind="study" />
    ) : (
      <StudyIntroSkeleton />
    );
  if (pathname === "/puzzles" && (params.has("run") || trainingLaunch(params)))
    return <WorkspaceSkeleton />;
  if (pathname === "/games" && params.has("attempt"))
    return <WorkspaceSkeleton kind="drill" />;
  if (pathname === "/analysis")
    return (
      <AnalysisSkeleton
        source={params.has("master") || params.has("game")}
        master={params.has("master")}
      />
    );
  if (pathname.startsWith("/puzzles/race/"))
    return (
      <SkeletonLayout>
        <SkFocusHeader />
        <RaceLobbySkeleton />
      </SkeletonLayout>
    );
  if (pathname.startsWith("/tournaments/") || pathname.startsWith("/play/tournaments/"))
    return (
      <SkeletonLayout>
        <SkBack />
        <SkIntro action />
        <TournamentDetailSkeleton />
      </SkeletonLayout>
    );
  return (
    <SkeletonLayout>
      {pathname === "/play/tournaments" && <SkBack />}
      <SkIntro
        {...pageIntros[pathname as keyof typeof pageIntros]}
        action={[
          "/learn",
          "/library",
          "/uzbekistan",
          "/master-games",
          "/ratings",
          "/play",
          "/play/tournaments",
          "/dashboard",
        ].includes(pathname)}
      />
      {pathname === "/learn" && <CurriculumSkeleton />}
      {pathname === "/library" && (
        <>
          <Toolbar count={6} />
          <LibrarySkeleton tab={params.get("tab") || "all"} />
        </>
      )}
      {pathname === "/guides" && (
        <>
          <div className="guide-catalog-toolbar">
            <SkBlock width={400} height={46} />
            <SkText width={120} />
          </div>
          <div className="filter-row guide-filters">
            <LetterSkeleton count={10} width={80} />
          </div>
          <GuideCardsSkeleton />
        </>
      )}
      {pathname === "/glossary" && (
        <>
          <div className="glossary-toolbar">
            <SkBlock height={46} />
            <SkText width={90} />
          </div>
          <div className="glossary-letters">
            <LetterSkeleton />
          </div>
          <TermsSkeleton />
        </>
      )}
      {pathname === "/master-games" && (
        <MasterGamesSkeleton series={params.has("series")} />
      )}
      {pathname === "/ratings" && (
        <>
          <div className="rating-source-bar">
            <SkText width={280} />
            <SkText width={260} />
          </div>
          <Paper className="world-rating-panel">
            <div className="ratings-controls">
              <SkBlock width={270} height={40} />
              <SkBlock width={180} height={40} />
            </div>
            <div className="ratings-toolbar">
              <SkBlock height={46} />
              <SkBlock height={46} />
              <SkBlock height={40} />
            </div>
            <RatingsTableSkeleton
              expected={params.get("view") !== "official"}
            />
          </Paper>
        </>
      )}
      {pathname === "/uzbekistan" && (
        <>
          <div className="archive-section-nav">
            <SkText width={140} />
            <SkText width={110} />
            <SkText width={90} />
          </div>
          <div className="archive-players-heading">
            <SkSectionTitle />
            <SkBlock width={330} height={46} />
          </div>
          <div className="archive-player-toolbar">
            <SkBlock width={270} height={40} />
            <SkBlock width={190} height={40} />
            <SkText width={170} />
          </div>
          <PlayerCardsSkeleton />
          <section className="home-section">
            <SkSectionTitle />
            <Toolbar />
            <SeasonsSkeleton />
          </section>
        </>
      )}
      {pathname === "/studies" && (
        <>
          <div className="study-catalog-toolbar">
            <SkBlock width={400} height={40} />
            <SkText width={150} />
          </div>
          <StudyListSkeleton />
        </>
      )}
      {pathname === "/dashboard" && <DashboardSkeleton />}
      {["/play", "/puzzles"].includes(pathname) && (
        <SetupSkeleton puzzle={pathname === "/puzzles"} />
      )}
      {pathname === "/play/tournaments" && <TournamentListSkeleton />}
      {pathname === "/tournaments" && <WorldTournamentsSkeleton />}
      {pathname === "/puzzles/race" && <RaceWelcomeSkeleton />}
      {pathname === "/games" && (
        <div className="educational-games">
          {Array.from({ length: 6 }, (_, i) => (
            <Paper className="educational-game" key={i}>
              <div className="educational-art">
                <SkBlock width={44} height={44} />
                <SkBlock width={145} height={145} />
              </div>
              <div>
                <span className="overline">
                  <SkText width={110} />
                </span>
                <h2>
                  <SkText width="70%" />
                </h2>
                <p>
                  <SkText lines={2} width="85%" />
                </p>
                <div className="drill-stats">
                  <SkText width={180} />
                </div>
                <SkButton width="100%" />
              </div>
            </Paper>
          ))}
        </div>
      )}
    </SkeletonLayout>
  );
}
