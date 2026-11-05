import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import {
  Accordion, AccordionDetails, AccordionSummary, Button, FormControlLabel, Paper,
  Switch, TextField,
} from "@mui/material";
import { Icon } from "../../shared/Icon";
import { uzbekDate } from "../../shared/date";
import { ErrorMessage, PageIntro } from "../../shared/ui";
import { searchText } from "../../shared/text";
import { useResource } from "../../shared/useResource";
import { WorldTournamentsSkeleton } from "./ArchiveSkeletons";

const statuses = [
  ["ongoing", "Davom etayotgan turnirlar"],
  ["upcoming", "Bo‘lajak turnirlar"],
  ["finished", "Tugagan turnirlar"],
] as const;
type Status = typeof statuses[number][0];
const disciplines: Record<string, string> = {
  standard: "Klassik", rapid: "Rapid", blitz: "Blits", mixed: "Aralash",
};
const FINISHED_PAGE_SIZE = 6;

interface Standing {
  name: string;
  player_slug?: string;
  federation: string;
  rank: number | null;
  score: number | string | null;
  played?: number;
  award?: string;
  category?: string;
  source_url?: string;
}

interface WorldEvent {
  id: string;
  title: string;
  group?: string;
  status: Status;
  source: "lichess" | "calendar" | "archive";
  start_date: string;
  end_date: string;
  kind: string;
  location: string;
  summary?: string;
  participants?: string;
  uzbek_participants?: string[];
  host_uzbekistan?: boolean;
  tier?: number;
  featured?: boolean;
  format?: string;
  time_control?: string;
  archive_slug?: string;
  standings_checked_at?: string;
  website?: string;
  standings_url?: string;
  source_url: string;
  results: Standing[];
}

function dateRange(start: string, end: string) {
  if (start === end) return uzbekDate(start);
  return `${uzbekDate(start, start.slice(0, 4) !== end.slice(0, 4))} – ${uzbekDate(end)}`;
}

function resultScore(score: Standing["score"]) {
  if (typeof score === "number") return `${score.toLocaleString("uz-UZ")} ochko`;
  return score || "";
}

function uzbekHighlight(event: WorldEvent) {
  const player = event.results.find((row) => row.federation === "UZB");
  if (player) {
    return [player.name, player.rank ? `${player.rank}-o‘rin` : "", resultScore(player.score)].filter(Boolean).join(" · ");
  }
  return event.uzbek_participants?.join(", ") || "";
}

function isFeatured(event: WorldEvent, hasUzbekPlayers: boolean) {
  if (event.source !== "lichess" || event.featured || event.host_uzbekistan) return true;
  const tier = event.tier ?? 0;
  const fideChampionship = /^FIDE World .*Championship/i.test(event.group || event.title);
  return tier >= 5 || (tier >= 4 && (hasUzbekPlayers || fideChampionship));
}

function EventDetails({ event }: { event: WorldEvent }) {
  return (
    <section className="world-event-detail" aria-label={event.title}>
      {event.group && <h3>{event.title}</h3>}
      {event.summary && <p>{event.summary}</p>}
      {(event.format || event.time_control) && <p>{[event.format, event.time_control].filter(Boolean).join(" · ")}</p>}
      {event.participants && <p><b>Ishtirokchilar</b> · {event.participants}</p>}
      {event.results.length > 0 && (
        <>
          <h4>{event.source === "archive" ? "O‘zbekiston natijalari" : "Translyatsiya jadvali · Top 3 va O‘zbekiston"}</h4>
          <ul className="world-standings">
            {event.results.map((row, index) => (
              <li key={`${row.name}-${index}`} data-uzbek={row.federation === "UZB"}>
                <span className="world-rank">{row.rank ?? "—"}</span>
                <span>
                  {row.player_slug ? <Link to={`/uzbekistan/players/${row.player_slug}`}>{row.name}</Link> : row.name}
                  {row.category && <small>{row.category}</small>}
                </span>
                <span className="world-score">
                  {resultScore(row.score) || row.award}
                  {row.played !== undefined && row.played !== null && <small>{row.played} partiya</small>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="world-event-links">
        {event.archive_slug && <Button component={Link} to={`/uzbekistan/events/${event.archive_slug}`}>Arxivdagi natijalar <Icon name="ArrowUpRight" size={14} /></Button>}
        <Button component="a" href={event.source_url} target="_blank" rel="noreferrer">
          {event.source === "lichess" ? "Lichess translyatsiyasi" : "Manba"} <Icon name="ArrowUpRight" size={14} />
        </Button>
        {event.standings_url && <Button component="a" href={event.standings_url} target="_blank" rel="noreferrer">Rasmiy jadval <Icon name="ArrowUpRight" size={14} /></Button>}
        {event.website && <Button component="a" href={event.website} target="_blank" rel="noreferrer">Turnir sayti <Icon name="ArrowUpRight" size={14} /></Button>}
      </div>
      {event.standings_checked_at && <small className="world-checked">Jadval olingan kun · {uzbekDate(event.standings_checked_at)}</small>}
    </section>
  );
}

function CalendarRow({ group }: { group: WorldEvent[] }) {
  const first = group[0];
  const start = group.map((event) => event.start_date).sort()[0];
  const end = group.map((event) => event.end_date).sort().at(-1)!;
  const highlight = group.map(uzbekHighlight).find(Boolean);
  const kind = group.every((event) => event.kind === first.kind)
    ? disciplines[first.kind] || first.kind
    : "Aralash";
  const meta = [first.location, kind, group.length > 1 ? `${group.length} yo‘nalish` : ""].filter(Boolean);
  return (
    <Accordion disableGutters elevation={0} className="world-calendar-row">
      <AccordionSummary
        id={`event-${first.id}`}
        aria-controls={`event-${first.id}-details`}
        expandIcon={<Icon name="ChevronDown" size={18} />}
      >
        <span className="world-event-date"><Icon name="CalendarDays" size={17} />{dateRange(start, end)}</span>
        <span className="world-event-name">
          <strong>{first.group || first.title}</strong>
          <small>{meta.join(" · ")}</small>
        </span>
        {highlight && <span className="world-event-highlight"><Icon name="Flag" size={15} />{highlight}</span>}
      </AccordionSummary>
      <AccordionDetails>{group.map((event) => <EventDetails key={event.id} event={event} />)}</AccordionDetails>
    </Accordion>
  );
}

export default function WorldTournamentsPage() {
  const { data, error, loading, reload } = useResource<{ checked_at: string | null; events: WorldEvent[] }>("/world-tournaments/");
  const [params, setParams] = useSearchParams();
  const previousTab = statuses.find(([value]) => value === params.get("status"))?.[0];
  const uzbekOnly = params.get("uzbek") === "1";
  const query = params.get("q") || "";
  const [finishedLimit, setFinishedLimit] = useState(FINISHED_PAGE_SIZE);
  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setFinishedLimit(FINISHED_PAGE_SIZE);
    setParams(next, { replace: key === "q" });
  };
  const normalized = searchText(query);
  const events = (data?.events ?? []).filter((event) => {
    const hasUzbekPlayers = !!event.uzbek_participants?.length || event.results.some((row) => row.federation === "UZB");
    if (!isFeatured(event, hasUzbekPlayers)) return false;
    if (uzbekOnly && !event.host_uzbekistan && !hasUzbekPlayers) return false;
    const searchable = [event.title, event.group, event.location, event.participants, uzbekHighlight(event), ...event.results.map((row) => row.name)];
    return searchText(searchable.join(" ")).includes(normalized);
  });

  if (previousTab) {
    const next = new URLSearchParams(params);
    next.delete("status");
    return <Navigate to={{ pathname: "/tournaments", search: next.toString(), hash: `#tournaments-${previousTab}` }} replace />;
  }

  return (
    <>
      <PageIntro
        eyebrow="SHAXMAT OLAMI"
        title="Jahon shaxmat turnirlari"
        description="Yirik xalqaro musobaqalar, O‘zbekistondagi turnirlar va shaxmatchilarimizning natijalari."
      />
      {loading ? <WorldTournamentsSkeleton /> : error ? <ErrorMessage message={error} onRetry={reload} /> : (
        <div className="world-calendar-sections">
          <div className="world-calendar-tools">
            <TextField
              size="small"
              type="search"
              placeholder="Turnir yoki shaxmatchi"
              value={query}
              onChange={(event) => updateFilter("q", event.target.value)}
              slotProps={{ htmlInput: { "aria-label": "Turnir yoki shaxmatchi qidirish" } }}
            />
            <FormControlLabel
              label="O‘zbekistonga oid"
              control={<Switch size="small" checked={uzbekOnly} onChange={(_, value) => updateFilter("uzbek", value ? "1" : "")} />}
            />
          </div>
          {statuses.map(([status, label]) => {
            const filtered = events.filter((event) => event.status === status).sort((a, b) =>
              status === "finished" ? b.end_date.localeCompare(a.end_date) : a.start_date.localeCompare(b.start_date),
            );
            const groups = new Map<string, WorldEvent[]>();
            for (const event of filtered) {
              const key = event.group ? `${event.group}-${event.start_date.slice(0, 4)}` : event.id;
              const group = groups.get(key);
              if (group) group.push(event);
              else groups.set(key, [event]);
            }
            const limit = status === "finished" ? finishedLimit : groups.size;
            return (
              <section key={status} id={`tournaments-${status}`} aria-labelledby={`tournaments-${status}-title`}>
                <div className="world-calendar-section-heading">
                  <h2 id={`tournaments-${status}-title`}>{label}</h2>
                  <span>{groups.size} ta</span>
                </div>
                <Paper className="world-calendar">
                  {groups.size === 0 && <p className="world-calendar-empty">Bu bo‘limda mos turnir yo‘q.</p>}
                  {[...groups.entries()].slice(0, limit).map(([key, group]) => (
                    <CalendarRow key={key} group={group} />
                  ))}
                  {groups.size > limit && (
                    <div className="world-calendar-more">
                      <Button size="small" onClick={() => setFinishedLimit((value) => value + FINISHED_PAGE_SIZE)}>
                        Yana tugagan turnirlarni ko‘rish
                      </Button>
                    </div>
                  )}
                </Paper>
              </section>
            );
          })}
          {data?.checked_at && <p className="world-checked">Broadcast yangilangan kun · {uzbekDate(data.checked_at)}</p>}
        </div>
      )}
    </>
  );
}
