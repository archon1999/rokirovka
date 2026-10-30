import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";

type Position = { y: number; href?: string };
const positions = new Map<string, Position>();

function remember(key: string, position: Position) {
  positions.set(key, position);
  if (positions.size > 80) positions.delete(positions.keys().next().value!);
}

export function usePageNavigation(workspace: string) {
  const location = useLocation();
  const navigation = useNavigationType();
  const previous = useRef<{
    pathname: string;
    workspace: string;
    hash: string;
  } | null>(null);

  useLayoutEffect(() => {
    const native = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = native;
    };
  }, []);

  useLayoutEffect(() => {
    // Native chapter links retain history.state.key; each hash still needs its own position.
    const positionKey = location.key + location.hash;
    const last = previous.current;
    const changed =
      !last ||
      last.pathname !== location.pathname ||
      last.workspace !== workspace;
    const hashChanged =
      !!location.hash && (changed || last?.hash !== location.hash);
    previous.current = {
      pathname: location.pathname,
      workspace,
      hash: location.hash,
    };
    const saved = navigation === "POP" ? positions.get(positionKey) : undefined;
    let restoring = !!saved || hashChanged || changed;
    let observer: ResizeObserver | undefined;
    let timer: number | undefined;
    let frame: number | undefined;
    const main = document.getElementById("main");
    const capture = (event?: Event) => {
      if (restoring) return;
      const target =
        event?.target instanceof Element
          ? event.target
          : document.activeElement;
      const link = target?.closest<HTMLAnchorElement>("main a[href]");
      remember(positionKey, {
        y: window.scrollY,
        href: link?.getAttribute("href") || positions.get(positionKey)?.href,
      });
    };
    const savedLink = () =>
      saved?.href
        ? [
            ...document.querySelectorAll<HTMLAnchorElement>("main a[href]"),
          ].find((link) => link.getAttribute("href") === saved.href)
        : undefined;
    const finish = (restoreFocus = false) => {
      restoring = false;
      observer?.disconnect();
      clearTimeout(timer);
      if (restoreFocus) savedLink()?.focus({ preventScroll: true });
      capture();
      removeInterruptions();
    };
    const interrupt = () => finish();
    const interruptions = [
      "wheel",
      "touchstart",
      "pointerdown",
      "keydown",
    ] as const;
    const removeInterruptions = () =>
      interruptions.forEach((event) =>
        window.removeEventListener(event, interrupt, true),
      );
    const restore = () => {
      if (!restoring) return;
      let target = saved?.y ?? 0;
      if (!saved && hashChanged) {
        let id: string;
        try {
          id = decodeURIComponent(location.hash.slice(1));
        } catch {
          finish();
          return;
        }
        const anchor = document.getElementById(id);
        if (!anchor) return;
        target = Math.max(
          0,
          window.scrollY +
            anchor.getBoundingClientRect().top -
            (parseFloat(
              getComputedStyle(document.documentElement).scrollPaddingTop,
            ) || 0) -
            (parseFloat(getComputedStyle(anchor).scrollMarginTop) || 0),
        );
        target = Math.min(
          target,
          Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight,
          ),
        );
      }
      window.scrollTo({ top: target, behavior: "instant" });
      if (
        Math.abs(window.scrollY - target) < 2 &&
        (!saved?.href || savedLink())
      )
        finish(!!saved);
    };
    if (restoring) {
      if (!saved && changed) main?.focus({ preventScroll: true });
      // Catalog content arrives after the route. Restore again when its height grows.
      observer = new ResizeObserver(() => {
        frame = requestAnimationFrame(restore);
      });
      if (main) observer.observe(main);
      timer = window.setTimeout(() => finish(), 5000);
      interruptions.forEach((event) =>
        window.addEventListener(event, interrupt, {
          capture: true,
          passive: true,
        }),
      );
      restore();
    } else capture();
    window.addEventListener("scroll", capture, { passive: true });
    document.addEventListener("click", capture, true);
    return () => {
      observer?.disconnect();
      clearTimeout(timer);
      if (frame != null) cancelAnimationFrame(frame);
      removeInterruptions();
      window.removeEventListener("scroll", capture);
      document.removeEventListener("click", capture, true);
    };
  }, [location.key, location.pathname, location.hash, navigation, workspace]);
}
