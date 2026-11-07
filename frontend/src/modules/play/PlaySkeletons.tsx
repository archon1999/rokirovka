import { useAnalysisSize } from "./useAnalysisSize";
import {
  ButtonBase,
  Paper,
  Tab,
  Tabs,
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
      <span className="player-avatar">
        <SkBlock width={28} height={28} />
      </span>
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
  if (game)
    return (
      <SkeletonLayout>
        {header && <SkFocusHeader />}
        <div className="focus-layout game-focus-layout">
          <Paper component="aside" className="focus-panel game-tools">
            <div className="game-status">
              <span className="game-status-mark">
                <SkBlock width={22} height={22} />
              </span>
              <span className="game-status-copy">
                <SkText width="85%" />
                <small>
                  <SkText width="75%" />
                </small>
              </span>
            </div>
            <div className="game-compact-players">
              {player()}
              {player()}
            </div>
            <div className="game-facts">
              <SkText width="70%" />
              <SkText width="85%" />
            </div>
            <div className="game-tool-list">
              <SkButton width="100%" />
              <SkButton width="100%" />
              <span className="game-tool-back">
                <SkButton width="100%" />
              </span>
            </div>
            <div className="game-actions">
              <span className="game-resign">
                <SkButton width="100%" />
              </span>
            </div>
          </Paper>
          <div className="game-board-column">
            {player()}
            <SkBoard />
            {player()}
          </div>
          <Paper component="aside" className="focus-panel game-sidebar">
            <div className="move-list-heading">
              <SkText width={90} />
              <SkText width={40} />
            </div>
            <div className="move-list focus-move-list" />
            <div className="game-replay-controls">
              {[0, 1, 2, 3, 4].map((key) => (
                <SkBlock key={key} width={28} height={38} />
              ))}
            </div>
            <span className="game-navigation-hint">
              <SkText width={75} />
              <SkText width={65} />
            </span>
          </Paper>
        </div>
      </SkeletonLayout>
    );
  return (
    <SkeletonLayout>
      {header && <SkFocusHeader />}
      <div
        className={`focus-layout ${kind === "study" ? "study-workspace" : kind === "drill" ? "drill-focus-layout" : "puzzle-focus-layout"}`}
      >
        <div
          className={
            kind === "study"
              ? "study-board-column"
              : kind === "drill"
                ? "drill-board"
                : "training-board-wrap"
          }
        >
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
          <SkBoard />
          <div className="focus-board-hint">
            <SkText width={230} />
          </div>
        </div>
        <Paper
          component="aside"
          className={`focus-panel ${kind === "study" ? "study-question" : kind === "drill" ? "drill-controls" : "puzzle-controls"}`}
        >
          {kind === "study" ? (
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
  source = true,
  engine = false,
  master = false,
}: {
  intro?: boolean;
  source?: boolean;
  master?: boolean;
  engine?: boolean;
} = {}) {
  const workspace = useAnalysisSize();
  return (
    <SkeletonLayout>
      <div className="analysis-workbench">
        <header className="analysis-workbench-heading">
          <div className="analysis-heading-copy">
            {master && <SkBlock width={34} height={34} />}
            <div>
              <h1>
                <SkText width={210} />
              </h1>
              {master && (
                <p>
                  <SkText width={240} />
                </p>
              )}
            </div>
          </div>
          <div className="analysis-heading-actions">
            <span className="analysis-draft-status">
              <SkText width={80} />
            </span>
            <SkButton width={100} />
            <SkBlock width={36} height={36} />
            <SkBlock width={36} height={36} />
          </div>
        </header>
        <div className="analysis-workspace" ref={workspace}>
          <section className="analysis-board-pane">
            <div className="analysis-board-grid">
              <SkBlock height="100%" />
              <SkBoard />
            </div>
          </section>
          <Paper className="analysis-console">
            <div className="analysis-console-position">
              <SkText width="65%" />
            </div>
            <section className={"analysis-engine" + (!engine ? " is-off" : "")}>
              <div className="analysis-engine-heading">
                <SkBlock width={30} height={30} />
                <div>
                  <SkText width={90} />
                  <SkText width={110} />
                </div>
                <SkBlock width={36} height={20} />
              </div>
              <div className="analysis-engine-loading" />
              <div className="analysis-principal-lines">
                {engine ? (
                  [0, 1, 2].map((i) => (
                    <div className="analysis-pv-line" key={i}>
                      <SkText width={40} />
                      <SkText width="85%" />
                    </div>
                  ))
                ) : (
                  <div className="analysis-engine-empty">
                    <SkText width="70%" />
                  </div>
                )}
              </div>
              <div className="analysis-engine-caption">
                <SkText width={155} />
              </div>
            </section>
            <div className="analysis-board-navigation">
              {[0, 1, 2, 3, 4].map((i) => (
                <SkBlock width={36} height={36} key={i} />
              ))}
              <span className="analysis-ply-count">
                <SkText width={40} />
              </span>
              <SkBlock width={36} height={36} />
            </div>
            <Tabs className="analysis-console-tabs" value={false}>
              <Tab disabled label={<SkText width={130} />} />
            </Tabs>
            <div className="analysis-console-content">
              <div className="analysis-tree-toolbar">
                <SkText width={80} />
                <SkBlock width={94} height={30} />
              </div>
              <div className="analysis-notation analysis-tree">
                {source ? (
                  <div className="analysis-main-turns">
                    {Array.from({ length: 10 }, (_, i) => (
                      <div className="analysis-turn" key={i}>
                        <div className="analysis-turn-cells">
                          <span className="analysis-turn-number">
                            <SkText width={12} />
                          </span>
                          {[0, 1].map((side) => (
                            <div className="analysis-turn-cell" key={side}>
                              <span className="analysis-tree-token">
                                <ButtonBase component="span" disabled className="analysis-tree-move">
                                  <SkText width={40} />
                                </ButtonBase>
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="analysis-empty-moves">
                    <SkBlock width={28} height={28} />
                    <SkText width="65%" />
                    <SkText width="70%" />
                    <SkButton width={180} />
                  </div>
                )}
              </div>
            </div>
            <footer className="analysis-console-footer">
              <SkText width="85%" />
            </footer>
          </Paper>
        </div>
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

export function TournamentListSkeleton({ tools = false }: { tools?: boolean }) {
  return (
    <SkeletonLayout>
      {tools && (
        <div className="tournament-list-tools">
          <SkBlock width={440} height={42} />
          <SkBlock width={190} height={42} />
        </div>
      )}
      <div className="tournament-event-list">
        {[0, 1, 2].map((i) => (
          <Paper key={i}>
            <ButtonBase component="div" disabled className="tournament-event-row">
              <div className="tournament-event-icon">
                <SkBlock width={30} height={30} />
              </div>
              <div className="tournament-event-name">
                <SkText width={90} />
                <h2>
                  <SkText width="75%" />
                </h2>
                <p>
                  <SkText width="65%" />
                </p>
              </div>
              <div className="tournament-event-facts">
                {[0, 1, 2].map((j) => (
                  <SkText width={65} key={j} />
                ))}
              </div>
              <SkBlock width={19} height={19} />
            </ButtonBase>
          </Paper>
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function TournamentDetailSkeleton() {
  return (
    <SkeletonLayout>
      <SkIntro action />
      <div className="tournament-overview">
        {[0, 1, 2, 3, 4].map((i) => (
          <SkText width={100} key={i} />
        ))}
      </div>
      <div className="tournament-layout">
        <div className="tournament-main-column">
          <section className="tournament-ranking">
            <div className="tournament-section-title">
              <h2>
                <SkText width={165} />
              </h2>
              <SkBlock width={30} height={30} />
            </div>
            <DataTable label="Ishtirokchilar yuklanmoqda">
              <Table className="tournament-crosstable" size="small">
                <TableHead>
                  <TableRow>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <TableCell key={i}>
                        <SkText width={i === 1 ? 180 : 55} />
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[0, 1, 2, 3].map((i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <SkBlock width={30} height={30} />
                      </TableCell>
                      <TableCell>
                        <SkText width="80%" />
                        <small className="tournament-player-meta">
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
          </section>
        </div>
        <aside className="tournament-side-column">
          <Paper className="tournament-seat">
            <div className="tournament-seat-heading">
              <span className="tournament-seat-icon">
                <SkBlock width={22} height={22} />
              </span>
              <div>
                <h2>
                  <SkText width={150} />
                </h2>
                <p>
                  <SkText width={150} />
                  <SkText width={120} />
                </p>
              </div>
            </div>
            <SkButton width="100%" />
          </Paper>
          <Paper className="tournament-invite">
            <h2>
              <SkText width={120} />
            </h2>
            <SkBlock width="100%" height={40} />
          </Paper>
          <Paper className="tournament-rules">
            <h2>
              <SkText width={140} />
            </h2>
            <dl>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i}>
                  <SkText width={85} />
                  <SkText width={85} />
                </div>
              ))}
            </dl>
          </Paper>
        </aside>
      </div>
    </SkeletonLayout>
  );
}

export function RaceLobbySkeleton() {
  return (
    <SkeletonLayout>
      <Paper className="race-grid-lobby">
        <div className="race-grid-lobby-heading">
          <div>
            <SkText width={150} />
            <h2>
              <SkText width={280} />
            </h2>
            <p>
              <SkText width={300} />
            </p>
          </div>
          <SkText width={60} />
        </div>
        <div className="race-grid-seats">
          {Array.from({ length: 8 }, (_, i) => (
            <div
              className={"race-grid-seat" + (i > 1 ? " is-empty" : "")}
              key={i}
            >
              <span className="race-grid-number">
                <SkText width={16} />
              </span>
              <span className="race-seat-knight">
                <SkBlock width={30} height={36} />
              </span>
              <div>
                <SkText width={120} />
                <small>
                  <SkText width={75} />
                </small>
              </div>
            </div>
          ))}
        </div>
        <div className="race-lobby-invite">
          <SkBlock width="100%" height={44} />
          <SkButton width={180} />
        </div>
        <p className="race-lobby-note">
          <SkText width={260} />
        </p>
      </Paper>
    </SkeletonLayout>
  );
}

export function RaceWorkspaceSkeleton() {
  return (
    <SkeletonLayout>
      <div className="focus-layout puzzle-focus-layout race-focus-layout">
        <div className="training-board-wrap">
          <div className="board-players focus-board-meta">
            <SkText width={110} />
            <SkText width={70} />
          </div>
          <SkBoard />
          <div className="focus-board-hint">
            <SkText width={230} />
          </div>
        </div>
        <Paper
          component="aside"
          className="focus-panel puzzle-controls race-controls"
        >
          <div className="race-clock">
            <div className="race-clock-label">
              <SkText width={140} />
              <SkText width={55} />
            </div>
            <strong>
              <SkText width={110} />
            </strong>
            <div className="race-time-track">
              <SkBlock height={4} width="100%" />
            </div>
          </div>
          <div className="race-track">
            <div className="race-track-heading">
              <SkText width={130} />
              <SkText width={65} />
            </div>
            <div className="race-position">
              <SkText width={45} />
              <SkText width={150} />
            </div>
            <div className="race-lanes">
              {[0, 1].map((i) => (
                <div className="race-lane is-preview" key={i}>
                  <div className="race-lane-label">
                    <SkText width={14} />
                    <SkText width={130} />
                    <SkText width={30} />
                  </div>
                  <div className="race-lane-road">
                    <SkBlock width={26} height={24} />
                  </div>
                </div>
              ))}
            </div>
            <div className="race-track-scale">
              <SkText width={15} />
              <SkText width={110} />
              <SkText width={15} />
            </div>
          </div>
          <div className="focus-stats">
            {[0, 1].map((i) => (
              <div key={i}>
                <strong>
                  <SkText width={24} />
                </strong>
                <span>
                  <SkText width={40} />
                </span>
              </div>
            ))}
          </div>
          <div className="focus-feedback">
            <SkText width="80%" />
          </div>
          <SkButton width="100%" />
        </Paper>
      </div>
    </SkeletonLayout>
  );
}

export function RaceWelcomeSkeleton() {
  return (
    <div className="race-welcome">
      <Paper className="race-start-card">
        <div className="race-start-copy">
          <SkText width={160} />
          <h2>
            <SkText lines={2} width="85%" />
          </h2>
          <p>
            <SkText lines={3} width="95%" />
          </p>
          <SkButton width={180} />
          <small>
            <SkText width={240} />
          </small>
        </div>
        <div className="race-start-art">
          <SkBlock width="85%" height={210} />
        </div>
      </Paper>
      <div className="race-rules">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <span className="race-rule-icon">
              <SkBlock width={24} height={24} />
            </span>
            <SkText width={20} />
            <h3>
              <SkText width={160} />
            </h3>
            <p>
              <SkText lines={2} width="90%" />
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
