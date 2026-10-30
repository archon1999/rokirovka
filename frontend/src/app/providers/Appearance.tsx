import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { flushSync } from "react-dom";
import { createAppTheme } from "../theme/createAppTheme";
import { motion } from "../theme/motion";

type ThemeOrigin = { x: number; y: number };
const AppearanceContext = createContext<{
  dark: boolean;
  toggleTheme: (origin?: ThemeOrigin) => void;
}>({ dark: false, toggleTheme: () => {} });

function savedDarkMode() {
  try {
    return localStorage.getItem("rokirovka-theme") === "dark";
  } catch {
    return false;
  }
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(savedDarkMode);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const currentDark = useRef(dark);
  const activeTransition = useRef<ViewTransition | null>(null);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    try {
      localStorage.setItem("rokirovka-theme", dark ? "dark" : "light");
    } catch {
      // The appearance switch also works when browser storage is unavailable.
    }
  }, [dark]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (reducedMotion) activeTransition.current?.skipTransition();
  }, [reducedMotion]);
  useEffect(() => () => {
    activeTransition.current?.skipTransition();
    clearTimeout(fadeTimer.current);
    delete document.documentElement.dataset.themeTransition;
  }, []);

  const toggleTheme = useCallback((origin?: ThemeOrigin) => {
    const root = document.documentElement;
    const next = !currentDark.current;
    currentDark.current = next;
    activeTransition.current?.skipTransition();
    clearTimeout(fadeTimer.current);
    const update = () => setDark(next);
    if (reducedMotion) {
      delete root.dataset.themeTransition;
      flushSync(update);
      return;
    }
    if (!document.startViewTransition) {
      root.dataset.themeTransition = "fade";
      flushSync(update);
      fadeTimer.current = setTimeout(() => {
        delete root.dataset.themeTransition;
      }, motion.duration);
      return;
    }
    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 32;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    root.dataset.themeTransition = "reveal";
    const transition = document.startViewTransition(() => flushSync(update));
    activeTransition.current = transition;
    void transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: motion.duration,
          easing: motion.easing,
          pseudoElement: "::view-transition-new(root)",
        },
      );
    }).catch(() => {
      // A rapid second click or a hidden tab may skip the snapshot animation.
    });
    void transition.finished.catch(() => {}).finally(() => {
      if (activeTransition.current === transition) {
        activeTransition.current = null;
        delete root.dataset.themeTransition;
      }
    });
  }, [reducedMotion]);

  const theme = useMemo(() => createAppTheme(dark, reducedMotion), [dark, reducedMotion]);
  const appearance = useMemo(() => ({ dark, toggleTheme }), [dark, toggleTheme]);
  return (
    <AppearanceContext.Provider value={appearance}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppearanceContext.Provider>
  );
}
export const useAppearance = () => useContext(AppearanceContext);
