import { pageIntros } from "../../shared/pageIntros";
import { SkText } from "../../shared/LoadingSkeleton";
import {
  PlayerCardsSkeleton,
  SeasonsSkeleton,
  MasterRowsSkeleton,
} from "./ArchiveSkeletons";
import { Link, useSearchParams } from "react-router";
import { Button, MenuItem, TextField, Paper, ButtonBase } from "@mui/material";
import { SearchField } from "../../shared/SearchField";
import { searchText } from "../../shared/text";
import { ChessTitle } from "../../shared/ChessTitle";
import { useResource } from "../../shared/useResource";
import {
  PageIntro,
  ErrorMessage,
  SectionTitle,
  Pill,
  Empty,
} from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import type { Archive, MasterGame, Player } from "./types";
import { PlayerPhoto } from "./PlayerPhoto";
import { gameYear, masterGameLink } from "./master-games";
import { filterCompetitionSeasons } from "./competitions";
import {
  disciplines,
  ratingNumber,
  ratingPeriod,
  sortPlayers,
  validDiscipline,
} from "./ratings";

const months = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];
export function dateLabel(value: string) {
  const date = new Date(value + "T12:00:00Z");
  return `${date.getUTCDate()}-${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
export function PlayerCard({ player }: { player: Player }) {
  return (
    <Paper
      component={Link}
      to={`/uzbekistan/players/${player.slug}`}
      className="player-entry"
    >
      <PlayerPhoto name={player.name} photo={player.details?.photo} />
      <div className="player-entry-info">
        <span>
          <ChessTitle code={player.title} /> · {player.born}
        </span>
        <h3>{player.name}</h3>
        <div className="player-card-ratings">
          {disciplines.map((d) => (
            <div key={d.key}>
              <small>{d.title}</small>
              <strong>{ratingNumber(player.rating?.[d.key])}</strong>
            </div>
          ))}
        </div>
      </div>
      <Icon name="ArrowUpRight" size={16} />
    </Paper>
  );
}
export function MasterGameRow({ game }: { game: MasterGame }) {
  return (
    <Link className="master-game-row" to={masterGameLink(game)}>
      <span className="master-game-piece">♔</span>
      <div>
        {game.details?.title && (
          <span className="master-row-title">{game.details.title}</span>
        )}
        <strong>
          {game.white} — {game.black}
        </strong>
        <small>
          {game.event_title} ·{" "}
          {game.date ? dateLabel(game.date) : gameYear(game)}
        </small>
      </div>
      <Pill>{game.result}</Pill>
      <Icon name="Play" size={17} />
    </Link>
  );
}

export default function UzbekistanPage() {
  const { data, loading, error, reload } = useResource<Archive>("/uzbekistan/");
  const [params, setParams] = useSearchParams();
  const requested = params.get("season") || "all";
  const year = data?.seasons.some((season) => season.slug === requested)
    ? requested
    : "all";
  const query = params.get("q") || "";
  const eventQuery = params.get("eventq") || "";
  const eventKinds = [
    ...new Set(
      data?.seasons.flatMap((season) =>
        season.events.map((event) => event.kind),
      ),
    ),
  ];
  const requestedKind = params.get("kind") || "all";
  const eventKind = eventKinds.includes(requestedKind) ? requestedKind : "all";
  const seasons = filterCompetitionSeasons(data?.seasons || [], {
    year,
    kind: eventKind,
    query: eventQuery,
  });
  const eventCount = seasons.reduce(
    (total, season) => total + season.events.length,
    0,
  );
  const resultCount = seasons.reduce(
    (total, season) =>
      total +
      season.events.reduce((sum, event) => sum + event.results.length, 0),
    0,
  );
  const discipline = validDiscipline(params.get("discipline"));
  const sort = params.get("sort") === "name" ? "name" : "rating";
  const players =
    data &&
    sortPlayers(
      data.players.filter((player) =>
        searchText(
          `${player.name} ${player.details?.official_name || ""} ${player.fide_id}`,
        ).includes(searchText(query)),
      ),
      discipline,
      sort,
    );
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { preventScrollReset: true });
  };
  const period = data?.players
    .flatMap((player) => (player.rating ? [player.rating.period] : []))
    .sort()
    .at(-1);
  const setYear = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("season");
    else next.set("season", value);
    setParams(next, { preventScrollReset: true });
  };
  return (
    <>
      <PageIntro
        eyebrow="O‘ZBEKISTON"
        {...pageIntros["/uzbekistan"]}
        action={
          <Button
            component={Link}
            to="/ratings?federation=UZB"
            variant="outlined"
          >
            <Icon name="BarChart3" size={17} /> Jahon reytingi
          </Button>
        }
      />
      <nav className="archive-section-nav" aria-label="O‘zbekiston bo‘limlari">
        <a href="#players">
          Shaxmatchilar <span>{data?.players.length || "—"}</span>
        </a>
        <a href="#seasons">
          Mavsumlar <span>{data?.seasons.length || "—"}</span>
        </a>
        <a href="#master-games">Partiyalar</a>
        {loading ? (
          <small>
            <SkText width={160} />
          </small>
        ) : (
          period && <small>FIDE · {ratingPeriod(period)}</small>
        )}
      </nav>
      <ErrorMessage message={error} onRetry={reload} />

      <div className="archive-players-heading" id="players">
        <SectionTitle title="Shaxmatchilar" />
        <SearchField
          label="Shaxmatchini topish"
          value={query}
          onChange={(value) => {
            const next = new URLSearchParams(params);
            if (value) next.set("q", value);
            else next.delete("q");
            setParams(next, { replace: true });
          }}
        />
      </div>
      <div className="archive-player-toolbar">
        <div
          className="segmented-control"
          aria-label="Shaxmatchilarni reyting bo‘yicha saralash"
        >
          {disciplines.map((d) => (
            <ButtonBase
              type="button"
              key={d.key}
              aria-pressed={discipline === d.key}
              onClick={() => setFilter("discipline", d.key)}
            >
              {d.title}
            </ButtonBase>
          ))}
        </div>
        <TextField
          select
          label="Tartib"
          size="small"
          value={sort}
          onChange={(e) => setFilter("sort", e.target.value)}
        >
          <MenuItem value="rating">Reyting bo‘yicha</MenuItem>
          <MenuItem value="name">Ism bo‘yicha</MenuItem>
        </TextField>
        <span role="status">
          {players?.length ?? 0} profil · tanlangan ro‘yxat
        </span>
      </div>
      {loading ? (
        <PlayerCardsSkeleton />
      ) : (
        <div className="players-grid">
          {players?.map((player) => (
            <PlayerCard key={player.slug} player={player} />
          ))}
        </div>
      )}
      {players?.length === 0 && (
        <Empty
          title="Shaxmatchi topilmadi"
          text="Ism yoki familiyaning bir qismini yozib ko‘ring."
          onAction={() => {
            const next = new URLSearchParams(params);
            next.delete("q");
            setParams(next);
          }}
          action="Qidiruvni tozalash"
        />
      )}
      <section className="home-section" id="seasons">
        <div className="archive-season-heading">
          <SectionTitle title="Mavsumlar va natijalar" />
          {data && (
            <span role="status" aria-live="polite">
              {eventCount} musobaqa · {resultCount} natija
            </span>
          )}
        </div>
        <div className="archive-event-toolbar">
          <SearchField
            label="Turnir yoki shaxmatchini topish"
            value={eventQuery}
            onChange={(value) => {
              const next = new URLSearchParams(params);
              if (value) next.set("eventq", value);
              else next.delete("eventq");
              setParams(next, { replace: true, preventScrollReset: true });
            }}
          />
          <TextField
            select
            label="Musobaqa turi"
            size="small"
            value={eventKind}
            onChange={(event) => setFilter("kind", event.target.value)}
          >
            <MenuItem value="all">Barcha musobaqalar</MenuItem>
            {eventKinds.map((kind) => (
              <MenuItem key={kind} value={kind}>
                {kind}
              </MenuItem>
            ))}
          </TextField>
        </div>
        <div className="filter-row">
          <Button
            variant={year === "all" ? "contained" : "text"}
            aria-pressed={year === "all"}
            onClick={() => setYear("all")}
          >
            Barcha yillar
          </Button>
          {data?.seasons.map((s) => (
            <Button
              variant={year === s.slug ? "contained" : "text"}
              aria-pressed={year === s.slug}
              key={s.slug}
              onClick={() => setYear(s.slug)}
            >
              {s.year}
            </Button>
          ))}
        </div>
        {loading && <SeasonsSkeleton />}
        {seasons.map((season) => (
          <div className="archive-season" key={season.slug}>
            <div className="season-year">
              <strong>{season.year}</strong>
              <span>MAVSUMI</span>
            </div>
            <div className="event-list">
              {season.events.map((event) => (
                <Paper
                  component={Link}
                  className="event-card"
                  to={`/uzbekistan/events/${event.slug}`}
                  key={event.slug}
                >
                  <div className="event-date">
                    <strong>
                      {months[
                        new Date(event.start_date + "T12:00:00Z").getUTCMonth()
                      ].slice(0, 3)}
                    </strong>
                    <span>
                      {event.start_date.slice(5, 7) ===
                      event.end_date.slice(5, 7)
                        ? event.start_date.slice(8) +
                          " — " +
                          event.end_date.slice(8)
                        : event.start_date.slice(8) +
                          " " +
                          months[
                            Number(event.start_date.slice(5, 7)) - 1
                          ].slice(0, 3) +
                          " — " +
                          event.end_date.slice(8) +
                          " " +
                          months[Number(event.end_date.slice(5, 7)) - 1].slice(
                            0,
                            3,
                          )}
                    </span>
                  </div>
                  <div className="event-copy">
                    <div>
                      <Pill>{event.kind}</Pill>
                    </div>
                    <h3>{event.title}</h3>
                    <p>{event.summary}</p>
                    <span className="event-location">
                      <Icon name="Flag" size={13} />
                      {event.location}
                    </span>
                  </div>
                  <Icon name="ArrowUpRight" size={19} />
                </Paper>
              ))}
            </div>
          </div>
        ))}
        {data && eventCount === 0 && (
          <Empty
            title="Musobaqa topilmadi"
            text="Boshqa yil yoki musobaqa turini tanlang, yoxud qidiruvni tozalang."
            action="Barcha musobaqalar"
            onAction={() => {
              const next = new URLSearchParams(params);
              for (const key of ["season", "kind", "eventq"]) next.delete(key);
              setParams(next, { preventScrollReset: true });
            }}
          />
        )}
      </section>
      {(loading || (data?.games.length || 0) > 0) && (
        <section className="home-section" id="master-games">
          <SectionTitle
            title="Partiyalarni qayta ko‘ring"
            to="/master-games?collection=uzbek"
            label={`Barcha ${data?.game_count || ""} partiya`}
          />
          {loading ? (
            <MasterRowsSkeleton />
          ) : (
            <Paper component="div" className="panel">
              {data?.games.map((game) => (
                <MasterGameRow key={game.slug} game={game} />
              ))}
            </Paper>
          )}
        </section>
      )}
      <div className="info-callout">
        <Icon name="Shield" />
        <p>
          Oylik reytinglar FIDE profillaridan olingan. Portret muallifi va
          manbasi shaxmatchi sahifasida berilgan. Har bir musobaqa natijasining
          manbasi turnir sahifasida ko‘rsatilgan.
        </p>
        <a
          href="https://ratings.fide.com/download_lists.phtml"
          target="_blank"
          rel="noreferrer"
        >
          FIDE ro‘yxatlari
          <Icon name="ExternalLink" size={14} />
        </a>
      </div>
    </>
  );
}
