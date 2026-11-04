import { Suspense, useEffect, useLayoutEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Alert } from "@mui/material";
import { useSession } from "./Session";
import { SiteHeader } from "./layouts/SiteHeader";
import { GlobalSearch } from "./layouts/GlobalSearch";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import { pageTitles } from "./navigation";
import { SiteFooter } from "./layouts/SiteFooter";
import { usePageNavigation } from "./usePageNavigation";
import { RouteSkeleton } from "./RouteSkeleton";
import { ChessBackdrop } from "../shared/ChessBackdrop";
import { usePageMotion } from "./usePageMotion";
import { trainingLaunch } from "../shared/training";

export function Layout() {
  const { error } = useSession();
  const [search, setSearch] = useState(false);
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const launchingPuzzle = location.pathname === "/puzzles" && !!trainingLaunch(params);
  const workspace =
    params.get("run") ||
    params.get("attempt") ||
    params.get("master") ||
    params.get("game") ||
    params.get("fen") ||
    "";
  usePageNavigation(workspace);
  useLayoutEffect(() => {
    const group = Object.keys(pageTitles).find(
      (path) => path !== "/" && location.pathname.startsWith(path + "/"),
    );
    document.title =
      (pageTitles[location.pathname] ||
        (group && pageTitles[group]) ||
        "Sahifa topilmadi") + " — Rokirovka";
  }, [location.pathname]);
  useEffect(() => setSearch(false), [location.pathname]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((value) => !value);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  const gameRoute = /^\/play\/(?!tournaments(?:\/|$))[^/]+$/.test(location.pathname);
  const focused =
    gameRoute || launchingPuzzle || /^\/(analysis|puzzles\/race\/)/.test(location.pathname) ||
    location.search.includes("run=") ||
    location.search.includes("attempt=");
  const playing =
    gameRoute || launchingPuzzle || /^\/puzzles\/race\/[^/]+$/.test(location.pathname) ||
    (location.pathname === "/puzzles" && !!params.get("run")) ||
    (location.pathname.startsWith("/studies/") && !!params.get("run")) ||
    (location.pathname === "/games" && !!params.get("attempt"));
  usePageMotion(location.pathname, focused);
  return (
    <>
      {!focused && <ChessBackdrop />}
      <a className="skip-link" href="#main">
        Asosiy kontentga o‘tish
      </a>
      {!playing && <SiteHeader onSearch={() => setSearch(true)} />}
      <main
        id="main"
        tabIndex={-1}
        className={
          "main-container" +
          (location.pathname === "/" ? " home-main" : "") +
          (focused ? " workspace-main" : "") +
          (location.pathname === "/analysis" ? " analysis-main" : "") +
          (playing ? " play-main" : "")
        }
      >
        {error && <Alert severity="error">Ulanishni tekshiring. {error}</Alert>}
        <RouteErrorBoundary key={location.pathname}>
          <Suspense
            fallback={
              <div className="skeleton-route" data-route-skeleton>
                <RouteSkeleton />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </RouteErrorBoundary>
      </main>
      {!focused && <SiteFooter />}
      <GlobalSearch open={search} close={() => setSearch(false)} />
    </>
  );
}
