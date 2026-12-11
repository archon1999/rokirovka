import { useState } from "react";
import { Link, Navigate } from "react-router";
import {
  Accordion, AccordionDetails, AccordionSummary, Button, FormControlLabel,
  IconButton, InputAdornment, Paper, Switch, TextField, Tooltip,
} from "@mui/material";
import { Icon } from "../../shared/Icon";
import { uzbekDate } from "../../shared/date";
import { ErrorMessage, PageIntro } from "../../shared/ui";
import { searchText } from "../../shared/text";
import { useQueuedSearchParams } from "../../shared/useQueuedSearchParams";
import { useResource } from "../../shared/useResource";
import { WorldTournamentsSkeleton } from "./ArchiveSkeletons";

const statuses = [
  ["ongoing", "Davom etmoqda"],
  ["upcoming", "Bo‘lajak"],
  ["finished", "Yakunlangan"],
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
  broadcasts?: { title: string; url: string }[];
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
    const placing = player.award || (player.rank ? `${player.rank}-o‘rin` : "");
    return [player.name, placing, resultScore(player.score)].filter(Boolean).join(" · ");
  }
  return event.uzbek_participants?.join(", ") || "";
}

function isFeatured(event: WorldEvent, hasUzbekPlayers: boolean) {
  if (event.source !== "lichess" || event.featured || event.host_uzbekistan) return true;
  const tier = event.tier ?? 0;
  const fideChampionship = /^FIDE World .*Championship/i.test(event.group || event.title);
  return tier >= 5 || (tier >= 4 && (hasUzbekPlayers || fideChampionship));
}

function EventDetails({ event, showTitle }: { event: WorldEvent; showTitle: boolean }) {
  const direction = event.group && event.title.startsWith(event.group)
    ? event.title.slice(event.group.length).replace(/^[\s|·:–—-]+/, "") || event.title
    : event.title;
  const links = [
    ...(event.source === "lichess" ? [{ label: "Partiyalar", href: event.source_url }] : []),
    ...(event.broadcasts ?? []).map((broadcast) => ({
      label: event.broadcasts?.length === 1
        ? "Partiyalar"
        : broadcast.title.split(/\s+\|\s+/).at(-1) || broadcast.title,
      href: broadcast.url,
    })),
    ...(event.archive_slug ? [{ label: "Natijalar arxivi", href: `/uzbekistan/events/${event.archive_slug}`, internal: true }] : []),
    ...(event.standings_url ? [{ label: "To‘liq jadval", href: event.standings_url }] : []),
    ...(event.website ? [{ label: "Turnir sayti", href: event.website }] : []),
    ...(event.source !== "lichess" ? [{ label: "Manba", href: event.source_url }] : []),
  ];
  const seen = new Set<string>();
  const uniqueLinks = links.filter(({ href }) => {
    const key = href.replace(/\/$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return (
    <section className="world-event-detail" aria-label={event.title}>
      {showTitle && <h3>{direction}</h3>}
      {event.summary && <p>{event.summary}</p>}
      {(event.format || event.time_control) && <p className="world-event-format">{[event.format, event.time_control].filter(Boolean).join(" · ")}</p>}
      {event.participants && <p className="world-event-participants">{event.participants}</p>}
      {event.results.length > 0 && (
        <>
          <h4>{event.source === "archive" ? "O‘zbekiston natijalari" : "Yetakchilar va O‘zbekiston"}</h4>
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
        {uniqueLinks.map((link) => "internal" in link ? (
          <Button key={link.href} component={Link} to={link.href}>
            {link.label}<Icon name="ArrowUpRight" size={14} />
          </Button>
        ) : (
          <Button key={link.href} component="a" href={link.href} target="_blank" rel="noreferrer">
            {link.label}<Icon name="ArrowUpRight" size={14} />
          </Button>
        ))}
        {event.standings_checked_at && (
          <Tooltip title={`Jadval yangilangan: ${uzbekDate(event.standings_checked_at)}`}>
            <IconButton size="small" aria-label={`Jadval yangilangan: ${uzbekDate(event.standings_checked_at)}`}>
              <Icon name="Info" size={16} />
            </IconButton>
          </Tooltip>
        )}
      </div>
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
      <AccordionDetails>{group.map((event) => <EventDetails key={event.id} event={event} showTitle={group.length > 1} />)}</AccordionDetails>
    </Accordion>
  );
}

export default function WorldTournamentsPage() {
  const { data, error, loading, reload } = useResource<{ checked_at: string | null; events: WorldEvent[] }>("/world-tournaments/");
  const [params, setParams] = useQueuedSearchParams();
  const previousTab = statuses.find(([value]) => value === params.get("status"))?.[0];
  const uzbekOnly = params.get("uzbek") === "1";
  const query = params.get("q") || "";
  const [finishedLimit, setFinishedLimit] = useState(FINISHED_PAGE_SIZE);
  const updateFilter = (key: string, value: string) => {
    setFinishedLimit(FINISHED_PAGE_SIZE);
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: key === "q" });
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
        title="Turnirlar"
        description=""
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
              slotProps={{
                htmlInput: { "aria-label": "Turnir yoki shaxmatchi qidirish" },
                input: { startAdornment: <InputAdornment position="start"><Icon name="Search" size={18} /></InputAdornment> },
              }}
            />
            <FormControlLabel
              label="O‘zbekistonga oid"
              control={<Switch size="small" checked={uzbekOnly} onChange={(_, value) => updateFilter("uzbek", value ? "1" : "")} />}
            />
          </div>
          {statuses.map(([status, label]) => {
            const filtered = events.filter((event) => event.status === status).sort((a, b) =>
              status === "finished"
                ? b.end_date.localeCompare(a.end_date) || Number(!!b.featured) - Number(!!a.featured)
                : a.start_date.localeCompare(b.start_date),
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
                </div>
                <Paper className="world-calendar">
                  {groups.size === 0 && <p className="world-calendar-empty">{query || uzbekOnly ? "Mos turnir topilmadi." : "Turnir yo‘q."}</p>}
                  {[...groups.entries()].slice(0, limit).map(([key, group]) => (
                    <CalendarRow key={key} group={group} />
                  ))}
                  {groups.size > limit && (
                    <div className="world-calendar-more">
                      <Button size="small" onClick={() => setFinishedLimit((value) => value + FINISHED_PAGE_SIZE)}>
                        Yana ko‘rsatish
                      </Button>
                    </div>
                  )}
                </Paper>
              </section>
            );
          })}
          {data?.checked_at && <p className="world-checked">Yangilangan: {uzbekDate(data.checked_at)}</p>}
        </div>
      )}
    </>
  );
}
