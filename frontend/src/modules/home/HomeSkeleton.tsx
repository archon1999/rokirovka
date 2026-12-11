import { Button, Paper } from "@mui/material";
import {
  SkeletonLayout,
  SkBlock,
  SkBoard,
  SkButton,
  SkSectionTitle,
  SkText,
  SkCopy,
  SkIntro,
} from "../../shared/LoadingSkeleton";
import { GuideCardsSkeleton } from "../guides/GuideSkeletons";
import { MasterRowsSkeleton } from "../archive/ArchiveSkeletons";
import { PlanSkeleton } from "../dashboard/DashboardSkeleton";
import "./championship-banner.css";

export function ChampionshipBannerSkeleton() {
  return (
    <div className="championship-banner championship-banner-loading" aria-hidden="true">
      <div className="championship-banner-copy">
        <p className="championship-banner-date">
          <SkBlock width={16} height={16} />
          <span><SkCopy>Jeneva · 10-dekabr 2026</SkCopy></span>
        </p>
        <h2>
          <span><SkCopy>Javohir Sindarov</SkCopy></span>{" "}
          <span className="championship-banner-title"><SkCopy>jahon chempioni</SkCopy></span>
        </h2>
        <p className="championship-banner-score">
          <strong><SkCopy>7,5–5,5</SkCopy></strong>
          <span><SkCopy>Gukesh Dommarajuga qarshi</SkCopy></span>
        </p>
      </div>
      <div className="championship-banner-portrait">
        <SkBlock className="player-photo" sizeFromClass />
      </div>
      <div className="championship-banner-actions">
        <Button disabled>
          <SkBlock width={16} height={16} />
          <span><SkCopy>13-partiyani ko‘rish</SkCopy></span>
        </Button>
        <Button disabled>
          <span><SkCopy>Natijalar</SkCopy></span>
          <SkBlock width={15} height={15} />
        </Button>
      </div>
    </div>
  );
}

export function HomeStagesSkeleton() {
  return (
    <SkeletonLayout>
      {Array.from({ length: 6 }, (_, i) => (
        <div className="home-stage-row" key={i}>
          <span className="home-stage-number">
            <SkText width={25} />
          </span>
          <div className="sk-fill">
            <h3>
              <SkText width="60%" />
            </h3>
            <span>
              <SkText width={130} />
            </span>
          </div>
          <SkBlock width={17} height={17} />
        </div>
      ))}
    </SkeletonLayout>
  );
}

export function HomePlayersSkeleton() {
  return (
    <SkeletonLayout>
      {[0, 1, 2].map((i) => (
        <div className="sk-home-player" key={i}>
          <SkBlock className="player-photo" width={40} height={48} />
          <div className="sk-fill">
            <strong>
              <SkText width="85%" />
            </strong>
            <span>
              <SkText width="65%" />
            </span>
          </div>
          <div>
            <strong>
              <SkText width={55} />
            </strong>
            <span>
              <SkText width={65} />
            </span>
          </div>
          <SkBlock width={16} height={16} />
        </div>
      ))}
    </SkeletonLayout>
  );
}

export function HomeSkeleton({ member = false }: { member?: boolean }) {
  return (
    <SkeletonLayout>
      <ChampionshipBannerSkeleton />
      {member ? (
        <>
          <SkIntro
            action
            title="Bugungi mashg‘ulot"
            description=""
          />
          <PlanSkeleton />
        </>
      ) : (
        <section className="home-hero">
          <div className="hero-copy">
            <h1>
              <SkCopy>Shaxmatni o‘zbekcha o‘rganing.</SkCopy>
            </h1>
            <p>
              <SkCopy>O‘zbekcha darslar, shaxmat masalalari va partiya tahlili.</SkCopy>
            </p>
            <div className="hero-buttons">
              <SkButton width={180} />
              <SkButton width={130} />
            </div>
            <div className="hero-quiet-link">
              <SkText width={140} />
            </div>
          </div>
          <div className="hero-art">
            <Paper className="hero-board-shell">
              <div className="hero-board-title">
                <SkText width={90} />
                <SkText width={110} />
              </div>
              <SkBoard />
              <div className="hero-board-note">
                <SkText width="75%" />
                <SkBlock width={34} height={34} />
              </div>
            </Paper>
          </div>
        </section>
      )}
      <section className="home-section home-journey">
        <SkSectionTitle />
        <div className="home-study-layout">
          <Paper className="home-lesson-pick">
            <span className="home-lesson-label">
              <SkText width={150} />
            </span>
            <h3>
              <SkText width="80%" />
            </h3>
            <p>
              <SkText lines={3} width="85%" />
            </p>
            <span className="home-lesson-meta">
              <SkText width={170} />
            </span>
            <SkButton width="100%" />
          </Paper>
          <div className="home-stage-list">
            <HomeStagesSkeleton />
          </div>
        </div>
      </section>
      <section className="home-section">
        <SkSectionTitle />
        <div className="home-training-grid">
          {[0, 1, 2].map((i) => (
            <Paper className="home-training-card" key={i}>
              <span className="home-training-illustration"><SkBlock width="100%" height="100%" /></span>
              <div className="home-training-top">
                <SkBlock width={44} height={44} />
                <SkText width={90} />
              </div>
              <h3>
                <SkText width="70%" />
              </h3>
              <p>
                <SkText lines={2} width="85%" />
              </p>
              <span className="training-card-link">
                <SkText width={100} />
              </span>
            </Paper>
          ))}
        </div>
        <Paper className="home-race-strip">
          <span>
            <SkBlock width={22} height={22} />
          </span>
          <div>
            <strong>
              <SkText width={120} />
            </strong>
            <span>
              <SkText width={230} />
            </span>
          </div>
          <SkBlock width={20} height={20} />
        </Paper>
      </section>
      <section className="home-section">
        <SkSectionTitle />
        <GuideCardsSkeleton className="home-guide-grid" count={3} />
      </section>
      <section className="home-uzbek-section">
        <div className="home-uzbek-copy">
          <span className="hero-kicker">
            <SkText width={180} />
          </span>
          <h2>
            <SkText width="85%" mobileLines={2} />
          </h2>
          <p>
            <SkText lines={3} width="85%" />
          </p>
          <SkButton width={170} />
        </div>
        <Paper className="home-players">
          <div className="home-players-heading">
            <SkText width={140} />
            <SkText width={100} />
          </div>
          <HomePlayersSkeleton />
          <span className="home-players-source">
            <SkText width="90%" />
          </span>
        </Paper>
      </section>
      <section className="home-section">
        <SkSectionTitle />
        <MasterRowsSkeleton />
      </section>
    </SkeletonLayout>
  );
}
