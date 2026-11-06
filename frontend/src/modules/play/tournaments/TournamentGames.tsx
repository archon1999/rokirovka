import { useState } from "react";
import { Link } from "react-router";
import { Button, ButtonBase, Paper, Tab, Tabs } from "@mui/material";
import { MiniBoard } from "../../../shared/MiniBoard";
import { Icon } from "../../../shared/Icon";
import type { Tournament } from "./types";

export function TournamentGames({ tournament }: { tournament: Tournament }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const selected =
    chosen && chosen <= tournament.current_round
      ? chosen
      : tournament.current_round;
  const games = tournament.games.filter((game) => game.round === selected);
  const byes = tournament.standings.filter(
    (row) => row.round_results[selected - 1]?.bye,
  );
  if (!tournament.current_round) return null;
  return (
    <section className="tournament-games">
      <div className="tournament-section-title">
        <h2>Tur partiyalari</h2>
        <span>
          {games.filter((game) => game.status === "finished").length} /{" "}
          {games.length} yakunlangan
        </span>
      </div>
      <Tabs
        value={selected}
        onChange={(_, value) => {
          setChosen(value);
          setExpanded(false);
        }}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        aria-label="Turnir turlari"
      >
        {Array.from({ length: tournament.current_round }, (_, index) => (
          <Tab key={index} value={index + 1} label={`${index + 1}-tur`} />
        ))}
      </Tabs>
      <div className="tournament-board-grid">
        {games.slice(0, expanded ? undefined : 6).map((game, index) => (
          <Paper key={game.id} className="tournament-board-card">
            <ButtonBase
              component={Link}
              to={`/play/${game.id}`}
              aria-label={`${game.white} — ${game.black}, ${selected}-tur partiyasini ${game.status === "active" ? "kuzatish" : "ochish"}`}
            >
              <div className="tournament-board-heading">
                <span>{index + 1}-doska</span>
                <strong className={game.status === "active" ? "is-live" : ""}>
                  {game.status === "active"
                    ? "Jonli"
                    : game.result === "*"
                      ? "Bekor qilingan"
                      : game.result.replace("1/2-1/2", "½–½")}
                </strong>
              </div>
              <MiniBoard fen={game.fen} />
              <div className="tournament-board-player">
                <span className="white-dot" />
                <strong>{game.white}</strong>
              </div>
              <div className="tournament-board-player">
                <span className="black-dot" />
                <strong>{game.black}</strong>
              </div>
            </ButtonBase>
          </Paper>
        ))}
      </div>
      {games.length > 6 && (
        <Button onClick={() => setExpanded((value) => !value)} fullWidth>
          {expanded ? "Kamroq ko‘rsatish" : `Barcha ${games.length} ta doska`}
          <Icon name={expanded ? "ChevronUp" : "ChevronDown"} size={16} />
        </Button>
      )}
      {byes.map((row) => (
        <div className="tournament-bye-row" key={row.user_id}>
          <Icon name="Pause" size={17} />
          <strong>{row.name}</strong>
          <span>Raqibsiz tur · 1 ochko</span>
        </div>
      ))}
    </section>
  );
}
