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

const tashkentDateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "numeric", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Tashkent",
});

export function uzbekDateTime(value: string) {
  const date = Object.fromEntries(tashkentDateTime.formatToParts(new Date(value)).map(({ type, value }) => [type, value]));
  return `${date.year}-yil ${Number(date.day)}-${months[Number(date.month) - 1]}, ${date.hour}:${date.minute}`;
}

export function uzbekDate(value: string, withYear = true) {
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00" : value,
  );
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getDate()}-${months[date.getMonth()]}${withYear ? " " + date.getFullYear() : ""}`;
}
