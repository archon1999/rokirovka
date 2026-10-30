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
    <IconButton className={className} aria-label={label} onClick={toggleTheme}>
      <Icon name={dark ? "Sun" : "Moon"} size={19} />
    </IconButton>
  );
  return tooltip ? <Tooltip title={label}>{button}</Tooltip> : button;
}
