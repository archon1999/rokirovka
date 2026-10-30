import { RaceLobbySkeleton } from "../play/PlaySkeletons";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button, Paper } from "@mui/material";
import { useSession } from "../../app/Session";
import { PageIntro, ErrorMessage, Pill } from "../../shared/ui";
import { useToast } from "../../app/providers/Toast";
import { Icon } from "../../shared/Icon";
import { FocusHeader } from "../../shared/FocusHeader";
import { api, post } from "../../shared/api";
import { TrainingSession } from "./TrainingSession";
import { usePageTitle } from "../../shared/usePageTitle";

interface Room {
  id: string;
  owner_id: number;
  starts_at: string | null;
  expires_at: string | null;
  server_now: string;
  finished: boolean;
  run_id: string | null;
  players: { id: number; name: string; score: number; mistakes: number }[];
}
export default function RacePage() {
  usePageTitle("Masalalar poygasi");
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, ensureUser } = useSession();
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  useEffect(() => {
    if (!id) {
      setRoom(null);
      return;
    }
    let mounted = true;
    const load = () =>
      api<Room>(`/races/${id}/`)
        .then((r) => {
          if (mounted) {
            setRoom(r);
            setError("");
            if (r.finished) clearInterval(timer);
          }
        })
        .catch((e) => {
          if (mounted) setError(e.message);
        });
    load();
    const timer = window.setInterval(load, 1800);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [id]);
  const action = async (kind: "create" | "join" | "start") => {
    setBusy(true);
    setError("");
    try {
      await ensureUser();
      const r = await post<Room>(
        kind === "create"
          ? "/races/"
          : `/races/${id}/${kind === "start" ? "start/" : ""}`,
      );
      setRoom(r);
      if (kind === "create") navigate(`/puzzles/race/${r.id}`);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {id ? (
        <FocusHeader
          title="Masalalar poygasi"
          backTo="/puzzles/race"
          backLabel="Poyga sahifasi"
        >
          {room && <Pill>{room.players.length} kishi</Pill>}
        </FocusHeader>
      ) : (
        <PageIntro
          eyebrow="DO‘STLAR BILAN"
          title="Masalalar poygasi"
          description="2–8 kishi, bir xil vaziyatlar, uch daqiqa. Do‘stlaringiz bilan birga boshlang."
        />
      )}
      <ErrorMessage message={error} />
      {!id ? (
        <Paper component="div" className="race-create panel">
          <span className="race-create-icon">
            <Icon name="Users" size={26} />
          </span>
          <div>
            <h2>Yangi poyga xonasi</h2>
            <p>
              Xona yarating va havolani do‘stlaringizga ulashing. Kamida ikki
              kishi yig‘ilgach, poygani boshlaysiz.
            </p>
          </div>
          <Button
            variant="contained"
            size="large"
            onClick={() => action("create")}
            disabled={busy}
          >
            Xona yaratish
            <Icon name="ArrowRight" size={18} />
          </Button>
        </Paper>
      ) : !room ? (
        !error && <RaceLobbySkeleton />
      ) : (
        <>
          {!room.starts_at ? (
            <Paper component="div" className="race-lobby panel">
              <Pill>ISHTIROKCHILAR KUTILMOQDA</Pill>
              <h2>{room.players.length} kishi tayyor.</h2>
              <p>
                Havolani do‘stlaringizga ulashing. Xona egasi poygani hamma
                uchun bir paytda boshlaydi.
              </p>
              <div className="race-scoreboard">
                {room.players.map((p, i) => (
                  <div className={p.id === user?.id ? "own" : ""} key={p.id}>
                    <span>{i + 1}</span>
                    <strong title={p.name}>{p.name}</strong>
                    <b>{p.score}</b>
                  </div>
                ))}
              </div>
              <div className="invite-url">{window.location.href}</div>
              <Button
                variant="outlined"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    notify("Poyga havolasi nusxalandi.", "success");
                  } catch {
                    notify("Havolani manzil satridan nusxalang.", "info");
                  }
                }}
              >
                Havolani nusxalash
                <Icon name="Copy" size={16} />
              </Button>
              {!room.run_id ? (
                <Button
                  variant="contained"
                  onClick={() => action("join")}
                  disabled={busy}
                >
                  Poygaga qo‘shilish
                </Button>
              ) : room.owner_id === user?.id ? (
                <Button
                  variant="contained"
                  onClick={() => action("start")}
                  disabled={busy || room.players.length < 2}
                >
                  Poygani boshlash
                  <Icon name="Zap" size={17} />
                </Button>
              ) : (
                <p className="muted">Xona egasi boshlashini kuting.</p>
              )}
            </Paper>
          ) : room.run_id ? (
            <TrainingSession
              key={room.run_id}
              id={room.run_id}
              embedded
              onRestart={() => navigate("/puzzles/race")}
              standings={
                <div className="focus-standings" aria-label="Poyga jadvali">
                  <span className="focus-note">Poyga jadvali</span>
                  {room.players.map((p, i) => (
                    <div className={p.id === user?.id ? "own" : ""} key={p.id}>
                      <span>{i + 1}</span>
                      <strong title={p.name}>
                        {p.name}
                        {p.id === user?.id ? " · siz" : ""}
                      </strong>
                      <b>{p.score}</b>
                    </div>
                  ))}
                </div>
              }
            />
          ) : (
            <Paper component="div" className="panel">
              <h3>
                {room.finished ? "Poyga yakunlangan." : "Poyga davom etmoqda."}
              </h3>
              <p className="muted">Yangi poyga uchun alohida xona yarating.</p>
              <Button onClick={() => navigate("/puzzles/race")}>
                Yangi poyga
              </Button>
            </Paper>
          )}
        </>
      )}
    </>
  );
}
