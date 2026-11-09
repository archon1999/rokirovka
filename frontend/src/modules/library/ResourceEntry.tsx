import { Link } from "react-router";
import { IconButton, Tooltip, Paper } from "@mui/material";
import { Icon } from "../../shared/Icon";
import type { Resource } from "../../shared/types";
import { bookReading } from "../../shared/study";

export function ResourceEntry({
  resource,
  index,
  saving,
  onSave,
}: {
  resource: Resource;
  index: number;
  saving: boolean;
  onSave: () => void;
}) {
  const book = resource.kind === "book";
  const language = resource.language.replace(/\b(EN|RU|UZ)\b/gi, (code) =>
    ({ EN: "Inglizcha", RU: "Ruscha", UZ: "O‘zbekcha" })[code.toUpperCase()]!,
  );
  return (
    <Paper
      component="article"
      className="resource-entry"
      id={"resource-" + resource.slug}
    >
      <span className="resource-entry-number" aria-hidden="true">
        {book ? (
          String(index + 1).padStart(2, "0")
        ) : (
          <Icon name={resource.kind === "video" ? "Play" : "Focus"} size={20} />
        )}
      </span>
      <div className="resource-entry-main">
        <div className="resource-entry-heading">
          <div>
            <h3>
              <a href={resource.url} target="_blank" rel="noreferrer">
                {resource.title}
                <Icon name="ArrowUpRight" size={15} />
              </a>
            </h3>
            <p className="resource-entry-author">{resource.author}</p>
          </div>
          <Tooltip title={resource.saved ? "Saqlanganlardan olish" : "Saqlash"}>
            <IconButton
              aria-label={
                resource.title +
                (resource.saved ? " olib tashlash" : " saqlash")
              }
              aria-pressed={resource.saved}
              disabled={saving}
              onClick={onSave}
            >
              <Icon name={resource.saved ? "Check" : "Bookmark"} size={17} />
            </IconButton>
          </Tooltip>
        </div>
        <div className="resource-entry-meta">
          <span>{resource.level}</span>
          <span>{language}</span>
        </div>
        <p className="resource-entry-description">{resource.description}</p>
        <div className="resource-entry-topics">
          {resource.topics.join(" · ")}
        </div>
      </div>
      <aside className="resource-entry-reading">
        {resource.study_note && (
          <div className="resource-reading">
            <h4>Doska bilan o‘qish</h4>
            <p>{resource.study_note}</p>
          </div>
        )}
        <div className="resource-entry-actions">
          {book && (
            <Link to={bookReading(resource.topics)}>
              O‘zbekcha kirish
              <Icon name="ArrowRight" size={14} />
            </Link>
          )}
          <a href={resource.url} target="_blank" rel="noreferrer">
            {book
              ? "Nashriyot sahifasi"
              : resource.kind === "video"
                ? "Videolarni ko‘rish"
                : "Mashqni ochish"}
            <Icon name="ExternalLink" size={14} />
          </a>
        </div>
      </aside>
    </Paper>
  );
}
