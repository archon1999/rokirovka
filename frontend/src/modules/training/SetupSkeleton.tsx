import { Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBlock,
  SkButton,
  SkField,
  SkText,
} from "../../shared/LoadingSkeleton";

export function TopicsSkeleton() {
  return (
    <SkeletonLayout>
      <div className="setup-topic-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <Paper className="setup-topic-card" key={i}>
            <span className="setup-topic-icon">
              <SkBlock width={22} height={22} />
            </span>
            <div>
              <h3>
                <SkText width="75%" />
              </h3>
              <p>
                <SkText lines={2} width="85%" />
              </p>
              <span className="setup-topic-count">
                <SkText width={90} />
              </span>
            </div>
            <SkBlock width={16} height={16} />
          </Paper>
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function SetupSkeleton({ puzzle = false }: { puzzle?: boolean }) {
  return (
    <SkeletonLayout>
      <div className="activity-setup">
        <aside className="setup-sidebar">
          <div className="setup-section-label MuiTypography-root">
            <SkText width={100} />
          </div>
          <div className="setup-mode-group">
            {Array.from({ length: puzzle ? 6 : 4 }, (_, i) => (
              <div
                className={
                  "setup-mode MuiButtonBase-root" +
                  (i === 0 ? " is-selected" : "")
                }
                key={i}
              >
                <span className="setup-mode-icon">
                  <SkBlock width={25} height={25} />
                </span>
                <span className="setup-mode-copy">
                  <strong>
                    <SkText width="90%" />
                  </strong>
                  <span>
                    <SkText width="80%" />
                  </span>
                </span>
                <SkBlock width={17} height={17} />
              </div>
            ))}
          </div>
          <div className="setup-secondary-links">
            <SkText width={120} />
            <SkText width={120} />
          </div>
        </aside>
        <Paper className="setup-card">
          <div className="setup-card-header">
            <span className="setup-chess-illustration"><SkBlock width="100%" height="100%" /></span>
            <h2>
              <SkText width="65%" />
            </h2>
            <p>
              <SkText lines={2} width="80%" />
            </p>
          </div>
          {puzzle && (
            <div className="setup-facts MuiList-root">
              <SkText width={120} />
              <SkText width={90} />
            </div>
          )}
          <div className="setup-card-body">
            <SkField />
            {!puzzle && (
              <>
                <fieldset className="setup-fieldset">
                  <legend>
                    <SkText width={90} />
                  </legend>
                  <div className="setup-colors">
                    {[0, 1, 2].map((i) => (
                      <SkBlock height={44} key={i} />
                    ))}
                  </div>
                </fieldset>
                <fieldset className="setup-fieldset">
                  <legend>
                    <SkText width={110} />
                  </legend>
                  <div className="setup-time-presets">
                    {Array.from({ length: 6 }, (_, i) => (
                      <SkBlock height={62} key={i} />
                    ))}
                  </div>
                </fieldset>
                <SkText width={140} />
              </>
            )}
          </div>
          <div className="setup-footer">
            <div className="setup-selection-summary">
              <SkBlock width={20} height={20} />
              <div>
                <strong>
                  <SkText width={110} />
                </strong>
                <span>
                  <SkText width={130} />
                </span>
              </div>
            </div>
            <SkButton width={190} />
          </div>
          <p className="setup-guest-note">
            <SkText width="85%" />
          </p>
        </Paper>
      </div>
      {puzzle && (
        <section className="setup-topics">
          <div className="setup-topics-heading">
            <h2>
              <SkText width={400} />
            </h2>
            <p>
              <SkText width="75%" />
            </p>
          </div>
          <TopicsSkeleton />
        </section>
      )}
    </SkeletonLayout>
  );
}
