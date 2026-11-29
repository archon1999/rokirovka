import { useEffect, useState } from "react";
import { api } from "../../shared/api";

type Access = { fen: string; game: string | null; error?: string };

export function useAnalysisAccess(fen: string | null) {
  const [access, setAccess] = useState<Access | null>(null);
  useEffect(() => {
    setAccess(null);
    if (!fen) return;
    const controller = new AbortController();
    let pending = false;
    const check = async () => {
      if (pending) return;
      pending = true;
      try {
        const { game } = await api<{ game: string | null }>("/analysis/access/", {
          signal: controller.signal, cache: "no-store",
        });
        if (!controller.signal.aborted) setAccess({ fen, game });
      } catch (e) {
        if (!controller.signal.aborted) setAccess({ fen, game: null, error: (e as Error).message });
      } finally {
        pending = false;
      }
    };
    void check();
    const timer = window.setInterval(check, 5000);
    window.addEventListener("focus", check);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [fen]);
  return access?.fen === fen ? access : null;
}
