import { useEffect, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  ButtonBase,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  MenuItem,
  TextField,
} from "@mui/material";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import type { DateTimeValidationError } from "@mui/x-date-pickers/models";
import dayjs, { type Dayjs } from "dayjs";
import { Icon } from "../../../shared/Icon";
import type { Tournament, TournamentSettings } from "./types";

export function TournamentForm({
  initial,
  busy,
  onClose,
  onSave,
}: {
  initial?: Tournament;
  busy: boolean;
  onClose: () => void;
  onSave: (settings: TournamentSettings) => void;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [rounds, setRounds] = useState(initial?.rounds || 3);
  const [minutes, setMinutes] = useState(initial?.minutes || 5);
  const [increment, setIncrement] = useState(initial?.increment ?? 3);
  const [capacity, setCapacity] = useState(initial?.max_players || 32);
  const [auto, setAuto] = useState(initial?.auto_rounds ?? true);
  const [interval, setInterval] = useState(initial?.round_interval || 15);
  const [scheduled, setScheduled] = useState(!!initial?.starts_at);
  const [start, setStart] = useState<Dayjs | null>(() =>
    initial?.starts_at ? dayjs(initial.starts_at) : null,
  );
  const [startError, setStartError] = useState<DateTimeValidationError>(null);
  const [minimumStart, setMinimumStart] = useState(() =>
    dayjs().startOf("minute").add(1, "minute"),
  );
  const [participate, setParticipate] = useState(true);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const unchangedStart = !!(
    scheduled && initial?.starts_at && start?.isSame(initial.starts_at, "minute")
  );
  const pastStart = !!(
    scheduled && !unchangedStart && start?.isValid() && start.isBefore(minimumStart)
  );
  const invalidStart = scheduled && (!start?.isValid() || startError !== null || pastStart);
  useEffect(() => {
    if (!scheduled) return;
    const timer = window.setInterval(() => {
      setMinimumStart((current) => {
        const next = dayjs().startOf("minute").add(1, "minute");
        return current.isSame(next) ? current : next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [scheduled]);
  return (
    <Dialog
      open
      className="tournament-dialog"
      onClose={() => {
        if (!busy) onClose();
      }}
      fullWidth
      maxWidth="sm"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (busy || title.trim().length < 3 || invalidStart) return;
          if (scheduled && !unchangedStart && start && start.startOf("minute").valueOf() <= Date.now()) {
            setMinimumStart(dayjs().startOf("minute").add(1, "minute"));
            return;
          }
          onSave({
            title: title.trim(),
            description: description.trim(),
            rounds,
            minutes,
            increment,
            max_players: capacity,
            auto_rounds: auto,
            round_interval: interval,
            ...(!unchangedStart && {
              starts_at: scheduled && start
                ? start.second(0).millisecond(0).toISOString()
                : null,
            }),
            participate,
          });
        }}
      >
        <DialogTitle>
          {initial ? "Turnir sozlamalari" : "Yangi turnir"}
        </DialogTitle>
        <DialogContent className="tournament-form">
          <TextField
            label="Turnir nomi"
            autoFocus
            required
            fullWidth
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            inputProps={{ minLength: 3, maxLength: 100 }}
            placeholder="Maktab klubi · juma blitsi"
            disabled={busy}
          />
          <FormControl component="fieldset" className="tournament-time-control">
            <FormLabel component="legend">Vaqt nazorati</FormLabel>
            <div className="tournament-time-presets">
              {[
                [3, 2],
                [5, 3],
                [10, 5],
              ].map(([time, bonus]) => (
                <ButtonBase
                  key={time}
                  disabled={busy}
                  aria-pressed={minutes === time && increment === bonus}
                  onClick={() => {
                    setMinutes(time);
                    setIncrement(bonus);
                  }}
                >
                  <strong>
                    {time} + {bonus}
                  </strong>
                  <small>{time < 10 ? "Blits" : "Rapid"}</small>
                </ButtonBase>
              ))}
            </div>
          </FormControl>
          <div className="tournament-form-pair">
            <TextField
              select
              label="Daqiqa"
              value={minutes}
              onChange={(event) => setMinutes(Number(event.target.value))}
              disabled={busy}
            >
              {[1, 3, 5, 10, 15, 30].map((value) => (
                <MenuItem key={value} value={value}>
                  {value} daqiqa
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Har yurishga"
              value={increment}
              onChange={(event) => setIncrement(Number(event.target.value))}
              disabled={busy}
            >
              {[0, 2, 3, 5, 10, 15].map((value) => (
                <MenuItem key={value} value={value}>
                  +{value} soniya
                </MenuItem>
              ))}
            </TextField>
          </div>
          <div className="tournament-form-pair">
            <TextField
              select
              label="Turlar soni"
              value={rounds}
              onChange={(event) => setRounds(Number(event.target.value))}
              disabled={busy}
            >
              {Array.from({ length: 11 }, (_, index) => index + 1).map(
                (value) => (
                  <MenuItem key={value} value={value}>
                    {value} tur
                  </MenuItem>
                ),
              )}
            </TextField>
            <TextField
              select
              label="Ishtirokchi limiti"
              value={capacity}
              onChange={(event) => setCapacity(Number(event.target.value))}
              disabled={busy}
            >
              {[8, 16, 32, 64, 128].map((value) => (
                <MenuItem key={value} value={value}>
                  {value} kishi
                </MenuItem>
              ))}
            </TextField>
          </div>
          <FormControlLabel
            control={
              <Checkbox
                checked={auto}
                onChange={(_, value) => setAuto(value)}
                disabled={busy}
              />
            }
            label="Turlarni avtomatik boshlash"
          />
          {auto && (
            <TextField
              select
              label="Turlar orasidagi tanaffus"
              value={interval}
              onChange={(event) => setInterval(Number(event.target.value))}
              disabled={busy}
            >
              {[5, 15, 30, 60, 120].map((value) => (
                <MenuItem key={value} value={value}>
                  {value < 60 ? `${value} soniya` : `${value / 60} daqiqa`}
                </MenuItem>
              ))}
            </TextField>
          )}
          {!initial && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={participate}
                  onChange={(_, value) => setParticipate(value)}
                  disabled={busy}
                />
              }
              label="Turnirda qatnashaman"
            />
          )}
          <Accordion
            disableGutters
            className="tournament-more-settings"
            defaultExpanded={!!initial?.description || !!initial?.starts_at}
          >
            <AccordionSummary
              expandIcon={<Icon name="ChevronDown" size={17} />}
            >
              Tavsif va boshlanish vaqti
            </AccordionSummary>
            <AccordionDetails>
              <TextField
                label="Tavsif"
                multiline
                minRows={2}
                fullWidth
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                inputProps={{ maxLength: 600 }}
                disabled={busy}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={scheduled}
                    onChange={(_, value) => setScheduled(value)}
                    disabled={busy}
                  />
                }
                label="Belgilangan vaqtda boshlansin"
              />
              {scheduled && (
                <DateTimePicker
                  label="Boshlanish vaqti"
                  ampm={false}
                  format="DD.MM.YYYY HH:mm"
                  timeSteps={{ minutes: 1 }}
                  minDateTime={unchangedStart ? undefined : minimumStart}
                  value={start}
                  onChange={(value, context) => {
                    setStart(value);
                    setStartError(context.validationError);
                  }}
                  onError={setStartError}
                  slotProps={{
                    textField: {
                      required: true,
                      fullWidth: true,
                      error: startError !== null || pastStart,
                      helperText: pastStart
                        ? "Kelajakdagi sana va vaqtni tanlang."
                        : startError
                          ? "Sana va vaqtni to‘g‘ri kiriting."
                          : timezone,
                    },
                  }}
                  disabled={busy}
                />
              )}
            </AccordionDetails>
          </Accordion>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy} color="inherit">
            Yopish
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={busy || title.trim().length < 3 || invalidStart}
          >
            {busy
              ? "Saqlanmoqda…"
              : initial
                ? "Sozlamalarni saqlash"
                : "Turnir yaratish"}
            <Icon name="ArrowRight" size={17} />
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
