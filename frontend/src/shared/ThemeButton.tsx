import { IconButton, Tooltip } from "@mui/material";
import { useAppearance } from "../app/providers/Appearance";
import { Icon } from "./Icon";
export function ThemeButton({
  tooltip = true,
  className,
}: {
  tooltip?: boolean;
  className?: string;
}) {
  const { dark, toggleTheme } = useAppearance();
  const label = dark ? "Yorug‘ ko‘rinish" : "Qorong‘i ko‘rinish";
  const button = (
    <IconButton
      className={["theme-toggle", className].filter(Boolean).join(" ")}
      aria-label={label}
      aria-pressed={dark}
      data-mode={dark ? "dark" : "light"}
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      }}
    >
      <span className="theme-toggle-orbit" aria-hidden="true">
        <span className="theme-toggle-sun"><Icon name="Sun" size={19} /></span>
        <span className="theme-toggle-moon"><Icon name="Moon" size={19} /></span>
      </span>
    </IconButton>
  );
  return tooltip ? <Tooltip title={label}>{button}</Tooltip> : button;
}
