import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, Link } from "react-router";
import { Button } from "@mui/material";
import { SessionProvider } from "./Session";
import { AppearanceProvider } from "./providers/Appearance";
import { ToastProvider } from "./providers/Toast";
import { Layout } from "./Layout";
import { AuthLayout } from "../modules/auth/AuthLayout";
import { AuthFormSkeleton } from "../modules/auth/AuthSkeleton";
import { Icon } from "../shared/Icon";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import { SeoManager } from "../shared/SeoManager";
import { VisitAnalytics } from "./VisitAnalytics";

const Home = lazy(() => import("../modules/home/HomePage"));
const Learn = lazy(() => import("../modules/learning/LearnPage"));
const Lesson = lazy(() => import("../modules/learning/LessonPage"));
const Puzzles = lazy(() => import("../modules/training/PuzzlesPage"));
const Race = lazy(() => import("../modules/training/RacePage"));
const Library = lazy(() => import("../modules/library/LibraryPage"));
const Dashboard = lazy(() => import("../modules/dashboard/DashboardPage"));
const Glossary = lazy(() => import("../modules/learning/GlossaryPage"));
const Games = lazy(() => import("../modules/games/GamesPage"));
const Play = lazy(() => import("../modules/play/PlayPage"));
const Tournaments = lazy(() => import("../modules/play/TournamentsPage"));
const WorldTournaments = lazy(() => import("../modules/archive/WorldTournamentsPage"));
const Game = lazy(() => import("../modules/play/GamePage"));
const Analysis = lazy(() => import("../modules/play/AnalysisPage"));
const Uzbekistan = lazy(() => import("../modules/archive/UzbekistanPage"));
const Ratings = lazy(() => import("../modules/archive/RatingsPage"));
const Player = lazy(() => import("../modules/archive/PlayerPage"));
const Event = lazy(() => import("../modules/archive/EventPage"));
const MasterGames = lazy(() => import("../modules/archive/MasterGamesPage"));
const Auth = lazy(() => import("../modules/auth/AuthPage"));
const Guides = lazy(() => import("../modules/guides/GuidesPage"));
const Studies = lazy(() => import("../modules/studies/StudiesPage"));
const Study = lazy(() => import("../modules/studies/StudyPage"));
const Review = lazy(() => import("../modules/play/GameReviewPage"));
const Visitors = lazy(() => import("../modules/admin/VisitorsPage"));

function MissingPage() {
  return (
    <div className="missing-page">
      <span className="missing-code">404</span>
      <h1>Sahifa topilmadi</h1>
      <p>Manzil o‘zgargan yoki noto‘g‘ri kiritilgan bo‘lishi mumkin.</p>
      <Button component={Link} to="/" variant="contained">
        Bosh sahifaga qaytish
        <Icon name="ArrowRight" size={18} />
      </Button>
    </div>
  );
}
export default function App() {
  return (
    <AppearanceProvider>
      <ToastProvider>
        <SessionProvider>
          <BrowserRouter>
            <SeoManager />
            <VisitAnalytics />
            <RouteErrorBoundary>
              <Routes>
                <Route
                  path="login"
                  element={
                    <Suspense
                      fallback={
                        <AuthLayout>
                          <AuthFormSkeleton />
                        </AuthLayout>
                      }
                    >
                      <Auth />
                    </Suspense>
                  }
                />
                <Route
                  path="register"
                  element={
                    <Suspense
                      fallback={
                        <AuthLayout>
                          <AuthFormSkeleton register />
                        </AuthLayout>
                      }
                    >
                      <Auth />
                    </Suspense>
                  }
                />
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="learn" element={<Learn />} />
                  <Route path="learn/:slug" element={<Lesson />} />
                  <Route path="puzzles" element={<Puzzles />} />
                  <Route path="puzzles/race" element={<Race />} />
                  <Route path="puzzles/race/:id" element={<Race />} />
                  <Route path="library" element={<Library />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="admin" element={<Visitors />} />
                  <Route path="admin/visitors" element={<Visitors />} />
                  <Route path="glossary" element={<Glossary />} />
                  <Route path="guides" element={<Guides />} />
                  <Route path="guides/:slug" element={<Guides />} />
                  <Route path="games" element={<Games />} />
                  <Route path="play" element={<Play />} />
                  <Route path="tournaments" element={<WorldTournaments />} />
                  <Route path="tournaments/:id" element={<Tournaments />} />
                  <Route path="play/tournaments" element={<Tournaments />} />
                  <Route path="play/tournaments/:id" element={<Tournaments />} />
                  <Route path="play/:id" element={<Game />} />
                  <Route path="analysis" element={<Analysis />} />
                  <Route path="studies" element={<Studies />} />
                  <Route path="studies/:slug" element={<Study />} />
                  <Route path="review/:id" element={<Review />} />
                  <Route path="uzbekistan" element={<Uzbekistan />} />
                  <Route path="ratings" element={<Ratings />} />
                  <Route path="master-games" element={<MasterGames />} />
                  <Route path="uzbekistan/players/:slug" element={<Player />} />
                  <Route path="uzbekistan/events/:slug" element={<Event />} />
                  <Route path="*" element={<MissingPage />} />
                </Route>
              </Routes>
            </RouteErrorBoundary>
          </BrowserRouter>
        </SessionProvider>
      </ToastProvider>
    </AppearanceProvider>
  );
}
