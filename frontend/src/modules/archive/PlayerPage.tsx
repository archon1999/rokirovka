import { PlayerSkeleton } from "./ArchiveSkeletons";
import { useState } from "react";
import { useParams, Link } from "react-router";
import { Button, ButtonBase, IconButton, Paper, Tooltip } from "@mui/material";
import { Disclosure } from "../../shared/Disclosure";
import { useResource } from "../../shared/useResource";
import { ErrorMessage, SectionTitle } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { MasterGameRow, dateLabel } from "./UzbekistanPage";
import type { PlayerDetail } from "./types";
import { usePageTitle } from "../../shared/usePageTitle";
import {
  disciplines,
  ratingNumber,
  ratingPeriod,
  type Discipline,
} from "./ratings";
import { PlayerPhoto } from "./PlayerPhoto";
import { PlayerHistory } from "./PlayerHistory";
import { ChessTitle } from "../../shared/ChessTitle";

export default function PlayerPage() {
  const { slug } = useParams();
  const [discipline, setDiscipline] = useState<Discipline>("standard");
  const {
    data: player,
    loading,
    error,
    reload,
  } = useResource<PlayerDetail>(`/uzbekistan/players/${slug}/`);
  usePageTitle(player?.name);
  if (loading) return <PlayerSkeleton />;
  if (error || !player)
    return (
      <ErrorMessage
        message={error || "Shaxmatchi topilmadi."}
        onRetry={reload}
      />
    );
  const details = player.details || {};
  const lichessAccount = details.accounts?.some(
    (account) => account.platform === "Lichess",
  );
  return (
    <>
      <Link to="/uzbekistan" className="back-link">
        <Icon name="ChevronLeft" size={16} /> O‘zbekiston shaxmati
      </Link>
      <section className="player-profile">
        <figure className="player-portrait">
          <PlayerPhoto name={player.name} photo={details.photo} priority />
          {details.photo && (
            <figcaption className="player-photo-credits">
              <Tooltip title={`Foto: ${details.photo.credit}. Asl suratni ochish.`} arrow>
                <IconButton
                  component="a"
                  href={details.photo.source_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Foto: ${details.photo.credit}. Asl suratni ochish.`}
                  size="small"
                >
                  <Icon name="Camera" size={16} />
                </IconButton>
              </Tooltip>
              {details.photo.license_url && (
                <Tooltip
                  title={`${details.photo.license}. ${details.photo.changes || ""} Litsenziyani ochish.`}
                  arrow
                >
                  <IconButton
                    component="a"
                    href={details.photo.license_url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${details.photo.license}. ${details.photo.changes || ""} Litsenziyani ochish.`}
                    size="small"
                  >
                    <Icon name="ShieldCheck" size={16} />
                  </IconButton>
                </Tooltip>
              )}
            </figcaption>
          )}
        </figure>
        <div className="player-biography">
          <span className="player-kicker">
            <ChessTitle code={player.title} focusable /> O‘zbekiston · UZB
          </span>
          <h1>{player.name}</h1>
          <p>{details.intro || player.bio}</p>
          <dl className="player-facts">
            <div>
              <dt>Tug‘ilgan yil</dt>
              <dd>{player.born}</dd>
            </div>
            <div>
              <dt>FIDE ID</dt>
              <dd>
                <a href={player.fide_url} target="_blank" rel="noreferrer">
                  {player.fide_id}
                  <Icon name="ArrowUpRight" size={13} />
                </a>
              </dd>
            </div>
            <div>
              <dt>FIDE’dagi ism</dt>
              <dd>{details.official_name || player.name}</dd>
            </div>
          </dl>
          <div className="profile-actions">
            <Button
              component="a"
              href={player.fide_url}
              target="_blank"
              rel="noreferrer"
              variant="outlined"
            >
              FIDE profili <Icon name="ExternalLink" size={14} />
            </Button>
            <Button
              component={Link}
              to={`/ratings?federation=UZB&q=${player.fide_id}${details.gender === "female" || player.title.startsWith("W") ? "&category=women" : ""}`}
            >
              Jahon reytingida ko‘rish <Icon name="ArrowRight" size={15} />
            </Button>
          </div>
        </div>
      </section>
      <div className="player-detail-layout">
        <div className="player-detail-main">
          <div className="profile-ratings-label">
            <h2 className="rating-heading">
              <Icon name="BarChart3" size={20} /> FIDE reytinglari
            </h2>
            <span>
              <Icon name="CalendarDays" size={14} />
              {player.rating
                ? ratingPeriod(player.rating.period)
                : "Oylik ro‘yxat"}
            </span>
          </div>
          <div className="profile-rating-tabs">
            {disciplines.map((d) => (
              <ButtonBase
                type="button"
                key={d.key}
                aria-pressed={discipline === d.key}
                aria-label={d.title + " reyting tarixini ko‘rish"}
                onClick={() => setDiscipline(d.key)}
                disabled={!player.history.some((row) => row[d.key] !== null)}
              >
                <span className="rating-discipline-label">
                  <Icon name={d.icon} size={17} /> {d.title}
                </span>
                <strong>{ratingNumber(player.rating?.[d.key])}</strong>
                <small>Rasmiy oylik</small>
              </ButtonBase>
            ))}
          </div>
          <PlayerHistory player={player} discipline={discipline} />
          {(details.highlights?.length || 0) > 0 && (
            <section className="profile-highlights">
              <SectionTitle title="Muhim natijalar" />
              <ol>
                {details.highlights!.map((item, i) => (
                  <li key={i}>
                    <span>{item.year}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                      <div>
                        {item.event_slug && (
                          <Link to={`/uzbekistan/events/${item.event_slug}`}>
                            Arxivda ko‘rish <Icon name="ArrowRight" size={13} />
                          </Link>
                        )}
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Manba <Icon name="ExternalLink" size={12} />
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {player.results.length > 0 && (
            <section className="home-section">
              <SectionTitle title="Arxivdagi individual natijalar" />
              <div className="profile-result-list">
                {player.results.map((r) => (
                  <Link
                    className="profile-result"
                    key={`${r.event_slug}-${r.category}`}
                    to={`/uzbekistan/events/${r.event_slug}`}
                  >
                    <div>
                      <strong>{r.event}</strong>
                      <small>
                        {dateLabel(r.date)} · {r.category}
                        {r.score && (
                          <>
                            {" "}
                            · <b>{r.score}</b>
                          </>
                        )}
                      </small>
                    </div>
                    <span>
                      {r.award ||
                        (r.rank ? `${r.rank}-o‘rin` : r.score || "Natija")}
                      <Icon name="ChevronRight" size={15} />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {player.games.length > 0 && (
            <section className="home-section">
              <SectionTitle
                title="Doska ustida o‘rganing"
                to={`/master-games?collection=uzbek&player=${player.slug}`}
                label="To‘plamda ko‘rish"
              />
              <Paper component="div" className="panel">
                {player.games.map((g) => (
                  <MasterGameRow key={g.slug} game={g} />
                ))}
              </Paper>
            </section>
          )}
        </div>
        <aside className="player-links-sidebar">
          <Paper component="section" className="panel player-accounts">
            <h2>Onlayn profillar</h2>
            <p>Shaxmatchining partiyalari va ochiq akkauntlari.</p>
            {details.accounts?.map((account) => (
              <a
                key={account.platform}
                className="player-account"
                href={account.url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="account-platform-mark">
                  {account.platform === "Lichess" ? "♞" : "♟"}
                </span>
                <span>
                  <strong>{account.platform}</strong>
                  <small>@{account.username}</small>
                </span>
                <Icon name="ArrowUpRight" size={15} />
              </a>
            ))}
            {details.lichess_fide_url && (
              <a
                className="player-account"
                href={details.lichess_fide_url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="account-platform-mark">♞</span>
                <span>
                  <strong>Lichess</strong>
                  <small>FIDE kartasi va turnir partiyalari</small>
                </span>
                <Icon name="ArrowUpRight" size={15} />
              </a>
            )}
            {!lichessAccount && (
              <p className="account-note">
                Lichess havolasi turnir profiliga olib boradi. Shaxsiy o‘yin
                akkaunti tasdiqlanmagan.
              </p>
            )}
            <Disclosure className="profile-link-sources" title="Havolalar manbasi">
              {details.accounts?.map((account) => (
                <a
                  key={account.platform}
                  href={account.source_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {account.platform} · {account.checked_on}
                  <Icon name="ExternalLink" size={12} />
                </a>
              ))}
            </Disclosure>
          </Paper>
          <section className="profile-learning-note">
            <Icon name="BookOpen" size={21} />
            <h2>Partiyani tahlil qiling</h2>
            <p>
              PGN faylini tahlil doskasida oching. Avval o‘zingiz davom toping,
              keyin Stockfish variantlari bilan solishtiring.
            </p>
            <Link to="/analysis" className="text-link">
              Tahlil doskasini ochish <Icon name="ArrowRight" size={15} />
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}
