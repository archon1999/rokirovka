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

export function uzbekDate(value: string, withYear = true) {
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00" : value,
  );
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getDate()}-${months[date.getMonth()]}${withYear ? " " + date.getFullYear() : ""}`;
}
