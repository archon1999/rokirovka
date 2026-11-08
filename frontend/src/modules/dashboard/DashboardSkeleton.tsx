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
            <h2>
              <SkCopy>Kunlik reja</SkCopy>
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
            {i === 0 && <small><SkText width="80%" /></small>}
          </Paper>
        ))}
      </div>
      <div className="dashboard-grid">
        <Paper className="continue-card">
          <span className="eyebrow">
            <SkText width={150} />
          </span>
          <h2>
            <SkText width="80%" />
          </h2>
          <p>
            <SkText lines={2} width="85%" />
          </p>
          <SkButton width={200} />
          <div className="dashboard-course-progress"><span><SkText width="65%" /></span><SkBlock height={5} /></div>
        </Paper>
        <Paper className="daily-goal-card">
          <div className="goal-ring"><div><strong><SkText width={32} /></strong></div></div>
          <h3><SkCopy>Bugungi maqsad</SkCopy></h3>
          <p>
            <SkText width={130} />
          </p>
          <SkButton width={160} />
        </Paper>
      </div>
      <Paper className="panel activity-panel">
        <div className="section-title"><h2><SkCopy>Mashg‘ulot kunlaringiz</SkCopy></h2></div>
        <div className="activity-grid">{Array.from({ length: 28 }, (_, i) => <div key={i}><span><SkText width={16} /></span></div>)}</div>
        <div className="activity-caption"><SkText width="55%" /><SkText width="25%" /></div>
      </Paper>
    </SkeletonLayout>
  );
}
