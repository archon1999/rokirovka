import { RaceLobbySkeleton } from "../play/PlaySkeletons";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button, Paper, TextField, InputAdornment, IconButton, Tooltip } from "@mui/material";
import { useSession } from "../../app/Session";
import { PageIntro, ErrorMessage, Pill } from "../../shared/ui";
import { useToast } from "../../app/providers/Toast";
import { Icon } from "../../shared/Icon";
import { FocusHeader } from "../../shared/FocusHeader";
import { ChessIllustration } from "../../shared/ChessIllustration";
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
    catch { notify("Havolani manzil satridan nusxalang.", "info"); }
  };
  return <>
    {id ? <FocusHeader title="Masalalar poygasi" backTo="/puzzles/race" backLabel="Poyga sahifasi">
      {room && <Pill><Icon name="Users" size={13} />{room.players.length} / 8</Pill>}
    </FocusHeader> : <PageIntro eyebrow="DO‘STLAR BILAN" title="Masalalar poygasi" description="Bir xil vaziyatlar. Uch daqiqa. Kim ko‘proq masala yechadi?" />}
    {!room && <ErrorMessage message={error} />}
    {!id ? <div className="race-welcome">
      <Paper className="race-start-card">
        <div className="race-start-copy"><span className="race-overline"><Icon name="Flag" size={15} />2–8 ISHTIROKCHI</span><h2>Start chizig‘ida uchrashamiz.</h2>
          <p>Xona yarating, do‘stlaringizni taklif qiling va birga boshlang. Har yechilgan masala sizni oldinga olib chiqadi.</p>
          <Button variant="contained" size="large" onClick={() => void action("create")} disabled={busy}>Xona yaratish<Icon name="ArrowRight" size={18} /></Button>
          <small>Mehmon sifatida ham qatnashish mumkin.</small>
        </div><div className="race-start-art"><ChessIllustration variant="storm" /><span className="race-checkered" /></div>
      </Paper>
      <div className="race-rules">{[
        ["Users", "Do‘stlarni yig‘ing", "Kamida ikki kishi. Havola orqali kirish kifoya."],
        ["Clock3", "Bir vaqtda boshlang", "3 soniyalik start, keyin 3 daqiqa poyga."],
        ["Trophy", "Ko‘proq masala yeching", "Hisob teng bo‘lsa, kamroq xato qilgan oldinda."],
      ].map(([icon, title, text], i) => <div key={title}><span className="race-rule-icon"><Icon name={icon} size={20} /></span><small>0{i + 1}</small><h3>{title}</h3><p>{text}</p></div>)}</div>
    </div> : !room ? !error && <RaceLobbySkeleton /> : !room.starts_at ? <Paper className="race-grid-lobby">
      <div className="race-grid-lobby-heading"><div><span className="race-overline"><Icon name="Flag" size={15} />START OLDIDAN</span><h2>{room.players.length} ishtirokchi tayyor</h2><p>Hamma yig‘ilgach, xona egasi start beradi.</p></div><span className="race-lobby-count">{room.players.length}<small> / 8</small></span></div>
      <div className="race-grid-seats" role="list" aria-label="Poyga ishtirokchilari">
        {Array.from({ length: 8 }, (_, i) => {
          const player = room.players[i];
          return <div role="listitem" className={"race-grid-seat" + (!player ? " is-empty" : player.id === user?.id ? " is-own" : "")} key={i}>
            <span className="race-grid-number">{String(i + 1).padStart(2, "0")}</span><span className="race-seat-knight">{player ? <RaceKnight /> : <Icon name="UserPlus" size={21} />}</span>
            <div><strong>{player?.name || "Bo‘sh joy"}</strong><small>{!player ? "Do‘stingiz uchun" : player.id === room.owner_id ? "Xona egasi" : "Tayyor"}{player?.id === user?.id ? " · siz" : ""}</small></div>
            {player && <Icon name="CheckCircle2" size={17} />}
          </div>;
        })}
      </div>
      <div className="race-lobby-invite"><TextField fullWidth size="small" label="Taklif havolasi" value={window.location.href} slotProps={{ input: { readOnly: true, endAdornment: <InputAdornment position="end"><Tooltip title="Havolani nusxalash"><IconButton aria-label="Poyga havolasini nusxalash" onClick={() => void copyInvite()}><Icon name="Copy" size={17} /></IconButton></Tooltip></InputAdornment> } }} />
        {!room.run_id ? <Button variant="contained" disabled={busy || room.players.length >= 8} onClick={() => void action("join")}>Poygaga qo‘shilish<Icon name="ArrowRight" size={17} /></Button> : room.owner_id === user?.id ? <Button variant="contained" disabled={busy || room.players.length < 2} onClick={() => void action("start")}>Start berish<Icon name="Flag" size={17} /></Button> : <span className="race-waiting-owner"><Icon name="Clock3" size={16} />Xona egasi start berishini kuting</span>}
      </div>
      <p className="race-lobby-note">{room.players.length < 2 ? "Boshlash uchun yana bir ishtirokchini taklif qiling." : "3 daqiqa · bir xil masalalar · har to‘g‘ri yechimga bir ochko"}</p>
    </Paper> : room.run_id ? <TrainingSession key={room.run_id} id={room.run_id} embedded onRestart={() => navigate("/puzzles/race")}
      standings={(run) => <RaceTrack players={room.players} ownId={user?.id} run={run} finished={room.finished} />} /> : <Paper className="race-spectator panel">
      <h2>{room.finished ? "Poyga yakunlandi" : "Poyga davom etmoqda"}</h2><RaceTrack players={room.players} finished={room.finished} /><Button onClick={() => navigate("/puzzles/race")}>Yangi poyga<Icon name="ArrowRight" size={17} /></Button>
    </Paper>}
  </>;
}
