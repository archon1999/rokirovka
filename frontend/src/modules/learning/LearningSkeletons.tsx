import { Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBack,
  SkBlock,
  SkBoard,
  SkButton,
  SkText,
} from "../../shared/LoadingSkeleton";

export function CurriculumSkeleton() {
  return (
    <SkeletonLayout>
      <div className="curriculum-layout">
        <aside className="curriculum-sidebar">
          <div className="course-progress">
            <span>
              <SkText width="65%" />
            </span>
            <div>
              <strong>
                <SkText width={70} />
              </strong>
            </div>
            <SkBlock height={4} />
          </div>
          <div className="course-stage-nav sk-stage-nav">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i}>
                <SkBlock width={18} height={18} />
                <SkText width="70%" />
              </div>
            ))}
          </div>
          <div className="course-mobile-select">
            <SkBlock height={40} />
          </div>
          <div className="course-glossary-link">
            <SkBlock width={20} height={20} />
            <span>
              <SkText lines={2} width="70%" />
            </span>
          </div>
          <div className="course-glossary-link">
            <SkBlock width={20} height={20} />
            <span>
              <SkText lines={2} width="70%" />
            </span>
          </div>
        </aside>
        <div className="curriculum-content">
          <div className="course-lesson-search">
            <SkBlock height={46} />
            <SkText width={130} />
          </div>
          <Paper className="course-continue">
            <span className="course-continue-icon">
              <SkBlock width={28} height={28} />
            </span>
            <div>
              <SkText width="45%" />
              <h2>
                <SkText width="85%" />
              </h2>
              <p>
                <SkText width="60%" />
              </p>
            </div>
            <SkButton width={130} />
          </Paper>
          <div className="course-sections">
            {Array.from({ length: 6 }, (_, i) => (
              <Paper className="course-section" key={i}>
                <div className="course-section-toggle MuiButtonBase-root">
                  <span className="course-stage-icon">
                    <SkBlock width={23} height={23} />
                  </span>
                  <span>
                    <small>
                      <SkText width={100} />
                    </small>
                    <strong>
                      <SkText width={180} />
                    </strong>
                  </span>
                  <span className="course-stage-count">
                    <SkText width={25} />
                  </span>
                  <SkBlock width={18} height={18} />
                </div>
                {i === 0 && (
                  <div>
                    <p className="course-section-description">
                      <SkText width="90%" />
                    </p>
                    <div className="course-lessons">
                      {Array.from({ length: 5 }, (_, j) => (
                        <div className="course-lesson" key={j}>
                          <span className="course-lesson-status">
                            <SkBlock width={20} height={20} />
                          </span>
                          <div>
                            <h3>
                              <SkText width="70%" />
                            </h3>
                            <p>
                              <SkText width="85%" mobileLines={3} />
                            </p>
                          </div>
                          <span className="course-lesson-meta">
                            <SkText width={80} />
                          </span>
                          <SkBlock width={16} height={16} />
                        </div>
                      ))}
                    </div>
                    <div className="course-outcomes">
                      {[0, 1, 2].map((n) => (
                        <span key={n}>
                          <SkBlock width={14} height={14} />
                          <SkText width={140} />
                        </span>
                      ))}
                    </div>
                    <div className="stage-study-plan">
                      <div>
                        <span className="overline">
                          <SkText width={150} />
                        </span>
                        <h3>
                          <SkText width="80%" />
                        </h3>
                      </div>
                      <ol>
                        {[0, 1, 2].map((n) => (
                          <li key={n}>
                            <SkText width="85%" mobileLines={2} />
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </Paper>
            ))}
          </div>
        </div>
      </div>
    </SkeletonLayout>
  );
}

export function LessonSkeleton() {
  return (
    <SkeletonLayout>
      <SkBack />
      <div className="lesson-board-jump sk-mobile-lesson-jump">
        <SkButton width="100%" />
      </div>
      <div className="lesson-layout">
        <article className="lesson-article">
          <div className="eyebrow">
            <SkText width={90} />
          </div>
          <h1>
            <SkText width="85%" />
          </h1>
          <p className="article-lead">
            <SkText lines={2} width="80%" />
          </p>
          <div className="article-meta">
            <SkText width={110} />
            <SkText width={130} />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <section key={i}>
              <span className="article-section-number">
                <SkText width={20} />
              </span>
              <h2>
                <SkText width="60%" />
              </h2>
              <p>
                <SkText lines={3} mobileLines={6} width="80%" />
              </p>
            </section>
          ))}
          <div className="article-note">
            <SkBlock width={24} height={24} />
            <p>
              <SkText lines={3} width="85%" />
            </p>
          </div>
          <div className="sources">
            <span className="overline">
              <SkText width={160} />
            </span>
            <SkText width={190} />
            <small>
              <SkText width="85%" />
            </small>
          </div>
          <div className="lesson-reading-link">
            <SkBlock width={22} height={22} />
            <div>
              <span>
                <SkText width={110} />
              </span>
              <strong>
                <SkText width={220} />
              </strong>
            </div>
          </div>
          <div className="lesson-pager">
            <div className="sk-fill">
              <SkText width="85%" />
            </div>
            <div className="sk-fill">
              <SkText width="85%" />
            </div>
          </div>
        </article>
        <Paper component="aside" className="exercise-panel">
          <div className="exercise-heading">
            <SkBlock width={180} height={28} />
            <SkText width={35} />
          </div>
          <h3>
            <SkText width="80%" />
          </h3>
          <div className="turn-label">
            <SkText width={90} />
          </div>
          <SkBoard />
          <div className="exercise-controls">
            <SkButton width={120} />
            <SkButton width={80} />
          </div>
          <div className="exercise-progress">
            <SkText width="70%" />
            <SkBlock height={5} />
          </div>
          <SkButton width="100%" />
        </Paper>
      </div>
    </SkeletonLayout>
  );
}

export function TermsSkeleton() {
  return (
    <SkeletonLayout>
      <div className="terms-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <Paper component="article" className="term-card" key={i}>
            <h3>
              <SkText width="55%" />
            </h3>
            <span>
              <SkText width="70%" />
            </span>
            <p>
              <SkText lines={3} width="75%" />
            </p>
            <div className="term-guide-link">
              <SkText width={130} />
            </div>
          </Paper>
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function LetterSkeleton({
  count = 18,
  width = 34,
}: {
  count?: number;
  width?: number;
}) {
  return (
    <SkeletonLayout>
      {Array.from({ length: count }, (_, i) => (
        <SkBlock key={i} width={width} height={36} />
      ))}
    </SkeletonLayout>
  );
}
