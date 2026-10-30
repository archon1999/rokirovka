import { Tooltip } from "@mui/material";

const titles: Record<string, string> = {
  GM: "Grossmeyster",
  IM: "Xalqaro toifadagi sport ustasi",
  FM: "FIDE ustasi",
  CM: "Ustalikka nomzod",
  WGM: "Ayollar grossmeysteri",
  WIM: "Ayollar o‘rtasida xalqaro toifadagi sport ustasi",
  WFM: "Ayollar o‘rtasida FIDE ustasi",
  WCM: "Ayollar o‘rtasida ustalikka nomzod",
};

export function ChessTitle({ code, focusable = false }: { code: string; focusable?: boolean }) {
  const label = titles[code];
  if (!label) return <b>{code}</b>;
  return (
    <Tooltip title={`${code} — ${label}`} arrow>
      <b tabIndex={focusable ? 0 : undefined}>{code}</b>
    </Tooltip>
  );
}
