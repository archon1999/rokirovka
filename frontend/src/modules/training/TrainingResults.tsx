import { ButtonBase, IconButton, ToggleButton, ToggleButtonGroup, Tooltip } from "@mui/material";
import { Icon } from "../../shared/Icon";
import type { TrainingResult } from "../../shared/types";

export function TrainingResults({ results, selectedId, errorsOnly, onFilterChange, onSelect }: {
  results: TrainingResult[];
  selectedId?: number;
  errorsOnly: boolean;
  onFilterChange: (errorsOnly: boolean) => void;
  onSelect: (result: TrainingResult) => void;
}) {
  const mistakes = results.filter((result) => !result.solved);
  const visible = errorsOnly ? mistakes : results;
  const selected = results.find((result) => result.puzzle_id === selectedId);
  const index = visible.findIndex((result) => result.puzzle_id === selectedId);
  return <section className="training-results" aria-labelledby="training-results-title">
    <div className="training-results-heading">
      <div><h2 id="training-results-title">Masalalarni qayta ko‘ring</h2><p>{results.length} ta masala · {mistakes.length} ta xato</p></div>
      <Icon name="ListFilter" size={19} />
    </div>
    <ToggleButtonGroup value={errorsOnly ? "errors" : "all"} exclusive size="small" aria-label="Natijalarni saralash" onChange={(_, value) => {
      if (!value) return;
      onFilterChange(value === "errors");
    }}>
      <ToggleButton value="all">Barchasi</ToggleButton>
      <ToggleButton value="errors" disabled={!mistakes.length}>Xatolar · {mistakes.length}</ToggleButton>
    </ToggleButtonGroup>
    <div className="training-results-grid" role="group" aria-label="Bajarilgan masalalar">
      {visible.map((result) => {
        const label = `${result.position}-masala: ${result.solved ? "to‘g‘ri" : "xato"}, reyting ${result.rating}`;
        return <Tooltip title={label} key={result.puzzle_id}>
          <ButtonBase className={"training-result " + (result.solved ? "is-correct" : "is-wrong")} aria-label={label} aria-pressed={selectedId === result.puzzle_id} onClick={() => onSelect(result)}>
            <span>{result.position}</span><Icon name={result.solved ? "Check" : "X"} size={13} />
          </ButtonBase>
        </Tooltip>;
      })}
    </div>
    {selected && <div className="training-result-detail" aria-live="polite">
      <div><strong>{selected.position}-masala · {selected.solved ? "To‘g‘ri" : "Xato"}</strong><span>Vaziyat reytingi {selected.rating}{selected.rating_change !== 0 && ` · reytingingiz ${selected.rating_change > 0 ? "+" : ""}${selected.rating_change}`}</span></div>
      <Tooltip title="Oldingi masala"><span><IconButton aria-label="Oldingi masalani ko‘rish" disabled={index <= 0} onClick={() => onSelect(visible[index - 1])}><Icon name="ChevronLeft" size={18} /></IconButton></span></Tooltip>
      <Tooltip title="Keyingi masala"><span><IconButton aria-label="Keyingi masalani ko‘rish" disabled={index < 0 || index >= visible.length - 1} onClick={() => onSelect(visible[index + 1])}><Icon name="ChevronRight" size={18} /></IconButton></span></Tooltip>
    </div>}
  </section>;
}
