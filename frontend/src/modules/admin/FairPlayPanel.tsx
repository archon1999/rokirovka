import { useEffect, useState } from "react";
import { Button, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { Link } from "react-router";
import { api, post } from "../../shared/api";
import { ErrorMessage } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { useToast } from "../../app/providers/Toast";

interface Candidate {
  game: string;
  side: "white" | "black";
  white: string;
  black: string;
  live: boolean;
  checked: number;
  matched: number;
  first_match: number;
}

export function FairPlayPanel() {
  const [cases, setCases] = useState<Candidate[] | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState<string | null>(null);
  const notify = useToast();
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    const refresh = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const data = await api<{ cases: Candidate[] }>("/admin/fair-play/", { signal: controller.signal });
        if (!controller.signal.aborted) { setCases(data.cases); setError(""); }
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      } finally { pending = false; }
    };
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [revision]);

  const reviewed = async (item: Candidate) => {
    setSaving(item.game + item.side);
    try {
      await post(`/admin/fair-play/${item.game}/review/`, { side: item.side });
      setRevision((value) => value + 1);
    } catch (e) { notify((e as Error).message); }
    finally { setSaving(null); }
  };

  return (
    <section aria-labelledby="fair-play-heading">
      <Typography variant="h2" id="fair-play-heading" sx={{ mb: 1.5 }}>Halol o‘yin nazorati</Typography>
      <Paper sx={{ p: 2 }}>
        <ErrorMessage message={error} onRetry={() => setRevision((value) => value + 1)} />
        {cases === null && !error && <Skeleton width="65%" />}
        {cases?.length === 0 && <Typography variant="body2">Oxirgi 30 kunda ko‘rib chiqishni kutayotgan partiya yo‘q.</Typography>}
        {!!cases?.length && <Typography color="text.secondary" variant="body2">Tanlangan vaziyatlarda Stockfish bilan tez-tez mos kelgan yurishlar. Xulosa qilishdan oldin partiyani ko‘rib chiqing.</Typography>}
        {cases?.map((item) => (
          <Stack key={item.game + item.side} direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}
            sx={{ py: 1.5, borderBottom: 1, borderColor: "divider", "&:last-child": { border: 0, pb: 0 } }}>
            <div style={{ flex: 1 }}>
              <Typography component="strong">{item[item.side]} · {item.side === "white" ? "Oq" : "Qora"}</Typography>
              <Typography variant="body2" color="text.secondary">Raqib — {item[item.side === "white" ? "black" : "white"]} · {item.live ? "Davom etmoqda" : "Yakunlangan"}</Typography>
              <Typography variant="body2">{item.checked} vaziyatdan {item.matched} tasida birinchi variant tanlangan.</Typography>
            </div>
            <Button component={Link} to={item.live ? `/play/${item.game}` : `/analysis?game=${item.game}&ply=${item.first_match - 1}`}>Partiyani ochish</Button>
            <Button disabled={!!saving} onClick={() => void reviewed(item)} startIcon={<Icon name="Check" size={16} />}>Ko‘rib chiqildi</Button>
          </Stack>
        ))}
      </Paper>
    </section>
  );
}
