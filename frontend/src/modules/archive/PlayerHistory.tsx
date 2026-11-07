import {
  Paper,
  ButtonBase,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Popper,
  ClickAwayListener,
} from "@mui/material";
import { useId, useRef, useState } from "react";
import { DataTable } from "../../shared/DataTable";
import { Icon } from "../../shared/Icon";
import { Disclosure } from "../../shared/Disclosure";
import {
  disciplines,
  ratingHistory,
  ratingNumber,
  ratingPeriod,
  type Discipline,
} from "./ratings";
import type { PlayerDetail } from "./types";

export function PlayerHistory({
  player,
  discipline,
}: {
  player: PlayerDetail;
  discipline: Discipline;
}) {
  const [months, setMonths] = useState(12);
  const [focusedPeriod, setFocusedPeriod] = useState<string | null>(null);
  const [activePeriod, setActivePeriod] = useState<string | null>(null);
  const pointRefs = useRef(new Map<string, HTMLButtonElement>());
  const popoverId = useId();
  const values = ratingHistory(player.history, discipline, months);
  const history = ratingHistory(player.history, discipline, 0);
  if (!values.length)
    return (
      <p className="muted">
        Bu yo‘nalish uchun reyting tarixi hali kiritilmagan.
      </p>
    );
  const ratings = values.map((row) => row[discipline]!);
  const min = Math.floor((Math.min(...ratings) - 15) / 10) * 10;
  const max = Math.ceil((Math.max(...ratings) + 15) / 10) * 10;
  const monthIndex = (period: string) =>
    Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7));
  const firstMonth = monthIndex(values[0].period);
  const lastMonth = monthIndex(values.at(-1)!.period);
  const x = (period: string) =>
    30 +
    ((monthIndex(period) - firstMonth) / Math.max(1, lastMonth - firstMonth)) *
      740;
  const y = (rating: number) => 175 - ((rating - min) / (max - min)) * 140;
  const latest = values.at(-1)!;
  const focused = values.some((row) => row.period === focusedPeriod)
    ? focusedPeriod
    : latest.period;
  const selectedDiscipline = disciplines.find(
    (item) => item.key === discipline,
  )!;
  const change = ratings.at(-1)! - ratings[0];
  const active = values.find((row) => row.period === activePeriod);
  const previous =
    history[history.findIndex((row) => row.period === activePeriod) - 1];
  const delta =
    active && previous ? active[discipline]! - previous[discipline]! : null;
  return (
    <Paper component="section" className="panel rating-history-panel">
      <div className="rating-chart-heading">
        <h2 className="rating-heading">
          <Icon name="Activity" size={20} /> Reyting tarixi
        </h2>
        <div className="segmented-control" aria-label="Reyting tarixi davri">
          {[
            { value: 6, label: "6 oy" },
            { value: 12, label: "1 yil" },
            { value: 0, label: "Barchasi" },
          ].map((range) => (
            <ButtonBase
              key={range.value}
              type="button"
              aria-pressed={months === range.value}
              onClick={() => {
                setMonths(range.value);
                setFocusedPeriod(null);
                setActivePeriod(null);
              }}
            >
              {range.label}
            </ButtonBase>
          ))}
        </div>
      </div>
      <div className="rating-chart-summary">
        <div>
          <strong>{latest[discipline]}</strong>
          <span className="rating-stat-label">
            <Icon name="CalendarDays" size={13} />
            {ratingPeriod(latest.period)}
          </span>
        </div>
        <div>
          <span className="rating-stat-label">
            <Icon
              name={
                change > 0
                  ? "TrendingUp"
                  : change < 0
                    ? "TrendingDown"
                    : "MoveHorizontal"
              }
              size={14}
            />{" "}
            Davr boshiga nisbatan
          </span>
          <b className={change > 0 ? "positive" : change < 0 ? "negative" : ""}>
            {change > 0 ? "+" : ""}
            {change}
          </b>
        </div>
        <div>
          <span className="rating-stat-label">
            <Icon name="Trophy" size={14} /> Davrdagi eng yuqori
          </span>
          <b>{Math.max(...ratings)}</b>
        </div>
      </div>
      <ClickAwayListener onClickAway={() => setActivePeriod(null)}>
        <div className="rating-chart">
          <div className="rating-chart-plot">
            <div className="rating-axis">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{ top: ((35 + i * 70) / 190) * 100 + "%" }}
                >
                  {Math.round(max - (i * (max - min)) / 2)}
                </span>
              ))}
            </div>
            <svg
              viewBox="0 0 800 190"
              preserveAspectRatio="none"
              role="img"
              aria-label={`${player.name}: ${ratingPeriod(values[0].period)} — ${ratingPeriod(values.at(-1)!.period)}. ${ratings[0]} dan ${ratings.at(-1)} gacha.`}
            >
              <path
                d="M30 35H770M30 105H770M30 175H770"
                fill="none"
                stroke="var(--line)"
                strokeDasharray="4 5"
              />
              <polyline
                points={values
                  .map((row) => `${x(row.period)},${y(row[discipline]!)}`)
                  .join(" ")}
                fill="none"
                stroke="var(--green)"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
            </svg>
            <div
              className="rating-chart-points"
              role="group"
              aria-label="Oylik reyting nuqtalari"
            >
              {values.map((row, index) => (
                <ButtonBase
                  key={row.period}
                  className="rating-chart-point"
                  type="button"
                  disableRipple
                  tabIndex={row.period === focused ? 0 : -1}
                  aria-label={`${ratingPeriod(row.period)}: ${row[discipline]}, ${selectedDiscipline.title}`}
                  aria-describedby={
                    active?.period === row.period ? popoverId : undefined
                  }
                  style={{
                    left: `${x(row.period) / 8}%`,
                    top: `${y(row[discipline]!) / 1.9}%`,
                    width: `min(28px, ${92.5 / Math.max(1, lastMonth - firstMonth)}%)`,
                  }}
                  ref={(element) => {
                    if (element) pointRefs.current.set(row.period, element);
                    else pointRefs.current.delete(row.period);
                  }}
                  onFocus={() => {
                    setFocusedPeriod(row.period);
                    setActivePeriod(row.period);
                  }}
                  onBlur={() =>
                    setActivePeriod((current) =>
                      current === row.period ? null : current,
                    )
                  }
                  onMouseEnter={() => setActivePeriod(row.period)}
                  onMouseLeave={(event) => {
                    if (document.activeElement !== event.currentTarget)
                      setActivePeriod((current) =>
                        current === row.period ? null : current,
                      );
                  }}
                  onClick={() => setActivePeriod(row.period)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setActivePeriod(null);
                      return;
                    }
                    const next =
                      event.key === "ArrowLeft"
                        ? Math.max(0, index - 1)
                        : event.key === "ArrowRight"
                          ? Math.min(values.length - 1, index + 1)
                          : event.key === "Home"
                            ? 0
                            : event.key === "End"
                              ? values.length - 1
                              : null;
                    if (next !== null) {
                      event.preventDefault();
                      pointRefs.current.get(values[next].period)?.focus();
                    }
                  }}
                >
                  <span />
                </ButtonBase>
              ))}
            </div>
          </div>
          <Popper
            role="presentation"
            open={!!active}
            anchorEl={active ? pointRefs.current.get(active.period) : null}
            placement="top"
            modifiers={[
              { name: "offset", options: { offset: [0, 10] } },
              { name: "preventOverflow", options: { padding: 12 } },
            ]}
            sx={{ zIndex: 1500, pointerEvents: "none" }}
          >
            {active && (
              <Paper
                className="rating-point-tooltip"
                role="tooltip"
                id={popoverId}
              >
                <div className="rating-point-content">
                  <span className="rating-point-month">
                    <Icon name="CalendarDays" size={14} />
                    {ratingPeriod(active.period)}
                  </span>
                  <div className="rating-point-value">
                    <Icon name={selectedDiscipline.icon} size={21} />
                    <strong>{active[discipline]}</strong>
                    <span>{selectedDiscipline.title}</span>
                  </div>
                  {delta === null ? (
                    <small>Tarixdagi birinchi qayd</small>
                  ) : (
                    <div
                      className={
                        delta > 0 ? "positive" : delta < 0 ? "negative" : ""
                      }
                    >
                      <Icon
                        name={
                          delta > 0
                            ? "TrendingUp"
                            : delta < 0
                              ? "TrendingDown"
                              : "MoveHorizontal"
                        }
                        size={15}
                      />
                      <b>
                        {delta > 0 ? "+" : ""}
                        {delta}
                      </b>
                      <small>oldingi qaydga nisbatan</small>
                    </div>
                  )}
                </div>
              </Paper>
            )}
          </Popper>
          <div className="rating-chart-dates">
            <span>{values[0].period.slice(0, 7)}</span>
            <span>{values.at(-1)!.period.slice(0, 7)}</span>
          </div>
        </div>
      </ClickAwayListener>
      <Disclosure className="rating-details" title="Oylik qiymatlar va FIDE manbalari">
        <DataTable
          label={player.name + " oylik FIDE reytinglari"}
          panel={false}
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Davr</TableCell>
                <TableCell>Klassik</TableCell>
                <TableCell>Rapid</TableCell>
                <TableCell>Blits</TableCell>
                <TableCell>Manba</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {[...values].reverse().map((row) => (
                <TableRow key={row.period}>
                  <TableCell>{row.period.slice(0, 7)}</TableCell>
                  <TableCell>{ratingNumber(row.standard)}</TableCell>
                  <TableCell>{ratingNumber(row.rapid)}</TableCell>
                  <TableCell>{ratingNumber(row.blitz)}</TableCell>
                  <TableCell>
                    <a href={row.source_url} target="_blank" rel="noreferrer">
                      FIDE ↗
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTable>
      </Disclosure>
    </Paper>
  );
}
