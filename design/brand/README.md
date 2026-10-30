# Rokirovka · logo v1

The custom monogram combines an **R**, the battlements of a **rook**, and a **king in negative space**. The rook surrounds the king, referring to the cooperation and protection in castling. It uses a single filled silhouette with an open counter; no outline or background is needed.

The Imagegen concept is preserved in `rokirovka-concept-v1.png`. The finished, clean vector version is shown in `rokirovka-identity-v1.png`. The production mark was drawn as a compact SVG path; the wordmark uses outlined Source Serif 4 at weight 650 with optical spacing. Outlined exports require no installed or externally loaded font.

Assets live in `frontend/public/brand/`:

| Asset | Use |
| --- | --- |
| `rokirovka-logo-v1.svg` / `.png` | Horizontal identity; transparent, 1440 px PNG |
| `rokirovka-logo-white-v1.svg` | Reversed horizontal identity on dark backgrounds |
| `rokirovka-mark-v1.svg` / `.png` | Standalone green mark; transparent, 1024 px PNG |
| `rokirovka-mark-white-v1.svg` | Reversed standalone mark |
| `rokirovka-mark-ink-v1.svg` | Single-color dark mark |
| `rokirovka-avatar-v1.svg` / `.png` | Green square avatar/app tile; 512 px PNG |
| `favicon-v2.svg` | Transparent browser icon with light/dark color-scheme support |

Primary green: `#285D4B`. Wordmark ink: `#1D272D`. Light presentation background: `#FAFAF7`. The live inline mark inherits the site's theme color. Leave at least one king-cross width of clear space around the mark. Use the full wordmark at readable sizes and the standalone mark for compact icons.

The shared `Brand` component now renders this mark in the header, footer, drawer and auth shell. The document references `favicon-v2.svg`, which has no tile or background. Its new URL refreshes the previously cached favicon. The earlier tile icon is retained at its original path. Existing project typography remains the live wordmark.

Verified locally on 2026-10-30: headers at widths 320, 390, 768, 1180 and 1440 had no overflow and kept their existing 60/64 px height. Light/dark variants, authentication placement, SVG loading and transparent PNG exports were inspected. Logo QA created no accounts or game records. No deployment or remote push was performed.
