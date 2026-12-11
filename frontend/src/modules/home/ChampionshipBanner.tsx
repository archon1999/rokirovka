import { useEffect, useState } from "react";
import { Button } from "@mui/material";
import { Link } from "react-router";
import { Icon } from "../../shared/Icon";
import { uzbekDate } from "../../shared/date";
import { PlayerPhoto } from "../archive/PlayerPhoto";
import type { Archive } from "../archive/types";

const championshipSlug = "world-championship-2026";
export const championshipReplay = "sindarov-gukesh-2026-world-championship-13";
const seenKey = `rokirovka:celebration:${championshipSlug}`;

export function ChampionshipBanner({ archive }: { archive: Archive }) {
  const player = archive.players.find(({ slug }) => slug === "sindarov");
  const event = archive.seasons
    .find(({ year }) => year === 2026)
    ?.events.find(({ slug }) => slug === championshipSlug);
  const score = event?.results.find(
    ({ player_slug, rank }) => player_slug === player?.slug && rank === 1,
  )?.score;
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!score || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem(seenKey)) return;
      sessionStorage.setItem(seenKey, "1");
    } catch {
      // The banner also works when session storage is unavailable.
    }
    setCelebrate(true);
  }, [score]);

  if (!player || !event || !score) return null;

  return (
    <section
      className="championship-banner"
      aria-labelledby="championship-title"
    >
      <div className="championship-banner-copy">
        <p className="championship-banner-date">
          <Icon name="Trophy" size={16} />
          {event.location.split(",")[0]} · {uzbekDate(event.end_date)}
        </p>
        <h2 id="championship-title">
          {player.name}{" "}
          <span className="championship-banner-title">
            <span className="championship-banner-dash" aria-hidden="true">— </span>
            jahon chempioni
          </span>
        </h2>
        <p className="championship-banner-score">
          <strong>{score}</strong>
          <span>Gukesh Dommarajuga qarshi</span>
        </p>
      </div>
      <div className="championship-banner-portrait">
        <PlayerPhoto
          name={player.name}
          photo={player.details.photo}
          sizes="(max-width: 640px) 100px, 148px"
          priority
        />
        {celebrate && (
          <div className="championship-banner-confetti" aria-hidden="true">
            <span /><span /><span /><span /><span />
            <span onAnimationEnd={() => setCelebrate(false)} />
          </div>
        )}
      </div>
      <div className="championship-banner-actions">
        <Button component={Link} to={`/analysis?master=${championshipReplay}`} variant="contained">
          <Icon name="Play" size={16} />
          13-partiyani ko‘rish
        </Button>
        <Button component={Link} to={`/uzbekistan/events/${event.slug}`}>
          Natijalar
          <Icon name="ArrowUpRight" size={15} />
        </Button>
      </div>
    </section>
  );
}
