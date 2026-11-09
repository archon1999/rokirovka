import {
  ButtonBase,
  InputAdornment,
  MenuItem,
  Paper,
  TextField,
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
  SkCopy,
  SkIntro,
  SkSectionTitle,
  SkText,
} from "../../shared/LoadingSkeleton";
import { DataTable } from "../../shared/DataTable";

export function WorldTournamentsSkeleton() {
  return (
    <SkeletonLayout>
      <div className="world-calendar-sections">
        <div className="world-calendar-tools">
          <SkBlock height={44} />
          <SkBlock width={126} height={24} />
        </div>
        {[0, 1, 2].map((section) => (
          <div key={section}>
            <div className="world-calendar-section-heading"><SkBlock width={190} height={26} /></div>
            <Paper className="world-calendar">
              {[0, 1].map((row) => (
                <div key={row} className="world-calendar-skeleton-row">
                  <SkText width={165} />
                  <div><SkText width="72%" /><SkText width="45%" /></div>
                  <SkBlock width={18} height={18} />
                </div>
              ))}
            </Paper>
          </div>
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function PlayerCardsSkeleton() {
  return (
    <SkeletonLayout>
      <div className="players-grid">
        {Array.from({ length: 9 }, (_, i) => (
          <Paper className="player-entry" key={i}>
            <SkBlock className="player-photo" width={76} height={90} />
            <div className="player-entry-info sk-fill">
              <span>
                <SkText width={90} />
              </span>
              <h3>
                <SkText width="80%" />
              </h3>
              <div className="player-card-ratings">
                {[0, 1, 2].map((j) => (
                  <div key={j}>
                    <small>
                      <SkText width={45} />
                    </small>
                    <strong>
                      <SkText width={50} />
                    </strong>
                  </div>
                ))}
              </div>
            </div>
            <SkBlock width={16} height={16} />
          </Paper>
        ))}
      </div>
    </SkeletonLayout>
  );
}

export function SeasonsSkeleton() {
  return (
    <SkeletonLayout>
      {[0, 1].map((i) => (
        <div className="archive-season" key={i}>
          <div className="season-year">
            <strong>
              <SkText width={90} />
            </strong>
            <span>
              <SkText width={70} />
            </span>
          </div>
          <div className="event-list">
            {[0, 1].map((j) => (
              <Paper className="event-card" key={j}>
                <div className="event-date">
                  <SkText width={35} />
                  <SkText width={65} />
                </div>
                <div className="event-body sk-fill">
                  <SkBlock width={90} height={26} />
                  <h3>
                    <SkText width="75%" />
                  </h3>
                  <p>
                    <SkText lines={2} width="85%" />
                  </p>
                  <SkText width={160} />
                </div>
                <SkBlock width={18} height={18} />
              </Paper>
            ))}
          </div>
        </div>
      ))}
    </SkeletonLayout>
  );
}

export function PlayerSkeleton() {
  return (
    <SkeletonLayout>
      <SkBack />
      <section className="player-profile">
        <figure className="player-portrait">
          <SkBlock className="player-photo" sizeFromClass />
          <figcaption className="player-photo-credits">
            <SkBlock width={32} height={32} />
            <SkBlock width={32} height={32} />
          </figcaption>
        </figure>
        <div className="player-biography">
          <span className="player-kicker">
            <SkText width={160} />
          </span>
          <h1>
            <SkText width="85%" />
          </h1>
          <p>
            <SkText lines={3} mobileLines={4} width="85%" />
          </p>
          <dl className="player-facts">
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <dt>
                  <SkText width={90} />
                </dt>
                <dd>
                  <SkText width={130} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="profile-actions">
            <SkButton width={110} />
            <SkButton width={184} />
          </div>
        </div>
      </section>
      <div className="player-detail-layout">
        <div className="player-detail-main">
          <div className="profile-ratings-label">
            <h2>
              <SkText width={200} />
            </h2>
            <SkText width={100} />
          </div>
          <div className="profile-rating-tabs">
            {[0, 1, 2].map((i) => (
              <ButtonBase disabled className="sk-rating-tab" key={i}>
                <span className="rating-discipline-label">
                  <SkBlock width={17} height={17} />
                  <SkText width={55} />
                </span>
                <strong>
                  <SkText width={90} />
                </strong>
                <small>
                  <SkText width={80} />
                </small>
              </ButtonBase>
            ))}
          </div>
          <Paper className="sk-history">
            <SkText width="45%" />
            <SkBlock height={220} />
          </Paper>
          <section className="home-section">
            <SkSectionTitle />
            {[0, 1, 2].map((i) => (
              <div className="sk-profile-highlight" key={i}>
                <SkText width={55} />
                <div className="sk-fill">
                  <h3>
                    <SkText width="70%" />
                  </h3>
                  <p>
                    <SkText lines={2} width="85%" />
                  </p>
                </div>
              </div>
            ))}
          </section>
        </div>
        <aside className="player-links-sidebar">
          <Paper className="panel player-accounts">
            <h2>
              <SkText width="70%" />
            </h2>
            <p>
              <SkText lines={2} width="85%" />
            </p>
            {[0, 1, 2].map((i) => (
              <div className="player-account" key={i}>
                <SkBlock width={34} height={34} />
                <span className="sk-fill">
                  <strong>
                    <SkText width="60%" />
                  </strong>
                  <small>
                    <SkText width="80%" />
                  </small>
                </span>
              </div>
            ))}
          </Paper>
          <section className="profile-learning-note">
            <SkBlock width={21} height={21} />
            <h2>
              <SkText width="85%" />
            </h2>
            <p>
              <SkText lines={4} width="80%" />
            </p>
          </section>
        </aside>
      </div>
    </SkeletonLayout>
  );
}

export function EventSkeleton() {
  return (
    <SkeletonLayout>
      <SkBack />
      <SkIntro
        action
        titleLines={2}
        descriptionLines={3}
        mobileDescriptionLines={4}
      />
      <div className="event-facts">
        {[0, 1, 2].map((i) => (
          <SkText width={180} key={i} />
        ))}
      </div>
      <SkSectionTitle />
      <div className="sk-event-desktop">
        <DataTable label="Natijalar yuklanmoqda">
          <Table className="results-table">
            <TableHead>
              <TableRow>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <TableCell key={i}>
                    <SkText width={i === 1 ? 180 : 70} />
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {[0, 1, 2].map((i) => (
                <TableRow key={i}>
                  {[0, 1, 2, 3, 4, 5].map((j) => (
                    <TableCell key={j}>
                      <SkText width={j === 1 ? 190 : 60} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTable>
      </div>
      <Paper component="ol" className="event-mobile-results sk-event-mobile">
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <div className="event-mobile-player">
              <SkBlock width={30} height={30} />
              <strong>
                <SkText width={180} />
              </strong>
              <SkBlock width={16} height={16} />
            </div>
            <div className="event-mobile-facts">
              <SkText width={120} />
              <SkText width={70} />
            </div>
          </li>
        ))}
      </Paper>
      <section className="home-section">
        <SkSectionTitle />
        <MasterRowsSkeleton count={2} />
      </section>
    </SkeletonLayout>
  );
}

export function MasterRowsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <SkeletonLayout>
      <Paper className="panel">
        {Array.from({ length: count }, (_, i) => (
          <div className="master-game-row" key={i}>
            <span className="master-game-piece">
              <SkBlock width={32} height={32} />
            </span>
            <div className="sk-fill">
              <strong>
                <SkText width="65%" />
              </strong>
              <small>
                <SkText width="80%" />
              </small>
            </div>
            <SkBlock width={60} height={28} />
            <SkBlock width={17} height={17} />
          </div>
        ))}
      </Paper>
    </SkeletonLayout>
  );
}

export function RatingsControlsSkeleton() {
  return (
    <>
      <div className="ratings-controls">
        {[["Klassik", "Rapid", "Blits"], ["Ochiq", "Ayollar"]].map((labels, i) => (
          <div className="segmented-control" key={i}>
            {labels.map((label) => <ButtonBase disabled key={label}><SkCopy>{label}</SkCopy></ButtonBase>)}
          </div>
        ))}
      </div>
      <div className="ratings-toolbar">
        <TextField disabled type="search" label="Ism yoki FIDE ID"
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SkBlock width={18} height={18} /></InputAdornment> } }} />
        <TextField disabled select label="Federatsiya" value="all">
          <MenuItem value="all"><SkCopy>Barcha davlatlar</SkCopy></MenuItem>
        </TextField>
        <div className="segmented-control rating-view">
          {["Kutilayotgan", "Rasmiy oylik"].map((label) => <ButtonBase disabled key={label}><SkCopy>{label}</SkCopy></ButtonBase>)}
        </div>
      </div>
    </>
  );
}

export function RatingsTableSkeleton({
  expected = true,
}: {
  expected?: boolean;
}) {
  return (
    <SkeletonLayout>
      <DataTable panel={false} label="Reytinglar yuklanmoqda">
        <Table className="world-ratings-table">
          <TableHead>
            <TableRow>
              <TableCell className="rating-rank">
                <SkText width={30} />
              </TableCell>
              <TableCell>
                <SkText width={120} />
              </TableCell>
              <TableCell>
                <SkText width={50} />
              </TableCell>
              <TableCell>
                <SkText width={85} />
              </TableCell>
              {expected && (
                <>
                  <TableCell>
                    <SkText width={65} />
                  </TableCell>
                  <TableCell>
                    <SkText width={50} />
                  </TableCell>
                </>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {Array.from({ length: 25 }, (_, i) => (
              <TableRow key={i}>
                <TableCell className="rating-rank">
                  <SkText width={20} />
                </TableCell>
                <TableCell>
                  <div className="rating-player-name">
                    <div className="sk-fill">
                      <SkText width={i % 2 ? "65%" : "80%"} />
                      <small>
                        <SkText width={120} />
                      </small>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <SkText width={40} />
                </TableCell>
                <TableCell className="rating-value">
                  <SkText width={50} />
                  {expected && (
                    <small className="rating-mobile-baseline">
                      <SkText width={65} />
                    </small>
                  )}
                </TableCell>
                {expected && (
                  <>
                    <TableCell className="rating-change">
                      <SkText width={35} />
                    </TableCell>
                    <TableCell className="rating-baseline">
                      <SkText width={45} />
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTable>
      <div className="rating-pagination">
        <SkText width={120} />
        <SkBlock width={190} height={32} />
      </div>
    </SkeletonLayout>
  );
}

export function MasterGamesSkeleton({ series = false }: { series?: boolean }) {
  return (
    <SkeletonLayout>
      <section className="master-collections">
        <div className="master-collections-heading">
          <SkText width={150} />
          <SkText width={70} />
        </div>
        <div className="master-collection-options">
          {[0, 1, 2, 3].map((i) => (
            <ButtonBase disabled className="master-collection-choice" key={i}>
              <SkBlock width={19} height={19} />
              <span className="master-collection-copy">
                <strong>
                  <SkText lines={2} width="80%" />
                </strong>
                <small>
                  <SkText width={70} />
                </small>
              </span>
              <SkBlock width={16} height={16} />
            </ButtonBase>
          ))}
        </div>
      </section>
      {!series && (
        <section className="master-feature">
          <div className="master-feature-board">
            <SkBoard />
            <span>
              <SkText width={180} />
            </span>
          </div>
          <div className="master-feature-copy">
            <span>
              <SkText width={150} />
            </span>
            <h2>
              <SkText width="85%" mobileLines={3} />
            </h2>
            <p>
              <SkText lines={3} mobileLines={4} width="85%" />
            </p>
            <div>
              <SkButton />
              <SkText width={150} />
            </div>
          </div>
        </section>
      )}
      <div className="master-catalog-heading">
        <SkBlock width={300} height={40} />
        <SkText width={100} />
      </div>
      <div className="master-filters">
        {[0, 1, 2, 3, 4].map((i) => (
          <SkBlock height={42} key={i} />
        ))}
      </div>
      <p className="master-results-caption">
        <SkText width={240} />
      </p>
      <div className="master-game-grid">
        {Array.from({ length: 8 }, (_, i) => (
          <Paper className="master-game-card" key={i}>
            <div className="master-card-meta">
              <SkText width={45} />
              <SkText width={110} />
              <SkBlock width={60} height={24} />
            </div>
            <h2>
              <SkText width="85%" mobileLines={2} />
            </h2>
            <div className="master-card-players">
              <SkText width="40%" />
              <SkText width="40%" />
            </div>
            <p className="master-card-event">
              <SkText width="80%" />
            </p>
            <p className="master-card-summary">
              <SkText lines={3} mobileLines={5} width="85%" />
            </p>
            {i === 0 && (
              <p className="master-card-media">
                <SkText lines={2} mobileLines={3} width="85%" />
              </p>
            )}
            <div className="master-card-topics">
              <SkText width={110} />
              <SkText width={90} />
            </div>
            <div className="master-card-actions">
              <SkButton width={145} />
              <SkText width={120} />
              <SkText width={60} />
            </div>
          </Paper>
        ))}
      </div>
    </SkeletonLayout>
  );
}
