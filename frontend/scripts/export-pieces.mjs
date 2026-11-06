import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultPieces } from "react-chessboard";
import { mkdir, readFile, writeFile } from "node:fs/promises";

// Keep previews visually consistent with the interactive board without loading
// the drag-and-drop board library on pages that only need static thumbnails.
const destination = new URL("../public/pieces/standard-v1/", import.meta.url);
await mkdir(destination, { recursive: true });
for (const [name, Piece] of Object.entries(defaultPieces)) {
  let svg = renderToStaticMarkup(
    createElement(Piece, { svgStyle: { width: 45, height: 45 } }),
  );
  if (!svg.includes("xmlns="))
    svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  await writeFile(new URL(name + ".svg", destination), svg + "\n");
}
const license = await readFile(
  new URL("../node_modules/react-chessboard/LICENSE", import.meta.url),
  "utf8",
);
await writeFile(
  new URL("LICENSE.txt", destination),
  "SVG pieces exported from react-chessboard 5.12.1 defaultPieces.\nhttps://github.com/Clariity/react-chessboard\n\n" +
    license,
);
