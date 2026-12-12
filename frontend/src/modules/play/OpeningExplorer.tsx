import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button, ButtonBase, Dialog, DialogContent, DialogTitle, IconButton, TextField, Tooltip } from "@mui/material";
import { DEFAULT_POSITION } from "chess.js";
import { Icon } from "../../shared/Icon";
import { searchText } from "../../shared/text";
import { SkBlock, SkText } from "../../shared/LoadingSkeleton";
import { positionKey, type OpeningBook, type OpeningMove } from "./openings";
import type { VariationNode } from "./variation-tree";
import "./opening-explorer.css";

interface Props {
  path: VariationNode[];
  onMove: (uci: string) => void;
  onOpening: (moves: string[]) => void;
  onPreview: (uci: string | null) => void;
  onSeek: (ply: number) => void;
}

export function OpeningSkeleton() {
  return (
    <div className="opening-list" role="status" aria-label="Debyutlar yuklanmoqda">
      <SkText width="58%" />
      {[0, 1, 2, 3].map((key) => <SkBlock key={key} height={44} />)}
    </div>
  );
}

function OpeningResults({ move, book }: { move: OpeningMove; book: OpeningBook }) {
  const results = move.games.map(({ index }) => book.games[index].result);
  const white = results.filter((value) => value === "1-0").length;
  const draws = results.filter((value) => value === "1/2-1/2").length;
  const black = results.filter((value) => value === "0-1").length;
  const label = `Oq g‘alabasi ${white}, durang ${draws}, qora g‘alabasi ${black}`;
  return (
    <Tooltip title={label} describeChild>
      <span className="opening-results" role="img" aria-label={label}>
        {[white, draws, black].map((n, index) => (
          <span key={index} style={{ flexGrow: n }} hidden={!n}>{n || ""}</span>
        ))}
      </span>
    </Tooltip>
  );
}

function OpeningSearch({ lines, choose, close }: {
  lines: OpeningBook["lines"];
  choose: Props["onOpening"];
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const search = searchText(query.replace(/\d+\.+/g, " "));
  const matches = lines.filter(({ name, san }) => searchText(name + " " + san).includes(search));
  return (
    <Dialog open onClose={close} maxWidth="xs" fullWidth aria-labelledby="opening-search-title">
      <DialogTitle id="opening-search-title" className="opening-search-title">
        Debyut qidirish
        <IconButton aria-label="Qidiruvni yopish" onClick={close}><Icon name="X" size={18} /></IconButton>
      </DialogTitle>
      <DialogContent className="opening-search-body" onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || !matches.length) return;
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          choose(matches[0].moves);
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("input, button"));
          const index = elements.indexOf(event.target as HTMLElement);
          event.preventDefault();
          elements[Math.max(0, Math.min(elements.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)))]?.focus();
        }
      }}>
        <TextField label="Debyut nomi yoki yurishlar" placeholder="Masalan, e4 c5" value={query}
          onChange={(event) => setQuery(event.target.value)} autoFocus fullWidth size="small" />
        <div className="opening-list">
          {matches.length === 0 && <p role="status" className="opening-empty">Mos debyut topilmadi.</p>}
          {matches.map((line) => (
            <ButtonBase className="opening-game" key={line.san} onClick={() => choose(line.moves)}>
              <span>{line.name}<small>{line.san}</small></span>
              <Icon name="ChevronRight" size={16} />
            </ButtonBase>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function OpeningExplorer({ path, onMove, onOpening, onPreview, onSeek }: Props) {
  const [book, setBook] = useState<OpeningBook | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    import("virtual:rokirovka-openings").then(
      ({ default: data }) => { if (active) setBook(data); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [attempt]);
  if (error) {
    return (
      <div className="opening-list">
        <p>Debyutlarni yuklab bo‘lmadi.</p>
        <Button onClick={() => { setError(false); setAttempt(attempt + 1); }}>Qayta urinish</Button>
      </div>
    );
  }
  if (!book) return <OpeningSkeleton />;

  const current = path[path.length - 1];
  const standard = positionKey(path[0].fen) === positionKey(DEFAULT_POSITION);
  const positions = path.map(({ fen }) => book.positions[positionKey(fen)]);
  const position = positions[positions.length - 1];
  const moves = Object.entries(position?.moves ?? {}).sort(([, a], [, b]) => b.games.length - a.games.length);
  const examples = moves.flatMap(([, move]) => move.games)
    .sort((a, b) => book.games[b.index].year - book.games[a.index].year);
  const reversed = positions.slice().reverse();
  const distance = reversed.findIndex((item) => item && Object.keys(item.moves).length > 0);
  const name = reversed.find((item) => item?.name)?.name;
  return (
    <div className="opening-list" key={positionKey(current.fen)}>
      <header>
        <strong>{name || (standard && !current.ply ? "Boshlang‘ich vaziyat" : "Debyut davomlari")}</strong>
        {examples.length > 0 && <span>{examples.length} ta partiya</span>}
        {standard && <Tooltip title="Debyut qidirish">
          <IconButton size="small" aria-label="Debyut qidirish" onClick={() => setSearchOpen(true)}><Icon name="Search" size={18} /></IconButton>
        </Tooltip>}
      </header>
      {searchOpen && <OpeningSearch lines={book.lines} close={() => setSearchOpen(false)} choose={(line) => {
        setSearchOpen(false);
        onPreview(null);
        onOpening(line);
      }} />}
      {moves.length ? (
        <>
          {examples.length > 0 && (
            <div className="opening-key">
              <span>Yurish</span>
              <span><i />Oq</span><span><i />Durang</span><span><i />Qora</span>
            </div>
          )}
          <div role="group" aria-label="Debyut davomlari">
            {moves.map(([uci, option]) => (
              <ButtonBase
                key={uci}
                className="opening-row"
                onMouseEnter={() => onPreview(uci)}
                onMouseLeave={() => onPreview(null)}
                onFocus={() => onPreview(uci)}
                onBlur={() => onPreview(null)}
                onClick={() => { onPreview(null); onMove(uci); }}
              >
                <span className="opening-name"><strong>{option.san}</strong>{option.name && <small>{option.name}</small>}</span>
                {option.games.length ? (
                  <>
                    <span>{option.games.length} ta</span>
                    <OpeningResults move={option} book={book} />
                  </>
                ) : <span className="opening-theory">Nazariy davom</span>}
                <Icon name="ChevronRight" size={15} />
              </ButtonBase>
            ))}
          </div>
        </>
      ) : (
        <div className="opening-empty">
          <p>Bu vaziyat uchun debyut davomi topilmadi.</p>
          {distance > 0 && <Button onClick={() => onSeek(current.ply - distance)}>
            <Icon name="ArrowLeft" size={16} /> Oxirgi tanish vaziyatga
          </Button>}
        </div>
      )}
      {examples.length > 0 && (
        <div className="opening-examples">
          <h3>Shu vaziyatdagi partiyalar</h3>
          {examples.map(({ index, ply }) => {
            const game = book.games[index];
            return (
              <ButtonBase
                key={game.slug}
                component={Link}
                to={`/analysis?master=${game.slug}&ply=${ply}`}
                className="opening-game"
              >
                <span>{game.white} — {game.black}<small>{game.year} · {game.result === "1/2-1/2" ? "½–½" : game.result}</small></span>
                <Icon name="ArrowUpRight" size={16} />
              </ButtonBase>
            );
          })}
        </div>
      )}
      <p className="opening-source">Rokirovka arxivi · {book.games.length} ta partiyaning dastlabki 12 yurishi</p>
    </div>
  );
}
