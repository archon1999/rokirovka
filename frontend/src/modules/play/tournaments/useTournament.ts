import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "../../../app/Session";
import { useToast } from "../../../app/providers/Toast";
import { api, post } from "../../../shared/api";
import type { Tournament, TournamentSummary } from "./types";

export function useTournament(id?: string) {
  const [data, setData] = useState<Tournament | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const latest = useRef<Tournament | null>(null);
  const identity = useRef(id);
  const pending = useRef(false);
  const { ensureUser } = useSession();
  const notify = useToast();
  const receive = useCallback((incoming: Tournament) => {
    if (incoming.id !== identity.current) return;
    const old = latest.current;
    if (
      old &&
      (incoming.revision < old.revision ||
        (incoming.revision === old.revision &&
          incoming.server_now < old.server_now))
    )
      return;
    latest.current = incoming;
    setData(incoming);
    setError("");
  }, []);
  useEffect(() => {
    identity.current = id;
    latest.current = null;
    setData(null);
    setError("");
    if (!id) return;
    const controller = new AbortController();
    let loading = false,
      previousError = "";
    const load = async () => {
      if (loading || (document.hidden && latest.current)) return;
      loading = true;
      try {
        const incoming = await api<Tournament>(`/tournaments/${id}/`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          receive(incoming);
          previousError = "";
        }
      } catch (e) {
        if (controller.signal.aborted) return;
        const message = (e as Error).message;
        if (latest.current) {
          if (message !== previousError) notify(message);
          previousError = message;
        } else setError(message);
      } finally {
        loading = false;
      }
    };
    void load();
    const interval = window.setInterval(() => {
      if (
        !latest.current ||
        ["registration", "active"].includes(latest.current.status)
      )
        void load();
    }, 2000);
    document.addEventListener("visibilitychange", load);
    return () => {
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", load);
    };
  }, [id, attempt, receive, notify]);
  const act = async (
    kind: "join" | "leave" | "advance" | "cancel" | "edit",
    body: unknown = {},
  ) => {
    if (pending.current || !id) return false;
    pending.current = true;
    setBusy(true);
    try {
      await ensureUser();
      const path = `/tournaments/${id}/`;
      const incoming =
        kind === "edit" || kind === "leave"
          ? await api<Tournament>(path, {
              method: kind === "edit" ? "PATCH" : "DELETE",
              ...(kind === "edit" ? { body: JSON.stringify(body) } : {}),
            })
          : await post<Tournament>(
              path + (kind === "join" ? "" : kind + "/"),
              kind === "advance"
                ? { expected_round: latest.current?.current_round }
                : body,
            );
      receive(incoming);
      return true;
    } catch (e) {
      notify((e as Error).message);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return {
    data,
    error,
    busy,
    act,
    reload: () => setAttempt((value) => value + 1),
  };
}

export function useTournamentList(enabled: boolean, userId?: number) {
  const [data, setData] = useState<TournamentSummary[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setData(null);
    setError("");
    if (!enabled) return;
    const controller = new AbortController();
    let loading = false,
      hasLoaded = false;
    const load = async () => {
      if (loading || (document.hidden && hasLoaded)) return;
      loading = true;
      try {
        const incoming = await api<TournamentSummary[]>("/tournaments/", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          hasLoaded = true;
          setData(incoming);
          setError("");
        }
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      } finally {
        loading = false;
      }
    };
    void load();
    const interval = window.setInterval(load, 12000);
    document.addEventListener("visibilitychange", load);
    return () => {
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", load);
    };
  }, [enabled, userId, attempt]);
  return { data, error, reload: () => setAttempt((value) => value + 1) };
}

export function useTournamentSeconds(
  until: string | null | undefined,
  serverNow?: string,
) {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!until) {
      setSeconds(null);
      return;
    }
    const offset = serverNow ? Date.parse(serverNow) - Date.now() : 0;
    const tick = () =>
      setSeconds(
        Math.max(
          0,
          Math.ceil((Date.parse(until) - Date.now() - offset) / 1000),
        ),
      );
    tick();
    const interval = window.setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [until, serverNow]);
  return seconds;
}
