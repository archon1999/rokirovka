import { useEffect, useState } from "react";
import { Button, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { Link } from "react-router";
import { api, post } from "../../shared/api";
import { ErrorMessage } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { Disclosure } from "../../shared/Disclosure";
import { uzbekDateTime } from "../../shared/date";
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

interface ActiveBan {
  id: number;
  name: string;
  expires_at: string;
  evidence: {
    checked: number; matched: number; opponents: number; regular: number; median_ms: number;
    games: { game: string; ply: number; checked: number; matched: number }[];
  };
}

export function FairPlayPanel() {
  const [cases, setCases] = useState<Candidate[] | null>(null);
  const [bans, setBans] = useState<ActiveBan[]>([]);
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
        const data = await api<{ cases: Candidate[]; bans: ActiveBan[] }>("/admin/fair-play/", { signal: controller.signal });
        if (!controller.signal.aborted) { setCases(data.cases); setBans(data.bans ?? []); setError(""); }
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

  const lift = async (ban: ActiveBan) => {
    setSaving(String(ban.id));
    try {
      await post(`/admin/fair-play/bans/${ban.id}/lift/`);
      setBans((current) => current.filter((item) => item.id !== ban.id));
      setRevision((value) => value + 1);
      notify(`${ban.name} uchun jonli o‘yin ochildi.`, "success");
    } catch (e) { notify((e as Error).message); }
    finally { setSaving(null); }
  };

  return (
    <section aria-labelledby="fair-play-heading">
      <Typography variant="h2" id="fair-play-heading" sx={{ mb: 1.5 }}>Halol o‘yin nazorati</Typography>
      <Paper sx={{ p: 2 }}>
        <ErrorMessage message={error} onRetry={() => setRevision((value) => value + 1)} />
        {cases === null && !error && <Skeleton width="65%" />}
        {bans.length > 0 && <Typography component="h3" variant="subtitle1" fontWeight={650}>Faol avtobanlar</Typography>}
        {bans.map((ban) => (
          <Stack key={ban.id} gap={1} sx={{ py: 1.5, mb: 1.5, borderBottom: 1, borderColor: "divider" }}>
            <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ xs: "flex-start", sm: "center" }}>
              <div style={{ flex: 1 }}>
                <Typography component="strong">{ban.name}</Typography>
                <Typography variant="body2" color="text.secondary">Jonli o‘yin {uzbekDateTime(ban.expires_at)} gacha cheklangan (Toshkent vaqti).</Typography>
              </div>
              <Button variant="outlined" disabled={!!saving} onClick={() => void lift(ban)}>Cheklovni olib tashlash</Button>
            </Stack>
            <Disclosure title="Tekshiruv dalillari">
              <Typography variant="body2">{ban.evidence.checked} vaziyatdan {ban.evidence.matched} tasida yurish Stockfish tanloviga mos kelgan. {ban.evidence.opponents} xil raqibga qarshi yurish vaqti takrorlangan.</Typography>
              <Typography variant="body2" color="text.secondary">{ban.evidence.regular} ta yurish vaqti medianadan ({(ban.evidence.median_ms / 1000).toFixed(1).replace(".", ",")} s) ko‘pi bilan 0,4 soniyaga farq qilgan.</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
                {ban.evidence.games.map((item, i) => <Button key={item.game} component={Link} size="small"
                  to={`/analysis?game=${item.game}&ply=${item.ply - 1}`}>{i + 1}-partiya · {item.matched}/{item.checked}</Button>)}
              </Stack>
            </Disclosure>
          </Stack>
        ))}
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
