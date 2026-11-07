import { EventSkeleton } from "./ArchiveSkeletons";
import { useParams, Link } from "react-router";
import {
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  useMediaQuery,
} from "@mui/material";
import { useResource } from "../../shared/useResource";
import { PageIntro, ErrorMessage, Pill, SectionTitle } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { Disclosure } from "../../shared/Disclosure";
import { dateLabel, MasterGameRow } from "./UzbekistanPage";
import type { Event } from "./types";
import { DataTable } from "../../shared/DataTable";
import { usePageTitle } from "../../shared/usePageTitle";

export default function EventPage() {
  const { slug } = useParams();
  const mobile = useMediaQuery("(max-width:600px)");
  const {
    data: event,
    loading,
    error,
    reload,
  } = useResource<Event>(`/uzbekistan/events/${slug}/`);
  usePageTitle(event?.title);
  if (loading) return <EventSkeleton />;
  if (error || !event)
    return (
      <ErrorMessage message={error || "Turnir topilmadi."} onRetry={reload} />
    );
  return (
    <>
      <Link
        to={`/uzbekistan?season=${event.start_date.slice(0, 4)}#seasons`}
        className="back-link"
      >
        <Icon name="ChevronLeft" size={16} />
        Mavsumlar arxivi
      </Link>
      <PageIntro
        eyebrow={event.kind.toUpperCase()}
        title={event.title}
        description={event.summary}
        action={
          <Button
            component="a"
            href={event.source_url}
            target="_blank"
            rel="noreferrer"
            variant="outlined"
          >
            Natijalar manbasi
            <Icon name="ExternalLink" size={16} />
          </Button>
        }
      />
      <div className="event-facts">
        <span>
          <Icon name="Flag" />
          {event.location}
        </span>
        <span>
          <Icon name="Clock3" />
          {dateLabel(event.start_date)} — {dateLabel(event.end_date)}
        </span>
        <span>
          <Icon name="CheckCircle2" />
          Tekshirilgan: {dateLabel(event.checked_on)}
        </span>
      </div>
      <SectionTitle title="O‘zbekiston natijalari" />
      {mobile ? (
        <>
          <Paper
            component="ol"
            className="event-mobile-results"
            aria-label="O‘zbekiston musobaqa natijalari"
          >
            {event.results.map((result, index) => (
              <li key={index}>
                <div className="event-mobile-player">
                  <span className={`rank-badge rank-${result.rank}`}>
                    {result.rank || "—"}
                  </span>
                  <strong>
                    {result.player_slug ? (
                      <Link to={`/uzbekistan/players/${result.player_slug}`}>
                        {result.name}
                      </Link>
                    ) : (
                      result.name
                    )}
                  </strong>
                  <a
                    href={result.source_url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${result.name} natijasining manbasi`}
                  >
                    <Icon name="ExternalLink" size={16} />
                  </a>
                </div>
                <div className="event-mobile-facts">
                  <span>{result.category}</span>
                  {result.score && <b>{result.score}</b>}
                  {result.award && <Pill>{result.award}</Pill>}
                </div>
              </li>
            ))}
          </Paper>
          <Disclosure className="event-complete-results" title="To‘liq jadvalni ochish">
            <EventResultsTable event={event} />
          </Disclosure>
        </>
      ) : (
        <EventResultsTable event={event} />
      )}

      {!!event.games?.length && (
        <section className="home-section">
          <SectionTitle title="Turnir partiyalari" />
          <Paper component="div" className="panel">
            {event.games.map((game) => (
              <MasterGameRow key={game.slug} game={game} />
            ))}
          </Paper>
        </section>
      )}
      <div className="info-callout">
        <Icon name="Shield" />
        <p>
          Tanlangan O‘zbekiston natijalari keltirilgan. Jamoaviy ochkolar,
          individual ochkolar va tay-brek hisobi alohida belgilangan.
        </p>
      </div>
    </>
  );
}

function EventResultsTable({ event }: { event: Event }) {
  return (
    <DataTable label="O‘zbekiston musobaqa natijalari">
      <Table className="results-table">
        <TableHead>
          <TableRow>
            <TableCell>O‘rin</TableCell>
            <TableCell>Ishtirokchi / jamoa</TableCell>
            <TableCell>Yo‘nalish</TableCell>
            <TableCell>Ochko / hisob</TableCell>
            <TableCell>Natija</TableCell>
            <TableCell>Manba</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {event.results.map((result, i) => (
            <TableRow key={i}>
              <TableCell>
                <span className={`rank-badge rank-${result.rank}`}>
                  {result.rank || "—"}
                </span>
              </TableCell>
              <TableCell>
                {result.player_slug ? (
                  <Link to={`/uzbekistan/players/${result.player_slug}`}>
                    {result.name}
                  </Link>
                ) : (
                  result.name
                )}
              </TableCell>
              <TableCell>{result.category}</TableCell>
              <TableCell className="event-result-score">
                {result.score || "—"}
              </TableCell>
              <TableCell>
                {result.award ? <Pill>{result.award}</Pill> : "—"}
              </TableCell>
              <TableCell>
                <a
                  href={result.source_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${result.name} natijasining manbasi`}
                >
                  <Icon name="ExternalLink" size={16} />
                </a>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataTable>
  );
}
