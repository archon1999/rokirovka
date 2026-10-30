import {
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";
import {
  SkeletonLayout,
  SkBack,
  SkBlock,
  SkBoard,
  SkButton,
  SkFocusHeader,
  SkIntro,
  SkText,
} from "../../shared/LoadingSkeleton";
import { DataTable } from "../../shared/DataTable";

export function WorkspaceSkeleton({
  kind = "puzzle",
  header = true,
}: {
  kind?: "game" | "puzzle" | "drill" | "study";
  header?: boolean;
}) {
  const game = kind === "game";
  const player = () => (
    <div className="player-bar">
      <SkBlock width={40} height={40} />
      <div>
        <strong>
          <SkText width={160} />
        </strong>
        <small>
          <SkText width={110} />
        </small>
      </div>
      <span className="game-clock">
        <SkText width={80} />
      </span>
    </div>
  );
  return (
    <SkeletonLayout>
      {header && <SkFocusHeader />}
      <div
        className={`focus-layout ${game ? "game-focus-layout" : kind === "study" ? "study-workspace" : kind === "drill" ? "drill-focus-layout" : "puzzle-focus-layout"}`}
      >
        <div
          className={
            game
              ? "game-board-column"
              : kind === "study"
                ? "study-board-column"
                : kind === "drill"
                  ? "drill-board"
                  : "training-board-wrap"
          }
        >
          {game ? (
            player()
          ) : (
            <div
              className={
                kind === "study"
                  ? "study-board-label"
                  : "board-players focus-board-meta"
              }
            >
              <SkText width={110} />
              <SkText width={70} />
            </div>
          )}
          <SkBoard />
          {game && player()}
          <div className="focus-board-hint">
            <SkText width={230} />
          </div>
        </div>
        <Paper
          component="aside"
          className={`focus-panel ${game ? "game-sidebar" : kind === "study" ? "study-question" : kind === "drill" ? "drill-controls" : "puzzle-controls"}`}
        >
          {game ? (
            <>
              <div className="game-status">
                <SkText width="65%" />
              </div>
              <div className="sk-move-list">
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i}>
                    <SkText width={20} />
                    <SkText width={65} />
                    <SkText width={65} />
                  </div>
                ))}
              </div>
              <div className="replay-controls">
                <SkBlock width={150} height={36} />
              </div>
              <SkButton width="100%" />
            </>
          ) : kind === "study" ? (
            <>
              <span className="overline">
                <SkText width={90} />
              </span>
              <SkBlock height={4} />
              <h2>
                <SkText lines={3} width="80%" />
              </h2>
              <div className="study-question-actions">
                <SkButton width={95} />
                <SkButton width={130} />
              </div>
            </>
          ) : (
            <>
              <div className="focus-primary-stat">
                <span>
                  <SkText width="60%" />
                </span>
                <strong>
                  <SkText width="65%" />
                </strong>
              </div>
              <div className="focus-stats">
                {[0, 1, 2].map((i) => (
                  <div key={i}>
                    <strong>
                      <SkText width="60%" />
                    </strong>
                    <span>
                      <SkText width="80%" />
                    </span>
                  </div>
                ))}
              </div>
              <div className="focus-feedback">
                <SkText width="90%" />
              </div>
              <SkButton width="100%" />
              <div className="sk-workspace-note">
                <SkText lines={2} width="80%" />
              </div>
            </>
          )}
        </Paper>
      </div>
    </SkeletonLayout>
  );
}

export function AnalysisSkeleton({
  intro = true,
  source = true,
  master = false,
}: {
  intro?: boolean;
  source?: boolean;
  master?: boolean;
}) {
  return (
    <SkeletonLayout>
      {intro && <SkIntro action={source} />}
      <div className="training-layout">
        <div className="analysis-board">
          {source && (
            <div className="analysis-players">
              <strong>
                <SkText width={260} />
              </strong>
              <SkText width={65} />
            </div>
          )}
          <div className="analysis-position-bar">
            <SkText width={100} />
          </div>
          <SkBoard />
          <div className="replay-controls analysis-replay-controls">
            <SkBlock width={220} height={36} />
          </div>
          <div className="sk-analysis-field">
            <SkBlock height={46} />
          </div>
        </div>
        <aside className="analysis-sidebar">
          {master && (
            <Paper className="panel master-study-note">
              <h2>
                <SkText width="55%" />
              </h2>
              <SkButton width={230} />
              <p>
                <SkText lines={3} mobileLines={4} width="85%" />
              </p>
              <div className="master-study-question">
                <strong>
                  <SkText width="70%" />
                </strong>
                <p>
                  <SkText lines={2} width="80%" />
                </p>
              </div>
              <SkButton width={190} />
            </Paper>
          )}
          <Paper className="panel">
            <div className="engine-heading">
              <SkBlock width={22} height={22} />
              <strong>
                <SkText width={90} />
              </strong>
              <SkBlock width={110} height={26} />
            </div>
            <SkButton width="100%" />
            <small className="muted">
              <SkText lines={2} width="85%" />
            </small>
          </Paper>
          <Paper className="panel">
            <span className="overline">
              <SkText width={170} />
            </span>
            <div className="analysis-moves sk-analysis-moves">
              {Array.from({ length: source ? 18 : 1 }, (_, i) => (
                <SkBlock
                  width={source ? 65 : "85%"}
                  height={source ? 32 : 24}
                  key={i}
                />
              ))}
            </div>
          </Paper>
          <Paper className="panel analysis-import-panel">
            <div className="sk-import-summary">
              <SkText width={180} />
            </div>
          </Paper>
        </aside>
      </div>
    </SkeletonLayout>
  );
}

export function ReviewSkeleton() {
  return (
    <SkeletonLayout>
      <SkBack />
      <SkIntro action title="Partiyamdagi muhim vaziyatlar" />
      <Paper className="review-start">
        <SkBlock width={30} height={30} />
        <h2>
          <SkText width="60%" mobileLines={2} />
        </h2>
        <p>
          <SkText lines={2} mobileLines={4} width="85%" />
        </p>
        <p className="muted">
          <SkText width="65%" mobileLines={2} />
        </p>
        <SkButton width={200} />
      </Paper>
    </SkeletonLayout>
  );
}

export function TournamentListSkeleton() {
  return (
    <SkeletonLayout>
      <div className="tournament-list">
        {[0, 1, 2].map((i) => (
          <Paper className="tournament-card panel" key={i}>
            <div className="tournament-icon">
              <SkBlock width={30} height={30} />
            </div>
            <div className="sk-fill">
              <SkBlock width={90} height={26} />
              <h3>
                <SkText width="75%" />
              </h3>
              <p>
                <SkText width="65%" />
              </p>
            </div>
            <SkBlock width={19} height={19} />
          </Paper>
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function TournamentDetailSkeleton() {
  return (
    <SkeletonLayout>
      <div className="tournament-toolbar">
        <SkBlock width={100} height={28} />
        <SkText width={70} />
        <SkButton width={170} />
      </div>
      <DataTable label="Ishtirokchilar yuklanmoqda">
        <Table className="tournament-standings">
          <TableHead>
            <TableRow>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <TableCell
                  className={i === 0 ? "standing-rank" : undefined}
                  key={i}
                >
                  <SkText width={i === 1 ? 180 : 55} />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {[0, 1, 2, 3].map((i) => (
              <TableRow key={i}>
                <TableCell className="standing-rank">
                  <SkBlock width={30} height={30} />
                </TableCell>
                <TableCell>
                  <SkText width="80%" />
                  <small className="standing-mobile-facts">
                    <SkText width="90%" />
                  </small>
                </TableCell>
                {[0, 1, 2, 3].map((j) => (
                  <TableCell key={j}>
                    <SkText width={25} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTable>
    </SkeletonLayout>
  );
}

export function RaceLobbySkeleton() {
  return (
    <SkeletonLayout>
      <Paper className="race-lobby panel">
        <SkBlock width={180} height={26} />
        <h2>
          <SkText width="50%" />
        </h2>
        <p>
          <SkText lines={2} width="80%" />
        </p>
        <div className="race-scoreboard">
          {[0, 1].map((i) => (
            <div key={i}>
              <SkText width={20} />
              <strong>
                <SkText width="80%" />
              </strong>
              <SkText width={20} />
            </div>
          ))}
        </div>
        <div className="invite-url">
          <SkText width="85%" />
        </div>
        <div className="sk-inline-actions">
          <SkButton width={190} />
          <SkButton width={180} />
        </div>
      </Paper>
    </SkeletonLayout>
  );
}
