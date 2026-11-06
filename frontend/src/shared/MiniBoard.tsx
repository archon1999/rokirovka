import { useId } from "react";
export function MiniBoard({
  fen,
  highlights = [],
}: {
  fen: string;
  highlights?: string[];
}) {
  const clip = useId().replace(/:/g, "");
  const rows = fen.split(" ")[0].split("/");
  const pieces: { square: string; name: string }[] = [];
  rows.forEach((row, rank) => {
    let file = 0;
    for (const piece of row) {
      if (/\d/.test(piece)) file += Number(piece);
      else {
        pieces.push({
          square: String.fromCharCode(97 + file++) + (8 - rank),
          name:
            (piece === piece.toUpperCase() ? "w" : "b") + piece.toUpperCase(),
        });
      }
    }
  });
  return (
    <svg
      viewBox="0 0 160 160"
      width="160"
      height="160"
      className="mini-board"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={"mini-clip-" + clip}>
          <rect width="160" height="160" rx="6" />
        </clipPath>
      </defs>
      <g clipPath={"url(#mini-clip-" + clip + ")"}>
        {Array.from({ length: 64 }, (_, i) => {
          const square =
            String.fromCharCode(97 + (i % 8)) + (8 - Math.floor(i / 8));
          return (
            <rect
              key={i}
              x={(i % 8) * 20}
              y={Math.floor(i / 8) * 20}
              width="20"
              height="20"
              fill={
                highlights.includes(square)
                  ? "#cbdc86"
                  : (i + Math.floor(i / 8)) % 2
                    ? "#86a28a"
                    : "#edf0db"
              }
            />
          );
        })}
        {pieces.map((piece) => (
          <image
            key={piece.square}
            x={(piece.square.charCodeAt(0) - 97) * 20}
            y={(8 - Number(piece.square[1])) * 20}
            width={20}
            height={20}
            href={`/pieces/standard-v1/${piece.name}.svg`}
          />
        ))}
      </g>
      {highlights.map((square) => (
        <circle
          key={square}
          cx={(square.charCodeAt(0) - 97) * 20 + 10}
          cy={(8 - Number(square[1])) * 20 + 10}
          r="3"
          fill="#294b36"
          opacity=".45"
        />
      ))}
    </svg>
  );
}
