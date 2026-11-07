# Third-party components and data

- Django: BSD; Django REST Framework: BSD. Installed dependencies are declared in backend requirements.
- NetworkX 3.5: BSD-3-Clause; minimum-weight matching is used for friendly tournament pairings. https://networkx.org/
- python-chess: GPL-3.0-or-later. https://github.com/niklasf/python-chess
- Stockfish: GPL-3.0. https://github.com/official-stockfish/Stockfish. The install command retains the release files and its license/source URL; the installed binary is excluded from Git. Container installations use their distribution's Stockfish package.
- React: MIT; MUI and MUI X community date pickers: MIT; Day.js: MIT; react-chessboard: MIT; chess.js: BSD-2-Clause; Lucide: ISC. Installed frontend versions are pinned in package-lock.json.
- Static board previews use SVG pieces exported from the installed react-chessboard `defaultPieces`, with the package license in `frontend/public/pieces/standard-v1/LICENSE.txt`. Recreate them with `node frontend/scripts/export-pieces.mjs`; preview pages do not load the interactive board library.
- Source Serif 4 (Adobe) and Inter (Rasmus Andersson): SIL Open Font License, served locally through pinned `@fontsource-variable/source-serif-4` and `@fontsource-variable/inter` packages. Their license files ship with the packages. Typeface sources: [Source Serif](https://github.com/adobe-fonts/source-serif), [Inter](https://rsms.me/inter/). The previous Manrope/DM Sans packages are removed.
- Lichess puzzle export: CC0-1.0, https://database.lichess.org/. Each imported puzzle retains its game source URL. Curated database manifests and snapshots are under content/.
- FIDE ratings and tournament results: factual data from linked official profiles and reports. Monthly periods, provisional expected values and retrieval times are retained. Six unmodified player photographs are sourced from the official FIDE profiles, with source credit on the player pages and in `content/player-profiles.json`; photograph copyright remains with the respective owners. These photographs have no asserted CC0 license. Commercial book covers are not reproduced.

Original lesson text, composed exercises, descriptions and SVG motifs are authored for this project. Publisher and video links open the official external sources. Follow each dependency's license when distributing the application or its binaries.
