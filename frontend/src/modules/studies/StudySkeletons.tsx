import { Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBack,
  SkBlock,
  SkBoard,
  SkButton,
  SkIntro,
  SkText,
} from "../../shared/LoadingSkeleton";

export function StudyListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SkeletonLayout>
      <Paper className="study-catalog-list">
        {Array.from({ length: count }, (_, i) => (
          <div className="study-catalog-row" key={i}>
            <span className="study-order">
              <SkText width={28} />
            </span>
            <div>
              <h2>
                <SkText width="70%" />
              </h2>
              <p>
                <SkText lines={1} mobileLines={2} width="85%" />
              </p>
              <small>
                <SkText width={170} />
              </small>
            </div>
            <SkBlock width={18} height={18} />
          </div>
        ))}
      </Paper>
    </SkeletonLayout>
  );
}

export function StudyIntroSkeleton() {
  return (
    <SkeletonLayout>
      <SkBack />
      <SkIntro titleLines={2} mobileDescriptionLines={2} />
      <div className="study-intro">
        <SkBoard />
        <Paper className="study-intro-copy">
          <span className="overline">
            <SkText width={180} />
          </span>
          <h2 className="sk-fill">
            <SkText width="90%" />
          </h2>
          <p>
            <SkText lines={4} width="80%" />
          </p>
          <p className="muted">
            <SkText width={220} />
          </p>
          <SkButton width={180} />
        </Paper>
      </div>
    </SkeletonLayout>
  );
}
