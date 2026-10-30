import { Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBack,
  SkBlock,
  SkText,
} from "../../shared/LoadingSkeleton";

export function GuideCardSkeleton() {
  return (
    <Paper component="article" className="guide-card">
      <div className="guide-card-main">
        <span className="guide-card-icon">
          <SkBlock width="100%" height="100%" />
        </span>
        <div className="guide-card-copy sk-fill">
          <span className="guide-category">
            <SkText width="40%" />
          </span>
          <h3>
            <SkText width="85%" />
          </h3>
          <p>
            <SkText lines={2} mobileLines={3} width="75%" />
          </p>
          <div className="guide-card-format">
            <SkText width="75%" />
          </div>
        </div>
      </div>
      <div className="guide-card-footer">
        <span>
          <SkText width={80} />
        </span>
        <SkBlock width={34} height={34} />
      </div>
    </Paper>
  );
}

export function GuideCardsSkeleton({
  className = "guides-grid",
  count = 6,
}: {
  className?: string;
  count?: number;
}) {
  return (
    <SkeletonLayout>
      <div className={className}>
        {Array.from({ length: count }, (_, i) => (
          <GuideCardSkeleton key={i} />
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function GuideReaderSkeleton() {
  return (
    <SkeletonLayout>
      <SkBack />
      <div className="guide-reader-grid">
        <article className="guide-article">
          <div className="reader-kicker">
            <span className="guide-reader-icon">
              <SkBlock width={44} height={44} />
            </span>
            <SkText width={120} />
            <SkText width={80} />
          </div>
          <h1>
            <SkText lines={1} mobileLines={2} width="65%" />
          </h1>
          <p className="guide-lead">
            <SkText lines={1} mobileLines={2} width="85%" />
          </p>
          <div className="reader-author">
            <SkBlock width={36} height={36} circle />
            <div>
              <strong>
                <SkText width={140} />
              </strong>
              <span>
                <SkText width={100} />
              </span>
            </div>
            <div className="reader-actions">
              <SkBlock width={36} height={36} />
              <SkBlock width={36} height={36} />
            </div>
          </div>
          <div className="reader-mobile-toc sk-toc-summary">
            <SkText width="70%" />
          </div>
          {[0, 1, 2].map((i) => (
            <section key={i}>
              <span className="chapter-number">
                <SkText width={20} />
              </span>
              <h2>
                <SkText width="60%" />
              </h2>
              <p>
                <SkText lines={5} width="80%" />
              </p>
              <ul className="reader-checklist">
                {[0, 1, 2].map((j) => (
                  <li key={j}>
                    <SkBlock width={17} height={17} />
                    <span className="sk-fill">
                      <SkText lines={2} width="75%" />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
        <aside className="reader-sidebar">
          <div className="reader-toc">
            <SkText width="65%" />
            <nav>
              {[0, 1, 2, 3, 4].map((i) => (
                <div className="sk-toc-link" key={i}>
                  <SkText width="85%" />
                </div>
              ))}
            </nav>
            <div className="reading-progress">
              <SkText width="70%" />
              <SkBlock height={3} />
            </div>
          </div>
          <div className="reader-practice">
            <SkBlock width={22} height={22} />
            <h3>
              <SkText width="85%" />
            </h3>
            <p>
              <SkText lines={3} width="75%" />
            </p>
          </div>
        </aside>
      </div>
    </SkeletonLayout>
  );
}
