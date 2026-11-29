import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Chessboard } from "react-chessboard";
import { Chess, type Square } from "chess.js";
import { Dialog, DialogContent, DialogTitle, Button } from "@mui/material";
import { PIECE_MOVE_MS, optimisticFen, legalTargets, premoveTargets } from "./board-motion";

interface Props {
  fen: string;
  orientation?: "white" | "black";
  onMove?: (uci: string) => void | Promise<void>;
  disabled?: boolean;
  highlighted?: string[];
  onSquare?: (square: string) => void;
  hidePieces?: boolean;
  label?: string;
  lastMove?: string | null;
  bestMove?: string;
  bestMoves?: string[];
  premove?: {
    color: "white" | "black";
    queued: string | null;
    change: (move: string | null) => void;
  };
}
export default function Board({
  fen,
  orientation = "white",
  onMove,
  disabled = false,
  highlighted = [],
  onSquare,
  hidePieces = false,
  label = "Shaxmat doskasi",
  lastMove,
  bestMove,
  bestMoves,
  premove,
}: Props) {
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const [focusedSquare, setFocusedSquare] = useState("a1");
  const [selected, setSelected] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const pending = useRef(false);
  const submission = useRef(0);
  const displayFen = optimistic || fen;
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const game = useMemo(() => {
    try {
      return new Chess(displayFen);
    } catch {
      return new Chess();
    }
  }, [displayFen]);
  const isPremoving = !!premove;
  const inputColor = premove ? (premove.color === "white" ? "w" : "b") : game.turn();
  const targets = useMemo(() => {
    if (disabled || optimistic || onSquare || hidePieces) return {};
    return isPremoving ? premoveTargets(game, selected) : legalTargets(game, selected);
  }, [game, selected, disabled, optimistic, onSquare, hidePieces, isPremoving]);
  useEffect(() => () => { submission.current += 1; }, []);
  useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [fen, isPremoving, disabled]);
  useEffect(() => {
    // The board library's draggable pieces are also focusable. Use one roving
    // square focus target and keep pointer drag behavior on those pieces.
    container.current
      ?.querySelectorAll<HTMLElement>(
        '[data-board-cell] button, [data-board-cell] [role="button"]',
      )
      .forEach((el) => {
        el.tabIndex = -1;
        el.setAttribute("aria-hidden", "true");
      });
  }, [displayFen, hidePieces, disabled]);
  const styles: Record<string, React.CSSProperties> = {};
  if (lastMove && !hidePieces) {
    for (const square of [lastMove.slice(0, 2), lastMove.slice(2, 4)])
      styles[square] = { backgroundColor: "rgba(225, 203, 90, .5)" };
  }
  for (const s of highlighted)
    styles[s] = { backgroundColor: "rgba(237, 193, 93, .6)" };
  if (selected) {
    styles[selected] = { backgroundColor: "rgba(198, 216, 82, .65)" };
  }
  const checkedKing =
    !hidePieces && game.isCheck()
      ? game
          .board()
          .flat()
          .find((piece) => piece?.type === "k" && piece.color === game.turn())
          ?.square
      : undefined;
  if (checkedKing)
    styles[checkedKing] = {
      backgroundImage:
        "radial-gradient(ellipse at center, #db6159 0%, #d65b5355 65%, transparent 80%)",
    };
  if (premove?.queued) {
    for (const start of [0, 2]) {
      const square = premove.queued.slice(start, start + 2);
      styles[square] = { ...styles[square], backgroundColor: "rgba(116, 121, 205, .64)", boxShadow: "inset 0 0 0 3px #555597" };
    }
  }
  const commitMove = (uci: string) => {
    if (disabled || pending.current || !onMove) return false;
    const target = optimisticFen(fen, uci);
    if (!target) return false;
    setSelected(null);
    try {
      const result = onMove(uci);
      if (result && typeof result.then === "function") {
        const token = ++submission.current;
        pending.current = true;
        setOptimistic(target);
        const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : PIECE_MOVE_MS + 40;
        // Keep the player's move visible before animating the server's reply.
        // Clearing this preview also rolls a rejected request back to the real FEN.
        void Promise.all([Promise.resolve(result).catch(() => undefined), new Promise((resolve) => window.setTimeout(resolve, duration))]).finally(() => {
          if (submission.current === token) { pending.current = false; setOptimistic(null); }
        });
      }
      return true;
    } catch { return false; }
  };
  const tryMove = (from: string, to: string) => {
    if (disabled || pending.current || !onMove) return false;
    if (premove) {
      const piece = game.get(from as Square);
      const possible = from === selected ? targets : premoveTargets(game, from);
      if (piece?.color !== inputColor || !possible[to]) return false;
      setSelected(null);
      if (piece.type === "p" && (to[1] === "1" || to[1] === "8")) setPromotion({ from, to });
      else premove.change(from + to);
      return false; // Keep the piece on its actual square until the reply.
    }
    const choices = game
      .moves({ square: from as Square, verbose: true })
      .filter((m) => m.to === to);
    if (!choices.length) {
      setSelected(null);
      return false;
    }
    if (choices.some((m) => m.promotion)) {
      setPromotion({ from, to });
      return false;
    }
    return commitMove(from + to);
  };
  const clickSquare = (square: string) => {
    if (disabled || pending.current) return;
    if (onSquare) {
      onSquare(square);
      return;
    }
    if (selected && targets[square]) {
      tryMove(selected, square);
      return;
    }
    const piece = game.get(square as Square);
    if (premove?.queued && !selected && (square === premove.queued.slice(2, 4) || piece?.color !== inputColor)) {
      premove.change(null);
    }
    setSelected(piece?.color === inputColor && selected !== square ? square : null);
  };
  const keyboardSquare = (event: React.KeyboardEvent, square: string) => {
    if (event.key === "Escape" && premove) setSelected(null);
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      clickSquare(square);
      return;
    }
    const direction = orientation === "white" ? 1 : -1;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-direction, 0],
      ArrowRight: [direction, 0],
      ArrowUp: [0, direction],
      ArrowDown: [0, -direction],
    };
    if (!delta[event.key]) return;
    event.preventDefault();
    const [dx, dy] = delta[event.key];
    const file = Math.max(0, Math.min(7, square.charCodeAt(0) - 97 + dx));
    const rank = Math.max(1, Math.min(8, Number(square[1]) + dy));
    const target = String.fromCharCode(97 + file) + rank;
    setFocusedSquare(target);
    container.current
      ?.querySelector<HTMLElement>(`[data-board-cell="${target}"]`)
      ?.focus();
  };
  return (
    <div className="chessboard" aria-label={label} ref={container}>
      <Chessboard
        options={{
          id: `board-${id}`,
          position: hidePieces ? "8/8/8/8/8/8/8/8" : displayFen,
          boardOrientation: orientation,
          allowDragging: !disabled && !optimistic && !!onMove,
          dragActivationDistance: 6,
          canDragPiece: ({ piece }) => piece.pieceType[0] === inputColor,
          onPieceDrag: ({ square }) => { if (square) setSelected(square); },
          allowDrawingArrows: !isPremoving,
          arrows: [...new Set(bestMoves || (bestMove ? [bestMove] : []))].filter((move) => !!optimisticFen(displayFen, move)).map((move, rank) => ({ startSquare: move.slice(0, 2), endSquare: move.slice(2, 4), color: ["#3a8c78b8", "#597eada3", "#b58b4f9e", "#8b70a399", "#5d918b99"][rank % 5] })),
          animationDurationInMs:
            onSquare ||
            hidePieces ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? 0
              : PIECE_MOVE_MS,
          darkSquareStyle: { backgroundColor: "#789780" },
          lightSquareStyle: { backgroundColor: "#eef0dc" },
          darkSquareNotationStyle: { color: "#eef0dc", fontSize: 11 },
          lightSquareNotationStyle: { color: "#45614b", fontSize: 11 },
          boardStyle: { borderRadius: 6, overflow: "hidden" },
          squareStyles: styles,
          squareRenderer: ({ square, piece, children }) => {
            const names: Record<string, string> = {
              p: "piyoda",
              n: "ot",
              b: "fil",
              r: "rux",
              q: "farzin",
              k: "shoh",
            };
            const code = hidePieces ? "" : piece?.pieceType || "";
            const description = code
              ? `${code[0] === "w" ? "oq" : "qora"} ${names[code.slice(-1).toLowerCase()] || "dona"}`
              : "bo‘sh";
            return (
              <div
                className="board-cell"
                data-board-cell={square}
                data-legal-move={targets[square]}
                role="button"
                aria-label={`${square}: ${description}`}
                aria-disabled={disabled || !!optimistic || (!onMove && !onSquare)}
                aria-pressed={selected === square}
                tabIndex={focusedSquare === square ? 0 : -1}
                onFocus={() => setFocusedSquare(square)}
                onKeyDown={(event) => keyboardSquare(event, square)}
                style={{ ...styles[square] }}
              >
                <div
                  className="board-cell-piece"
                  style={{ pointerEvents: onSquare ? "none" : undefined }}
                >
                  {hidePieces ? null : children}
                </div>
                {targets[square] && <span className={`board-legal-target is-${targets[square]}`} aria-hidden="true" />}
              </div>
            );
          },
          onPieceDrop: ({ sourceSquare, targetSquare }) =>
            targetSquare ? tryMove(sourceSquare, targetSquare) : false,
          onSquareClick: ({ square }) => clickSquare(square),
          onSquareRightClick: premove ? () => {
            setSelected(null);
            if (premove.queued) premove.change(null);
          } : undefined,
        }}
      />
      <Dialog
        open={!!promotion}
        onClose={() => setPromotion(null)}
        aria-labelledby="promotion-title"
      >
        <DialogTitle id="promotion-title">
          Piyodani qaysi donaga aylantirasiz?
        </DialogTitle>
        <DialogContent>
          <div className="promotion-options">
            {[
              ["q", "Farzin", "♕"],
              ["r", "Rux", "♖"],
              ["b", "Fil", "♗"],
              ["n", "Ot", "♘"],
            ].map(([piece, title, symbol]) => (
              <Button
                key={piece}
                aria-label={title}
                onClick={() => {
                  if (promotion) {
                    const uci = promotion.from + promotion.to + piece;
                    if (premove) premove.change(uci);
                    else commitMove(uci);
                  }
                  setPromotion(null);
                }}
              >
                <span>{symbol}</span>
                {title}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
