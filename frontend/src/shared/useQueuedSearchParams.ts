import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  createSearchParams,
  useLocation,
  useNavigationType,
  useSearchParams,
  type SetURLSearchParams,
} from "react-router";

/** Keep controlled filters responsive while BrowserRouter commits URL transitions. */
export function useQueuedSearchParams(): [URLSearchParams, SetURLSearchParams] {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [routeParams, setRouteParams] = useSearchParams();
  const [params, setParams] = useState(() => new URLSearchParams(routeParams));
  const latest = useRef(params);
  const queued = useRef<{
    pathname: string;
    latestKey: string | null;
    keys: Set<string>;
  } | null>(null);

  const synchronize = useCallback((next: URLSearchParams) => {
    latest.current = next;
    setParams((current) => current.toString() === next.toString() ? current : next);
  }, []);

  useLayoutEffect(() => {
    const pending = queued.current;
    if (pending && navigationType !== "POP" && pending.pathname === location.pathname) {
      // An earlier queued URL may commit after the next input is already visible.
      // Entry keys distinguish it from an external navigation to the same query.
      if (pending.keys.has(location.key) && location.key !== pending.latestKey) return;
    }
    queued.current = null;
    synchronize(new URLSearchParams(routeParams));
  }, [location.key, location.pathname, navigationType, routeParams, synchronize]);

  useEffect(() => {
    const restoreHistory = () => {
      queued.current = null;
      synchronize(new URLSearchParams(window.location.search));
    };
    window.addEventListener("popstate", restoreHistory);
    return () => window.removeEventListener("popstate", restoreHistory);
  }, [synchronize]);

  const update = useCallback<SetURLSearchParams>((nextInit, options) => {
    const next = createSearchParams(
      typeof nextInit === "function" ? nextInit(new URLSearchParams(latest.current)) : nextInit,
    );
    if (!queued.current || queued.current.pathname !== location.pathname) {
      queued.current = { pathname: location.pathname, latestKey: null, keys: new Set() };
    }
    const pending = queued.current;
    // Update both the next event's base and controlled fields before navigating.
    synchronize(next);
    setRouteParams(next, options);
    // BrowserRouter writes its new entry synchronously, before its React transition.
    const key: unknown = window.history.state?.key;
    if (typeof key === "string") {
      pending.latestKey = key;
      pending.keys.add(key);
    }
  }, [location.pathname, setRouteParams, synchronize]);

  return [params, update];
}
