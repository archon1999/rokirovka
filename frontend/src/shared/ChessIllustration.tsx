import { useId } from "react";

export type ChessScene = "strategy" | "storm" | "streak" | "endgame" | "castle";
type PieceKind = "pawn" | "knight" | "rook" | "king";

function Piece({ kind, x, y, scale = 1, pale = false }: {
  kind: PieceKind; x: number; y: number; scale?: number; pale?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} className={"chess-piece " + (pale ? "chess-piece-pale" : "chess-piece-solid")}>
      <ellipse cx="30" cy="77" rx="28" ry="5" className="chess-piece-shadow" />
      {kind === "pawn" && <>
        <circle cx="30" cy="17" r="11" />
        <path d="M21 31h18v7c-6 11-6 20 4 29H17c10-9 10-18 4-29z" />
        <path d="M17 67h26l5 8H12z" />
        <path d="M24 12a7 7 0 0 1 9-2M22 60h10" className="chess-piece-highlight" />
      </>}
      {kind === "knight" && <>
        <path d="M12 66c0-17 4-26 15-36l-13 4-6-7L22 7l11 6 5-10c15 12 17 34 7 50l-1 13z" />
        <path d="M13 66h32l5 9H8z" />
        <path d="M33 21c10 9 11 21 4 33M20 63h11" className="chess-piece-highlight" />
        <circle cx="23" cy="22" r="2" className="chess-piece-eye" />
      </>}
      {kind === "rook" && <>
        <path d="M10 8h10v10h6V8h9v10h6V8h10v24H10zM17 33h27l-3 30H20zM16 63h29l5 12H10z" />
        <path d="M23 39v17M19 68h16" className="chess-piece-highlight" />
      </>}
      {kind === "king" && <>
        <path d="M30 3v18M23 10h14" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M30 29c-17-20-30 3-13 17l3 17h21l3-17c17-14 3-37-14-17zM17 63h27l5 12H11z" />
        <path d="M19 32c-4 1-4 6 0 10M25 50h11M20 68h15" className="chess-piece-highlight" />
      </>}
    </g>
  );
}

export function ChessIllustration({ variant = "strategy", className = "" }: {
  variant?: ChessScene; className?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`chess-illustration chess-illustration-${variant} ${className}`} viewBox="0 0 240 144" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M0 0h13v13H0zM13 13h13v13H13z" fill="currentColor" />
        </pattern>
      </defs>
      <ellipse cx="124" cy="111" rx="103" ry="27" className="chess-art-halo" />
      <g transform="translate(110 91) matrix(1 .22 -1 .22 0 0)">
        <rect width="130" height="104" rx="3" className="chess-art-board" />
        <rect width="130" height="104" rx="3" fill={`url(#${id})`} opacity=".28" />
      </g>
      {variant === "strategy" && <>
        <path d="M58 99h44V68h53" className="chess-art-route" />
        <circle cx="166" cy="66" r="13" className="chess-art-target" />
        <circle cx="166" cy="66" r="5" className="chess-art-target" />
        <Piece kind="pawn" x={155} y={45} scale={.66} pale />
        <g className="chess-art-lead"><Piece kind="knight" x={77} y={18} scale={1.04} /></g>
      </>}
      {variant === "storm" && <>
        <path d="M42 43h38M27 57h43M47 71h19" className="chess-art-speed" />
        <path d="m170 30-14 22h16l-9 22 27-31h-17l9-13z" className="chess-art-accent" />
        <Piece kind="pawn" x={168} y={70} scale={.48} pale />
        <g className="chess-art-lead"><Piece kind="knight" x={94} y={17} scale={1.08} /></g>
      </>}
      {variant === "streak" && <>
        <path d="M47 110h34V90h37V68h39l18-24" className="chess-art-route" />
        <path d="m165 43 12-2-1 12" className="chess-art-route" />
        <Piece kind="pawn" x={44} y={72} scale={.5} pale />
        <Piece kind="pawn" x={94} y={48} scale={.68} pale />
        <g className="chess-art-lead"><Piece kind="king" x={151} y={16} scale={.96} /></g>
      </>}
      {variant === "endgame" && <>
        <path d="M161 99V37m-7 7 7-8 7 8" className="chess-art-route" />
        <circle cx="162" cy="26" r="6" className="chess-art-target" />
        <Piece kind="pawn" x={148} y={58} scale={.66} pale />
        <g className="chess-art-lead"><Piece kind="king" x={64} y={18} scale={1.03} /></g>
      </>}
      {variant === "castle" && <>
        <path d="M68 115h92m-7-6 8 6-8 6" className="chess-art-route" />
        <Piece kind="rook" x={141} y={44} scale={.8} pale />
        <g className="chess-art-lead"><Piece kind="king" x={67} y={16} scale={1.05} /></g>
      </>}
      <path d="M205 35v8m-4-4h8M38 85v6m-3-3h6" className="chess-art-spark" />
    </svg>
  );
}

export function guideChessScene(slug: string): ChessScene {
  if (/endshpil|piyoda|mot/.test(slug)) return "endgame";
  if (/debyut|maxsus|qoidalar/.test(slug)) return "castle";
  if (/tezkor|vaqt/.test(slug)) return "storm";
  if (/hafta|reja/.test(slug)) return "streak";
  return "strategy";
}
