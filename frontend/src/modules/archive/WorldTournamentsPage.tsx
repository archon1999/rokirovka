import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Accordion, AccordionDetails, AccordionSummary, Button, FormControlLabel, Paper,
  Switch, Tab, Tabs, TextField,
} from "@mui/material";
import { Icon } from "../../shared/Icon";
import { uzbekDate } from "../../shared/date";
import { Empty, ErrorMessage, PageIntro } from "../../shared/ui";
import { useResource } from "../../shared/useResource";
import { WorldTournamentsSkeleton } from "./ArchiveSkeletons";

const statuses = [
  ["ongoing", "Davom etmoqda"],
  ["upcoming", "Bo‘lajak"],
  ["finished", "Tugagan"],
] as const;
type Status = typeof statuses[number][0];
const disciplines: Record<string, string> = {
  standard: "Klassik", rapid: "Rapid", blitz: "Blits", mixed: "Aralash",
};
const PAGE_SIZE = 12;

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

export default function WorldTournamentsPage() {
  const { data, error, loading, reload } = useResource<{ checked_at: string | null; events: WorldEvent[] }>("/world-tournaments/");
  const [params, setParams] = useSearchParams();
  const status = statuses.find(([value]) => value === params.get("status"))?.[0] || "upcoming";
  const [uzbekOnly, setUzbekOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const normalized = query.trim().toLocaleLowerCase();
  const events = (data?.events ?? []).filter((event) => {
    if (uzbekOnly && !event.host_uzbekistan && !uzbekHighlight(event)) return false;
    const searchable = [event.title, event.group, event.location, event.participants, uzbekHighlight(event), ...event.results.map((row) => row.name)];
    return searchable.join(" ").toLocaleLowerCase().includes(normalized);
  });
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
  return (
    <>
      <PageIntro eyebrow="SHAXMAT OLAMI" title="Jahon shaxmat turnirlari" description="Musobaqalar taqvimi, jadvallar va O‘zbekiston shaxmatchilarining natijalari." />
      {loading ? <WorldTournamentsSkeleton /> : error ? <ErrorMessage message={error} onRetry={reload} /> : (
        <Paper className="world-calendar">
          <div className="world-calendar-tools">
            <Tabs value={status} onChange={(_, value: Status) => {
              setParams(value === "upcoming" ? {} : { status: value }, { replace: true });
              setLimit(PAGE_SIZE);
            }} variant="scrollable" scrollButtons="auto" aria-label="Turnir holati">
              {statuses.map(([value, label]) => <Tab key={value} value={value} label={label} />)}
            </Tabs>
            <div className="world-calendar-filters">
              <TextField size="small" placeholder="Turnir yoki shaxmatchi" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} slotProps={{ htmlInput: { "aria-label": "Turnir yoki shaxmatchi qidirish" } }} />
              <FormControlLabel label="O‘zbekistonga oid" control={<Switch size="small" checked={uzbekOnly} onChange={(_, value) => { setUzbekOnly(value); setLimit(PAGE_SIZE); }} />} />
            </div>
          </div>
          {groups.size === 0 ? <Empty title="Turnir topilmadi" text="Boshqa holatni tanlang yoki qidiruvni o‘zgartiring." /> : (
            <div className="world-calendar-list">
              {[...groups.entries()].slice(0, limit).map(([key, group]) => {
                const first = group[0];
                const start = group.map((event) => event.start_date).sort()[0];
                const end = group.map((event) => event.end_date).sort().at(-1)!;
                const highlight = group.map(uzbekHighlight).find(Boolean);
                const kind = group.every((event) => event.kind === first.kind) ? disciplines[first.kind] || first.kind : "Aralash";
                return (
                  <Accordion key={key} disableGutters elevation={0} className="world-calendar-row">
                    <AccordionSummary expandIcon={<Icon name="ChevronDown" size={18} />}>
                      <span className="world-event-date"><Icon name="CalendarDays" size={17} />{dateRange(start, end)}</span>
                      <span className="world-event-name">
                        <strong>{first.group || first.title}</strong>
                        <small>{[first.location, kind, group.length > 1 ? `${group.length} yo‘nalish` : ""].filter(Boolean).join(" · ")}</small>
                      </span>
                      {highlight && <span className="world-event-highlight"><Icon name="Flag" size={15} />{highlight}</span>}
                    </AccordionSummary>
                    <AccordionDetails>{group.map((event) => <EventDetails key={event.id} event={event} />)}</AccordionDetails>
                  </Accordion>
                );
              })}
            </div>
          )}
          <footer className="world-calendar-footer">
            <span>{groups.size} ta turnir{data?.checked_at ? ` · Broadcast yangilangan kun ${uzbekDate(data.checked_at)}` : ""}</span>
            {groups.size > limit && <Button size="small" onClick={() => setLimit((value) => value + PAGE_SIZE)}>Yana ko‘rsatish</Button>}
          </footer>
        </Paper>
      )}
    </>
  );
}
