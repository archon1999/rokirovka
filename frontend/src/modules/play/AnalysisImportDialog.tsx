import { useRef, useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputBase, Tab, Tabs, TextField } from "@mui/material";
import { Icon } from "../../shared/Icon";

export function AnalysisImportDialog({ open, close, pgn, setPgn, fen, setFen, busy, error, onFile, onPgn, onFen }: {
  open: boolean; close: () => void; pgn: string; setPgn: (text: string) => void;
  fen: string; setFen: (text: string) => void; busy: boolean; error: string;
  onFile: (file?: File) => void; onPgn: () => void; onFen: () => void;
}) {
  const [tab, setTab] = useState("pgn");
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <Dialog open={open} onClose={busy ? undefined : close} fullWidth maxWidth="sm" aria-labelledby="analysis-import-title">
      <DialogTitle id="analysis-import-title" className="dialog-heading">
        Partiya yoki pozitsiya ochish
        <IconButton aria-label="Oynani yopish" onClick={close} disabled={busy}><Icon name="X" /></IconButton>
      </DialogTitle>
      <DialogContent className="analysis-import-dialog">
        <Tabs value={tab} onChange={(_, value) => setTab(value)} aria-label="Import formati">
          <Tab value="pgn" label="PGN partiya" id="import-pgn-tab" aria-controls="import-pgn-panel" />
          <Tab value="fen" label="FEN pozitsiya" id="import-fen-tab" aria-controls="import-fen-panel" />
        </Tabs>
        {error && <Alert severity="error" role="alert">{error}</Alert>}
        <div role="tabpanel" hidden={tab !== "pgn"} id="import-pgn-panel" aria-labelledby="import-pgn-tab">
          <InputBase inputRef={fileInput} type="file" sx={{ display: "none" }} disabled={busy}
            inputProps={{ accept: ".pgn,application/x-chess-pgn,text/plain", "aria-label": "PGN fayli" }} onChange={(event) => {
            const input = event.target as HTMLInputElement;
            onFile(input.files?.[0]); input.value = "";
          }} />
          <Button variant="outlined" fullWidth disabled={busy} onClick={() => fileInput.current?.click()}>
            <Icon name="Upload" size={17} /> PGN faylini tanlash
          </Button>
          <span className="analysis-import-or">yoki matnni kiriting</span>
          <TextField label="PGN matni" multiline minRows={5} maxRows={9} fullWidth value={pgn} disabled={busy}
            onChange={(event) => setPgn(event.target.value)} placeholder={'[White "Oq"]\n[Black "Qora"]\n\n1. e4 e5 2. Nf3 Nc6'} />
        </div>
        <div role="tabpanel" hidden={tab !== "fen"} id="import-fen-panel" aria-labelledby="import-fen-tab">
          <p>FEN doskadagi bitta pozitsiyani ochadi.</p>
          <TextField label="FEN pozitsiyasi" multiline minRows={3} fullWidth value={fen} disabled={busy}
            onChange={(event) => setFen(event.target.value)} placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" />
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={close} color="inherit" disabled={busy}>Bekor qilish</Button>
        <Button variant="contained" disabled={busy || !(tab === "pgn" ? pgn : fen).trim()} onClick={tab === "pgn" ? onPgn : onFen}>
          {busy ? "Ochilmoqda…" : tab === "pgn" ? "Partiyani ochish" : "Pozitsiyani ochish"}<Icon name="ArrowRight" size={16} />
        </Button>
      </DialogActions>
    </Dialog>
  );
}
