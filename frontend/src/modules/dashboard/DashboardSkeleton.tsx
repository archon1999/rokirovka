import { Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBlock,
  SkButton,
  SkText,
  SkCopy,
} from "../../shared/LoadingSkeleton";

export function PlanSkeleton() {
  return (
    <SkeletonLayout>
      <Paper className="learning-plan">
        <div className="learning-plan-heading">
          <div>
            <span className="overline">
              <SkText width={110} />
            </span>
            <h2>
              <SkCopy>O‘qing, mashq qiling, partiyada sinang</SkCopy>
            </h2>
          </div>
          <SkText width={90} />
        </div>
        <ol>
          {[0, 1, 2].map((i) => (
            <li key={i}>
              <a tabIndex={-1}>
                <span className="learning-step-number">
                  <SkBlock width={30} height={30} />
                </span>
                <div className="sk-fill">
                  <small>
                    <SkText width="50%" />
                  </small>
                  <h3>
                    <SkText width="85%" mobileLines={i === 2 ? 2 : 1} />
                  </h3>
                  <p>
                    <SkText
                      lines={i === 2 ? 2 : 1}
                      mobileLines={2}
                      width="75%"
                    />
                  </p>
                </div>
                <SkBlock width={18} height={18} />
              </a>
            </li>
          ))}
        </ol>
      </Paper>
    </SkeletonLayout>
  );
}

export function DashboardSkeleton() {
  return (
    <SkeletonLayout>
      <PlanSkeleton />
      <div className="stats-grid">
        {[0, 1, 2, 3].map((i) => (
          <Paper className="stat-card" key={i}>
            <span>
              <SkBlock width={20} height={20} />
              <SkText width="70%" />
            </span>
            <strong>
              <SkText width="55%" />
            </strong>
            <small>
              <SkText width="80%" />
            </small>
          </Paper>
        ))}
      </div>
      <div className="dashboard-grid">
        <Paper className="continue-card">
          <span className="overline">
            <SkText width={150} />
          </span>
          <h2>
            <SkText width="80%" />
          </h2>
          <p>
            <SkText lines={2} width="85%" />
          </p>
          <SkButton width={200} />
        </Paper>
        <Paper className="daily-goal-card">
          <h2>
            <SkText width="65%" />
          </h2>
          <SkBlock height={8} />
          <p>
            <SkText lines={2} width="80%" />
          </p>
          <SkButton width="100%" />
        </Paper>
      </div>
      <div className="home-section">
        <h2>
          <SkText width={250} />
        </h2>
        <Paper className="panel">
          {[0, 1, 2].map((i) => (
            <div className="sk-history-row" key={i}>
              <SkText width="40%" />
              <SkText width={80} />
              <SkText width={100} />
            </div>
          ))}
        </Paper>
      </div>
    </SkeletonLayout>
  );
}
