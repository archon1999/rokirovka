import { useEffect, useMemo, useRef } from "react";
import { Button, ButtonBase } from "@mui/material";
import { Icon } from "../../shared/Icon";
import { analysisMoveRows } from "./analysis-model";

export function AnalysisMoveList({ start, san, index, disabled, onSelect, onImport }: {
  start: string; san: string[]; index: number; disabled: boolean;
  onSelect: (index: number) => void; onImport: () => void;
}) {
  const rows = useMemo(() => analysisMoveRows(start, san), [start, san]);
  const list = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const root = list.current;
    const button = active.current;
    if (!root) return;
    if (!button) {
      if (index === 0) root.scrollTop = 0;
      return;
    }
    const reveal = () => {
      const bounds = root.getBoundingClientRect();
      const target = button.getBoundingClientRect();
      if (target.top < bounds.top) root.scrollTop -= bounds.top - target.top + 8;
      else if (target.bottom > bounds.bottom) root.scrollTop += target.bottom - bounds.bottom + 8;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(root);
    return () => observer.disconnect();
  }, [index, san]);
  return (
    <div className="analysis-notation" ref={list} role="region" aria-label="Partiya yurishlari" tabIndex={0}>
      {rows.length ? <>
        <div className="analysis-notation-columns" aria-hidden="true"><span>№</span><span>Oq</span><span>Qora</span></div>
        {rows.map((row) => <div className="analysis-move-row" key={row.number}>
          <span className="analysis-move-number">{row.number}.</span>
          {(["white", "black"] as const).map((side) => {
            const cell = row[side];
            return cell ? <ButtonBase
              key={side}
              ref={index === cell.index ? active : undefined}
              className={"analysis-move-cell" + (index === cell.index ? " is-current" : "")}
              aria-current={index === cell.index ? "step" : undefined}
              aria-label={`${row.number}${side === "black" ? "..." : "."} ${cell.san}`}
              disabled={disabled}
              onClick={() => onSelect(cell.index)}
            >{cell.san}</ButtonBase> : <span className="analysis-move-cell is-empty" key={side}>…</span>;
          })}
        </div>)}
      </> : <div className="analysis-empty-moves">
        <Icon name="Grid2X2" size={28} />
        <strong>Doskada birinchi yurishni qiling</strong>
        <p>Yoki partiya yozuvini ochib, yurishlarni ko‘rib chiqing.</p>
        <Button size="small" onClick={onImport}><Icon name="Upload" size={15} /> PGN yoki FEN ochish</Button>
      </div>}
    </div>
  );
}
