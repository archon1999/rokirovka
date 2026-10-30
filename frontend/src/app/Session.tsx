import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "../shared/types";
import { api, post } from "../shared/api";

interface SessionState {
  user: User | null;
  loading: boolean;
  error: string;
  ensureUser: () => Promise<User>;
  refresh: () => Promise<void>;
  setUser: (u: User | null) => void;
}
const SessionContext = createContext<SessionState | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const setUser = useCallback((value: User | null) => {
    setUserState(value);
    setError("");
  }, []);
  const guestRequest = useRef<Promise<User> | null>(null);
  const ready = useRef<Promise<void> | null>(null);
  const refresh = useCallback(async () => {
    const data = await api<{ user: User | null }>("/session/");
    setUser(data.user);
  }, [setUser]);
  useEffect(() => {
    ready.current = refresh()
      .catch((e) => setError(String(e.message)))
      .finally(() => setLoading(false));
  }, [refresh]);
  const ensureUser = useCallback(async () => {
    await ready.current;
    if (user) return user;
    if (!guestRequest.current)
      guestRequest.current = post<{ user: User }>("/session/guest/")
        .then((data) => {
          setUser(data.user);
          return data.user;
        })
        .finally(() => {
          guestRequest.current = null;
        });
    return guestRequest.current;
  }, [user, setUser]);
  return (
    <SessionContext.Provider
      value={{ user, loading, error, ensureUser, refresh, setUser }}
    >
      {children}
    </SessionContext.Provider>
  );
}
export function useSession() {
  const state = useContext(SessionContext);
  if (!state) throw new Error("SessionProvider missing");
  return state;
}
