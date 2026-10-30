import { ReviewSkeleton } from "./PlaySkeletons";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, ButtonBase, Paper } from "@mui/material";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { api, post } from "../../shared/api";
import Board from "../../shared/Board";
import { PageIntro, ErrorMessage } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { useResource } from "../../shared/useResource";
import { usePageTitle } from "../../shared/usePageTitle";
import type { StudySession } from "../studies/types";
import type { Game } from "./types";

interface Review {
  ready: boolean;
  analysed?: number;
  total?: number;
  items?: {
    ply: number;
    fen: string;
    played: string;
    solution_san: string;
    loss: number;
    best_mate: number | null;
    played_mate: number | null;
    explanation: string;
  }[];
}

export default function GameReviewPage() {
  const { id } = useParams();
  const { user, loading: sessionLoading } = useSession();
  const navigate = useNavigate();
  const source = useResource<Game>(user ? `/games/${id}/` : null);
  const initial = useResource<Review>(user ? `/games/${id}/review/` : null);
  const [updated, setUpdated] = useState<{ id: string; data: Review } | null>(
    null,
  );
  const review = updated && updated.id === id ? updated.data : initial.data;
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  usePageTitle("Partiyamdagi muhim vaziyatlar");
  const analyze = async () => {
    if (busy) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const data = await api<Review>(`/games/${id}/review/`, {
        method: "POST",
        body: "{}",
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setUpdated({ id: id!, data });
        setIndex(0);
      }
    } catch (e) {
      if (!controller.signal.aborted) notify((e as Error).message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  const practice = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const session = await post<StudySession>(`/games/${id}/review/practice/`);
      navigate(`/studies/game-review?run=${session.id}`);
    } catch (e) {
      notify((e as Error).message);
      setBusy(false);
    }
  };
  if (sessionLoading || (user && (initial.loading || source.loading)))
    return <ReviewSkeleton />;
  if (!user)
    return (
      <>
        <PageIntro
          eyebrow="PARTIYA TAHLILI"
          title="Partiyamdagi muhim vaziyatlar"
          description="Bu sahifada o‘zingiz o‘ynagan yakunlangan partiya tahlil qilinadi."
        />
        <Button
          component={Link}
          to={`/login?next=${encodeURIComponent(`/review/${id}`)}`}
          variant="contained"
        >
          Akkauntga kirish
        </Button>
      </>
    );
  const point = review?.items?.[index];
  return (
    <>
      <Link to={`/play/${id}`} className="back-link">
        <Icon name="ChevronLeft" size={16} /> Partiyaga qaytish
      </Link>
      <PageIntro
        eyebrow="PARTIYA TAHLILI"
        title="Partiyamdagi muhim vaziyatlar"
        description={
          source.data
            ? `${source.data.white.name} — ${source.data.black.name}`
            : "Partiyangizdagi qarorlarni qayta ko‘rib chiqing."
        }
        action={
          <Button component={Link} to={`/analysis?game=${id}`}>
            To‘liq tahlil doskasi
            <Icon name="ArrowUpRight" size={16} />
          </Button>
        }
      />
      <ErrorMessage
        message={initial.error || source.error}
        onRetry={
          initial.error
            ? initial.reload
            : source.error
              ? source.reload
              : undefined
        }
      />
      {!review?.ready && !initial.error && (
        <Paper component="section" className="review-start">
          <Icon name="Focus" size={30} />
          <h2>Eng muhim qarorlarni tekshiring</h2>
          <p>
            Stockfish siz o‘ynagan yurishlarni tekshiradi va qayta mashq qilish
            uchun uchtagacha vaziyat tanlaydi.
          </p>
          <p className="muted">
            Qisqa tahlil bir necha soniya davom etishi mumkin.
          </p>
          <Button variant="contained" disabled={busy} onClick={analyze}>
            {busy ? "Partiya tekshirilmoqda…" : "Partiyani tekshirish"}
            <Icon name="ArrowRight" size={17} />
          </Button>
        </Paper>
      )}
      {review?.ready && (
        <>
          <div className="review-caption">
            Stockfish · {review.analysed} / {review.total} qaror tekshirildi
            {review.analysed !== review.total &&
              " · uzun partiyadan tanlangan vaziyatlar"}
          </div>
          {point ? (
            <div className="focus-layout review-layout">
              <div>
                <Board
                  fen={point.fen}
                  disabled
                  orientation={
                    point.fen.split(" ")[1] === "b" ? "black" : "white"
                  }
                  label="Partiyadagi muhim vaziyat"
                />
              </div>
              <Paper component="aside" className="focus-panel review-detail">
                <div
                  className="segmented-control"
                  aria-label="Tahlil vaziyatlari"
                >
                  {review.items?.map((_, i) => (
                    <ButtonBase
                      key={i}
                      aria-pressed={index === i}
                      onClick={() => setIndex(i)}
                    >
                      {i + 1}-vaziyat
                    </ButtonBase>
                  ))}
                </div>
                <h2>
                  {Math.floor(point.ply / 2) + 1}-yurish: {point.played}
                </h2>
                <p>{point.explanation}</p>
                <small className="muted">
                  {point.played_mate != null && point.played_mate < 0
                    ? "Bu yurishdan keyin raqibda majburiy mot bor."
                    : point.best_mate != null && point.best_mate > 0
                      ? "Majburiy mot imkoniyati boy berilgan."
                      : `Qisqa hisobdagi baho farqi: taxminan ${point.loss.toFixed(1)} piyoda.`}
                </small>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={practice}
                  disabled={busy}
                >
                  Vaziyatlarni mustaqil yechish
                  <Icon name="Target" size={17} />
                </Button>
                <Button
                  component={Link}
                  to={`/analysis?game=${id}&ply=${point.ply}`}
                >
                  Partiyada ko‘rish
                  <Icon name="ArrowUpRight" size={16} />
                </Button>
              </Paper>
            </div>
          ) : (
            <Paper component="section" className="review-start">
              <Icon name="CheckCircle2" size={32} />
              <h2>Qisqa tahlilda katta xato topilmadi</h2>
              <p>
                Yurishlarni to‘liq tahlil doskasida ko‘rib, rejalaringizni
                solishtirishingiz mumkin.
              </p>
              <Button
                component={Link}
                to={`/analysis?game=${id}`}
                variant="contained"
              >
                Tahlil doskasini ochish
              </Button>
            </Paper>
          )}
        </>
      )}
    </>
  );
}
