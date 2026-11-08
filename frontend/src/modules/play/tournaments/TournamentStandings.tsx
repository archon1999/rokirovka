import { Link } from "react-router";
import {
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import { Icon } from "../../../shared/Icon";
import { DataTable } from "../../../shared/DataTable";
import type { Tournament, RoundResult } from "./types";
import { pointsText } from "./types";

function RoundScore({
  cell,
  opponent,
  round,
}: {
  cell: RoundResult | null;
  opponent: string;
  round: number;
}) {
  if (!cell) return <span className="tournament-round-missing">—</span>;
  if (cell.bye)
    return (
      <Tooltip title="Raqibsiz tur · 1 ochko">
        <span className="tournament-round-result is-bye" tabIndex={0}>
          1<small>R</small>
        </span>
      </Tooltip>
    );
  const live = cell.status === "active";
  const description =
    cell.points !== null
      ? `${pointsText(cell.points)} ochko`
      : live
        ? "partiya davom etmoqda"
        : "bekor qilingan";
  return (
    <Tooltip
      title={`${opponent} · ${cell.color === "white" ? "oq" : "qora"} · ${description}`}
    >
      <Link
        className={
          "tournament-round-result " +
          (cell.points === 1 ? "is-win" : cell.points === 0 ? "is-loss" : "")
        }
        to={`/play/${cell.game_id}`}
        aria-label={`${round}-tur: ${opponent}, ${description}`}
      >
        <span className={cell.color === "white" ? "white-dot" : "black-dot"} />
        {cell.points !== null ? (
          pointsText(cell.points)
        ) : live ? (
          <Icon name="Swords" size={13} />
        ) : (
          "—"
        )}
      </Link>
    </Tooltip>
  );
}

export function TournamentStandings({
  tournament,
  userId,
}: {
  tournament: Tournament;
  userId?: number;
}) {
  const names = new Map(
    tournament.standings.map((row) => [row.user_id, row.name]),
  );
  return (
    <section className="tournament-ranking">
      <div className="tournament-section-title">
        <h2>Turnir jadvali</h2>
        {tournament.standings.some((row) => row.user_id === userId) && (
          <Tooltip title="Jadvaldagi o‘rnim">
            <IconButton
              aria-label="Jadvaldagi o‘rnimni ko‘rsatish"
              onClick={() => {
                const row = document.getElementById(`tournament-player-${userId}`);
                row?.focus({ preventScroll: true });
                row?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
              }}
            >
              <Icon name="Focus" size={18} />
            </IconButton>
          </Tooltip>
        )}
      </div>
      <DataTable label="Turnir ishtirokchilari va tur natijalari">
        <Table className="tournament-crosstable" size="small">
          <TableHead>
            <TableRow>
              <TableCell>
                {tournament.status === "registration" ? "№" : "O‘rin"}
              </TableCell>
              <TableCell>Shaxmatchi</TableCell>
              <TableCell align="center">Ochko</TableCell>
              {Array.from({ length: tournament.current_round }, (_, index) => (
                <TableCell align="center" key={index}>
                  {index + 1}
                </TableCell>
              ))}
              <TableCell align="center">
                <Tooltip title="Raqiblar to‘plagan jami ochko. Ochko teng bo‘lganda hisoblanadi.">
                  <span tabIndex={0}>
                    Buxgolts <Icon name="CircleHelp" size={12} />
                  </span>
                </Tooltip>
              </TableCell>
              <TableCell align="center">G‘alaba</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tournament.standings.map((row, index) => (
              <TableRow
                id={`tournament-player-${row.user_id}`}
                tabIndex={row.user_id === userId ? -1 : undefined}
                key={row.user_id}
                className={row.user_id === userId ? "is-own" : ""}
              >
                <TableCell>
                  <span className={`tournament-rank place-${row.rank}`}>
                    {tournament.status === "registration" ? (
                      index + 1
                    ) : row.rank === 1 && tournament.status === "finished" ? (
                      <Icon name="Crown" size={16} />
                    ) : (
                      row.rank
                    )}
                  </span>
                </TableCell>
                <TableCell>
                  <strong>
                    {row.name}
                    {row.user_id === userId && <small>siz</small>}
                  </strong>
                  <span className="tournament-player-meta">
                    {row.rating}
                    {row.withdrawn
                      ? " · tanaffusda"
                      : row.joined_round > 1
                        ? ` · ${row.joined_round}-turdan`
                        : ""}
                  </span>
                </TableCell>
                <TableCell align="center">
                  <b>{pointsText(row.points)}</b>
                </TableCell>
                {row.round_results.map((cell, index) => (
                  <TableCell key={index} align="center">
                    <RoundScore
                      cell={cell}
                      opponent={names.get(cell?.opponent_id || 0) || "Raqib"}
                      round={index + 1}
                    />
                  </TableCell>
                ))}
                <TableCell align="center">{pointsText(row.buchholz)}</TableCell>
                <TableCell align="center">{row.wins}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTable>
      {!tournament.standings.length && (
        <p className="tournament-empty-copy">
          Hozircha ishtirokchi yo‘q. Taklif havolasini ulashing.
        </p>
      )}
    </section>
  );
}
