import { Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBlock,
  SkSectionTitle,
  SkText,
} from "../../shared/LoadingSkeleton";
import { GuideCardSkeleton } from "../guides/GuideSkeletons";

export function LibrarySkeleton({ tab = "all" }: { tab?: string }) {
  const guides = ["all", "guide", "saved"].includes(tab);
  return (
    <SkeletonLayout>
      {guides && (
        <section className="library-section">
          <SkSectionTitle
            mobileLines={tab === "all" ? 2 : 1}
            action={tab === "all"}
          />
          <div
            className={
              "library-guide-list" +
              (tab === "all" ? " library-featured-guide-list" : "")
            }
          >
            {Array.from({ length: tab === "all" ? 3 : 6 }, (_, i) => (
              <GuideCardSkeleton key={i} />
            ))}
          </div>
        </section>
      )}
      {tab !== "guide" &&
        (tab === "all" ? ["book", "course", "video"] : [tab]).map((kind) => (
          <section className="library-section" key={kind}>
            <div className="library-group-heading">
              <h2>
                <SkText width={180} />
              </h2>
              <SkText width={90} />
            </div>
            <div className="resource-list">
              {Array.from({ length: kind === "book" ? 3 : 2 }, (_, i) => (
                <Paper className="resource-entry" key={i}>
                  <span className="resource-entry-number">
                    <SkBlock width={24} height={24} />
                  </span>
                  <div className="resource-entry-main">
                    <div className="resource-entry-heading">
                      <div className="sk-fill">
                        <h3>
                          <SkText width="80%" />
                        </h3>
                        <p className="resource-entry-author">
                          <SkText width="45%" />
                        </p>
                      </div>
                      <SkBlock width={44} height={44} />
                    </div>
                    <div className="resource-entry-meta">
                      <SkText width={90} />
                      <SkText width={60} />
                    </div>
                    <p className="resource-entry-description">
                      <SkText lines={3} width="80%" />
                    </p>
                    <div className="resource-entry-topics">
                      <SkText width="70%" />
                    </div>
                  </div>
                  <aside className="resource-entry-reading">
                    <div className="resource-reading">
                      <h4>
                        <SkText width="65%" />
                      </h4>
                      <p>
                        <SkText lines={4} width="80%" />
                      </p>
                    </div>
                    <div className="resource-entry-actions">
                      <SkText width={120} />
                      <SkText width={140} />
                    </div>
                  </aside>
                </Paper>
              ))}
            </div>
          </section>
        ))}
    </SkeletonLayout>
  );
}
