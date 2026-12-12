import { Link } from "react-router";
import { Button } from "@mui/material";
import { Icon } from "../../shared/Icon";
import { Disclosure } from "../../shared/Disclosure";
import type { AnalysisSource } from "./AnalysisPage";

export function AnalysisSourceNote({ source, disabled, onSeek }: {
  source: AnalysisSource; disabled: boolean; onSeek: (index: number) => void;
}) {
  if (!source.master) return null;
  return (
            <section className="master-study-note analysis-about">
              <h2><span className="analysis-game-title">Partiya haqida</span>
                <span className="analysis-short-title">{source.master.details.title || "Partiya haqida"}</span>
              </h2>
              {source.master.event_title && <p className="analysis-short-title">{source.master.event_title}</p>}
              {source.master.study_slug && (
                <Button
                  component={Link}
                  to={`/studies/${source.master.study_slug}`}
                  variant="contained"
                >
                  <Icon name="Target" size={16} /> Ustaning yurishini toping
                </Button>
              )}
              <p>{source.master.summary}</p>
              {source.master.details.media_note && (
                <p className="master-card-media">
                  {source.master.details.media_note}
                </p>
              )}
              {source.master.details.question && (
                <div className="master-study-question">
                  <strong>DOSKADA O‘YLAB KO‘RING</strong>
                  <p>{source.master.details.question}</p>
                </div>
              )}
              {source.master.details.focus_ply !== undefined && (
                <Button
                  variant="outlined"
                  size="small"
                  disabled={disabled}
                  onClick={() => onSeek(source.master!.details.focus_ply!)}
                >
                  <Icon name="Focus" size={16} />{" "}
                  {Math.floor(source.master.details.focus_ply / 2) + 1}-yurish
                  oldiga o‘tish
                </Button>
              )}
              <div className="master-study-links">
                {source.master.players.map((p) => (
                  <Link key={p.slug} to={`/uzbekistan/players/${p.slug}`}>
                    {p.name} <Icon name="ArrowUpRight" size={12} />
                  </Link>
                ))}
                {source.master.event_slug && (
                  <Link to={`/uzbekistan/events/${source.master.event_slug}`}>
                    Musobaqa natijalari <Icon name="ArrowRight" size={12} />
                  </Link>
                )}
              </div>
              <Disclosure className="master-study-sources" title="Manbalar va partiya yozuvi">
                <a href={source.source_url} target="_blank" rel="noreferrer">
                  {source.master.details.source_label || "Partiya manbasi"}
                  <Icon name="ExternalLink" size={13} />
                </a>
                {source.master.details.context_sources?.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.title}
                    <Icon name="ExternalLink" size={13} />
                  </a>
                ))}
                {source.master.details.source_note && (
                  <p>{source.master.details.source_note}</p>
                )}
                <p className="master-study-source-meta">
                  Yurishlar — havoladagi partiya yozuvidan. O‘quv savoli va
                  qisqa izoh — Rokirovka.
                </p>
              </Disclosure>
            </section>

  );
}
