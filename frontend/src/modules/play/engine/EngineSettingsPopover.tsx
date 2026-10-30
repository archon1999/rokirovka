import { useEffect, useState } from "react";
import { Button, IconButton, Popover, Slider, Tooltip } from "@mui/material";
import { Icon } from "../../../shared/Icon";
import { defaultEngineSettings, normalizeEngineSettings, type EngineSettings } from "./settings";

export function EngineSettingsPopover({ anchor, close, settings, onChange, maxThreads }: {
  anchor: HTMLElement | null; close: () => void; settings: EngineSettings;
  onChange: (value: EngineSettings) => void; maxThreads: number;
}) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => setDraft(settings), [settings]);
  const commit = (key: keyof EngineSettings, value: number) => onChange(normalizeEngineSettings({ ...settings, [key]: value }, maxThreads));
  const row = (key: keyof EngineSettings, title: string, icon: string, min: number, max: number, step: number, valueText: (value: number) => string) => <div className="engine-setting-row" key={key}>
    <div><span><Icon name={icon} size={16} />{title}</span><strong>{valueText(draft[key])}</strong></div>
    <Slider size="small" aria-label={title} min={min} max={max} step={step} value={draft[key]} disabled={min === max}
      getAriaValueText={valueText} onChange={(_, value) => setDraft((current) => ({ ...current, [key]: value as number }))}
      onChangeCommitted={(_, value) => commit(key, value as number)} />
  </div>;
  return <Popover open={!!anchor} anchorEl={anchor} onClose={close} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }} slotProps={{ paper: { className: "analysis-settings-popover" } }}>
    <header><span className="analysis-engine-icon is-on"><Icon name="Cpu" size={23} /></span><div><h2>Stockfish 19 · 1MB</h2><p>NNUE · hisoblash qurilmangizda</p></div><IconButton aria-label="Tahlil sozlamalarini yopish" onClick={close} size="small"><Icon name="X" size={18} /></IconButton></header>
    {row("timeMs", "Hisoblash vaqti", "Clock3", 500, 8000, 500, (value) => `${value / 1000} s`)}
    {row("multipv", "Davomlar soni", "GitBranch", 1, 5, 1, (value) => `${value} ta`)}
    {row("arrows", "Doskadagi strelkalar", "ArrowUpRight", 0, settings.multipv, 1, (value) => value ? `${value} ta` : "O‘chirilgan")}
    {row("threads", "Hisoblash oqimlari", "Cpu", 1, maxThreads, 1, (value) => `${value} / ${maxThreads}`)}
    <div className="engine-setting-row"><div><span><Icon name="Layers" size={16} />Tahlil xotirasi</span><strong>{draft.hashMb} MB</strong></div>
      <Slider size="small" aria-label="Tahlil xotirasi" min={0} max={3} step={1} value={Math.log2(draft.hashMb / 16)} getAriaValueText={(value) => `${16 * 2 ** value} MB`}
        onChange={(_, value) => setDraft((current) => ({ ...current, hashMb: 16 * 2 ** (value as number) }))} onChangeCommitted={(_, value) => commit("hashMb", 16 * 2 ** (value as number))} />
    </div>
    <footer><Button size="small" onClick={() => onChange({ ...defaultEngineSettings })}><Icon name="RotateCcw" size={14} />Asl sozlamalar</Button><Tooltip title="Engine manbasi va litsenziyasi"><IconButton component="a" href="/engine/stockfish19-v0.5.0/SOURCE.txt" target="_blank" rel="noreferrer" aria-label="Stockfish manbasi va litsenziyasi"><Icon name="CircleHelp" size={17} /></IconButton></Tooltip></footer>
  </Popover>;
}
