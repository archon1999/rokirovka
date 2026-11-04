import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { post } from "../shared/api";
import { useSession } from "./Session";

const SESSION_KEY = "rokirovka.visit";
const SESSION_TIMEOUT = 30 * 60 * 1000;
type Source = "direct" | "search" | "social" | "referral";
type Visit = { last: number; source: Source; guest: boolean };
const sources: readonly Source[] = ["direct", "search", "social", "referral"];
const sections: Record<string, string> = {
  "": "home",
  learn: "learning", guides: "learning", studies: "learning", glossary: "learning",
  puzzles: "puzzles", games: "puzzles",
  play: "play", analysis: "analysis", review: "analysis",
  library: "library", tournaments: "tournaments", uzbekistan: "uzbekistan",
  ratings: "ratings", "master-games": "master_games", dashboard: "profile",
};

function entrySource(): Source {
  try {
    const referrer = new URL(document.referrer);
    if (referrer.origin === window.location.origin) return "direct";
    const host = referrer.hostname.toLowerCase();
    if (/(^|\.)(google\.[a-z.]+|bing\.com|yandex\.[a-z.]+|duckduckgo\.com)$/.test(host)) {
      return "search";
    }
    if (/(^|\.)(t\.me|telegram\.org|instagram\.com|facebook\.com|fb\.com|youtube\.com|tiktok\.com|x\.com|twitter\.com)$/.test(host)) {
      return "social";
    }
    return "referral";
  } catch {
    return "direct";
  }
}

function storedVisit(): Visit | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    return value && Number.isFinite(value.last) && sources.includes(value.source) &&
      typeof value.guest === "boolean" ? value : null;
  } catch {
    return null;
  }
}

export function VisitAnalytics() {
  const { pathname } = useLocation();
  const { user, loading, error } = useSession();
  const lastPath = useRef<string | null>(null);
  const lastVisit = useRef<Visit | null>(null);
  const signedIn = !!user && !user.is_guest;
  const guest = !!user?.is_guest;

  useEffect(() => {
    const root = pathname.split("/")[1];
    const section = Object.hasOwn(sections, root) ? sections[root] : undefined;
    if (!section || signedIn) {
      lastPath.current = null;
      return;
    }
    const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (loading || error || browser.globalPrivacyControl || browser.doNotTrack === "1") return;

    const record = () => {
      if (document.visibilityState !== "visible" || lastPath.current === pathname) return;
      lastPath.current = pathname;
      const now = Date.now();
      const previous = lastVisit.current ?? storedVisit();
      const active = previous && previous.last <= now && now - previous.last < SESSION_TIMEOUT;
      const newVisit = !active || previous.guest !== guest;
      const source = active ? previous.source : entrySource();
      const visit = { last: now, source, guest };
      lastVisit.current = visit;
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(visit));
      } catch {
        // The in-memory timestamp covers navigation when storage is unavailable.
      }
      void post("/visits/", { section, source, new_visit: newVisit }).catch(() => {});
    };

    record();
    document.addEventListener("visibilitychange", record);
    return () => document.removeEventListener("visibilitychange", record);
  }, [pathname, signedIn, guest, loading, error]);

  return null;
}
