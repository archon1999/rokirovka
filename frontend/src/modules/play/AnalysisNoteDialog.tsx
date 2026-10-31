import { useEffect, useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from "@mui/material";
import type { VariationNode } from "./variation-tree";

const marks = [["$1", "!", "Yaxshi yurish"], ["$3", "!!", "Ajoyib yurish"], ["$2", "?", "Xato"], ["$4", "??", "Qo‘pol xato"], ["$5", "!?", "Qiziqarli yurish"], ["$6", "?!", "Shubhali yurish"]];
export function AnalysisNoteDialog({ node, label, close, save }: { node: VariationNode | null; label: string; close: () => void; save: (comment: string, nag: string) => void }) {
  const [comment, setComment] = useState(""), [nag, setNag] = useState("");
  useEffect(() => { setComment(node?.comments.join("\n") || ""); setNag(node?.nags.find((item) => /^\$[1-6]$/.test(item)) || ""); }, [node]);
  return <Dialog open={!!node} onClose={close} fullWidth maxWidth="sm">
    <DialogTitle>{label} · izoh</DialogTitle>
    <DialogContent className="analysis-note-editor">
      {node?.parent && <ToggleButtonGroup exclusive value={nag} onChange={(_, value) => setNag(value || "")} aria-label="Yurish belgisi" size="small">
        {marks.map(([value, symbol, title]) => <ToggleButton key={value} value={value} aria-label={title}><Tooltip title={title}><span>{symbol}</span></Tooltip></ToggleButton>)}
      </ToggleButtonGroup>}
      <TextField label="Izoh" multiline minRows={4} fullWidth value={comment} onChange={(event) => setComment(event.target.value)} slotProps={{ htmlInput: { maxLength: 1000 } }} helperText={`${comment.length} / 1000`} autoFocus />
    </DialogContent>
    <DialogActions><Button onClick={close}>Bekor qilish</Button><Button variant="contained" onClick={() => save(comment, nag)}>Saqlash</Button></DialogActions>
  </Dialog>;
}
