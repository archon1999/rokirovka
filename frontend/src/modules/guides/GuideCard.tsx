import { useEffect, useState } from "react";
import { Link } from "react-router";
import { IconButton, Tooltip, Paper } from "@mui/material";
import { Icon } from "../../shared/Icon";
import { ChessIllustration, guideChessScene } from "../../shared/ChessIllustration";
import { post } from "../../shared/api";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import type { GuideSummary } from "./types";

export function GuideCard({
  guide,
  onSaved,
}: {
  guide: GuideSummary;
  onSaved?: (saved: boolean) => void;
}) {
  const { user, ensureUser } = useSession();
  const [saved, setSaved] = useState(guide.saved);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  useEffect(() => setSaved(guide.saved && !!user), [guide.saved, user?.id]);
  const save = async () => {
    setBusy(true);
    try {
      await ensureUser();
      const result = await post<{ saved: boolean }>("/bookmarks/", {
        kind: "guide",
        slug: guide.slug,
      });
      setSaved(result.saved);
      onSaved?.(result.saved);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Paper component="article" className="guide-card">
      <Link to={"/guides/" + guide.slug} className="guide-card-main">
        <span className="guide-card-icon">
          <ChessIllustration variant={guideChessScene(guide.slug)} />
        </span>
        <div className="guide-card-copy">
          <span className="guide-category">{guide.category}</span>
          <h3>{guide.title}</h3>
          <p>{guide.summary}</p>
          {(guide.example_count > 0 || guide.check_count > 0) && (
            <div className="guide-card-format">
              <Icon
                name={guide.example_count ? "Grid2X2" : "CircleHelp"}
                size={13}
              />
              {guide.example_count > 0 &&
                `${guide.example_count} doskali misol · `}
              {guide.check_count > 0 && "Bilimni tekshirish"}
            </div>
          )}
        </div>
      </Link>
      <div className="guide-card-footer">
        <span>
          <Icon name="Clock3" size={14} />
          {guide.minutes} daqiqa
        </span>
        <Tooltip title={saved ? "Saqlanganlardan olish" : "Saqlash"}>
          <IconButton
            aria-label={guide.title + (saved ? " olib tashlash" : " saqlash")}
            aria-pressed={saved}
            disabled={busy}
            onClick={save}
          >
            <Icon name={saved ? "Check" : "Bookmark"} size={17} />
          </IconButton>
        </Tooltip>
      </div>
    </Paper>
  );
}
