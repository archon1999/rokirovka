import { RaceLobbySkeleton } from "../play/PlaySkeletons";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button, Paper, Stack, TextField, InputAdornment, IconButton, Tooltip, Typography } from "@mui/material";
import { useSession } from "../../app/Session";
import { PageIntro, ErrorMessage, Pill } from "../../shared/ui";
import { useToast } from "../../app/providers/Toast";
import { Icon } from "../../shared/Icon";
import { FocusHeader } from "../../shared/FocusHeader";
import { api, post } from "../../shared/api";
import { TrainingSession } from "./TrainingSession";
import { RaceKnight, RaceTrack } from "./RaceTrack";
import type { Racer } from "./race-model";
import { usePageTitle } from "../../shared/usePageTitle";

interface Room {
  id: string; owner_id: number; starts_at: string | null; expires_at: string | null;
  server_now: string; finished: boolean; run_id: string | null; players: Racer[];
}

export default function RacePage() {
  usePageTitle("Masalalar poygasi");
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, ensureUser } = useSession();
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const notify = useToast();
  useEffect(() => {
    setRoom(null); setError("");
    if (!id) return;
    const controller = new AbortController();
    let loading = false;
    let timer: number | undefined;
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const data = await api<Room>(`/races/${id}/`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setRoom(data); setError("");
        if (data.finished) window.clearInterval(timer);
      } catch (e) { if (!controller.signal.aborted) setError((e as Error).message); }
      finally { loading = false; }
    };
    void load();
    timer = window.setInterval(() => void load(), 1800);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [id]);
  useEffect(() => { if (error && room) notify(error); }, [error, !!room, notify]);
  const action = async (kind: "create" | "join" | "start") => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {
      await ensureUser();
      const result = await post<Room>(kind === "create" ? "/races/" : `/races/${id}/${kind === "start" ? "start/" : ""}`);
      setRoom(result);
      if (kind === "create") navigate(`/puzzles/race/${result.id}`);
    } catch (e) { notify((e as Error).message); }
    finally { pending.current = false; setBusy(false); }
  };
  const copyInvite = async () => {
    try { await navigator.clipboard.writeText(window.location.href); notify("Poyga havolasi nusxalandi.", "success"); }
    catch { notify("Havolani taklif maydonidan nusxalang.", "info"); }
  };
  return <>
    {id ? <FocusHeader title="Masalalar poygasi" backTo="/puzzles/race" backLabel="Poyga sahifasi">
      {room?.starts_at && <Pill><Icon name="Users" size={13} />{room.players.length} / 8</Pill>}
    </FocusHeader> : <PageIntro eyebrow="" title="Masalalar poygasi" description="" />}
    {!room && <ErrorMessage message={error} />}
    {!id ? <div className="race-welcome">
      <Paper className="panel">
        <Stack spacing={3} alignItems="flex-start">
          <Typography component="p" color="text.secondary">2–8 kishi · 3 daqiqa · bir xil masalalar. Teng ochkoda xatosi kamroq o‘yinchi yutadi.</Typography>
          <Button variant="contained" onClick={() => void action("create")} disabled={busy}>Poyga yaratish<Icon name="ArrowRight" size={18} /></Button>
        </Stack>
      </Paper>
    </div> : !room ? !error && <RaceLobbySkeleton /> : !room.starts_at ? <Paper className="race-grid-lobby">
      <div className="race-grid-lobby-heading"><h2>Ishtirokchilar</h2><span className="race-lobby-count">{room.players.length}<small> / 8</small></span></div>
      <div className="race-grid-seats" role="list" aria-label="Poyga ishtirokchilari">
        {Array.from({ length: 8 }, (_, i) => {
          const player = room.players[i];
          return <div role="listitem" className={"race-grid-seat" + (!player ? " is-empty" : player.id === user?.id ? " is-own" : "")} key={i}>
            <span className="race-grid-number">{String(i + 1).padStart(2, "0")}</span><span className="race-seat-knight">{player ? <RaceKnight /> : <Icon name="UserPlus" size={21} />}</span>
            <div><strong>{player?.name || "Bo‘sh joy"}</strong>{player && (player.id === room.owner_id || player.id === user?.id) && <small>{player.id === room.owner_id ? "Xona egasi" : "Siz"}{player.id === room.owner_id && player.id === user?.id ? " · siz" : ""}</small>}</div>
          </div>;
        })}
      </div>
      <div className="race-lobby-invite"><TextField fullWidth size="small" label="Taklif havolasi" value={window.location.href} slotProps={{ input: { readOnly: true, endAdornment: <InputAdornment position="end"><Tooltip title="Havolani nusxalash"><IconButton aria-label="Poyga havolasini nusxalash" onClick={() => void copyInvite()}><Icon name="Copy" size={17} /></IconButton></Tooltip></InputAdornment> } }} />
        {!room.run_id ? <Button variant="contained" disabled={busy || room.players.length >= 8} onClick={() => void action("join")}>Qo‘shilish<Icon name="ArrowRight" size={17} /></Button> : room.owner_id === user?.id ? <Button variant="contained" disabled={busy || room.players.length < 2} onClick={() => void action("start")}>Boshlash<Icon name="Flag" size={17} /></Button> : <span className="race-waiting-owner"><Icon name="Clock3" size={16} />Xona egasi boshlashini kuting</span>}
      </div>
      {room.players.length < 2 && <p className="race-lobby-note">Boshlash uchun kamida 2 kishi kerak.</p>}
    </Paper> : room.run_id ? <TrainingSession key={room.run_id} id={room.run_id} embedded onRestart={() => navigate("/puzzles/race")}
      standings={(run) => <RaceTrack players={room.players} ownId={user?.id} run={run} finished={room.finished} />} /> : <Paper className="race-spectator panel">
      <h2>{room.finished ? "Poyga yakunlandi" : "Poyga davom etmoqda"}</h2><RaceTrack players={room.players} finished={room.finished} /><Button onClick={() => navigate("/puzzles/race")}>Yangi poyga<Icon name="ArrowRight" size={17} /></Button>
    </Paper>}
  </>;
}
