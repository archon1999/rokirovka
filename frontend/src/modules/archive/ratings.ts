import { searchText } from "../../shared/text";
import type { Player, WorldRating, PlayerDetail } from "./types";

export type Discipline = "standard" | "rapid" | "blitz";
export const disciplines: { key: Discipline; title: string; icon: string }[] = [
  { key: "standard", title: "Klassik", icon: "Castle" },
  { key: "rapid", title: "Rapid", icon: "Clock3" },
  { key: "blitz", title: "Blits", icon: "Zap" },
];
export const validDiscipline = (value: string | null): Discipline =>
  disciplines.some((item) => item.key === value)
    ? (value as Discipline)
    : "standard";

export function sortPlayers(
  players: Player[],
  discipline: Discipline,
  sort: string,
) {
  return [...players].sort(
    (a, b) =>
      (sort === "name"
        ? 0
        : (b.rating?.[discipline] ?? -1) - (a.rating?.[discipline] ?? -1)) ||
      a.name.localeCompare(b.name, "uz"),
  );
}

export function filterWorldRatings(
  rows: WorldRating[],
  query: string,
  federation: string,
  expected: boolean,
) {
  const q = searchText(query);
  return rows
    .filter(
      (row) =>
        (federation === "all" || federation === row.federation) &&
        searchText(`${row.name} ${row.fide_id} ${row.federation}`).includes(q),
    )
    .sort((a, b) =>
      expected
        ? (b.expected_rating ?? -1) - (a.expected_rating ?? -1) ||
          a.rank - b.rank
        : a.rank - b.rank,
    );
}

export function ratingHistory(
  history: PlayerDetail["history"],
  discipline: Discipline,
  months: number,
) {
  const ordered = [...history].sort((a, b) => a.period.localeCompare(b.period));
  const last = ordered.at(-1);
  if (!last) return [];
  const monthIndex = (period: string) =>
    Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7));
  const cutoff = monthIndex(last.period) - months + 1;
  return ordered.filter(
    (row) =>
      row[discipline] !== null && (!months || monthIndex(row.period) >= cutoff),
  );
}

export const ratingNumber = (value: number | null | undefined) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        useGrouping: false,
        maximumFractionDigits: 2,
      }).format(value);
const months = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];
export const ratingPeriod = (period: string) =>
  `${period.slice(0, 4)}-yil ${months[Number(period.slice(5, 7)) - 1]}`;
export function checkedLabel(value: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Tashkent",
    })
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.day} ${months[Number(parts.month) - 1]}, ${parts.hour}:${parts.minute}`;
}
