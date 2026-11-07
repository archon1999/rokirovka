# Typography, footer and Material UI review

Reviewed on 2026-10-30 against local commit `bbfc488`.

## Type system

Source Serif 4 gives the main headings, reader chapter titles and wordmark a book-like character suited to a chess learning library. Inter carries paragraphs, navigation, forms, compact card headings and move lists. Card titles remain sans serif so dense lists of players and games stay easy to scan. Ratings, clocks and move lists use tabular numerals.

- `@fontsource-variable/source-serif-4` 5.3.1 and `@fontsource-variable/inter` 5.3.0 are pinned and served locally. Both use SIL OFL; see [third-party credits](third-party.md).
- Main headings scale from 32 to 48 px; the home headline has a separate responsive scale. Reading text is 16 px with 1.85 line height, reducing to 15 px on narrow readers. Metadata stays smaller than body text.
- Font tokens live in the MUI theme and CSS custom properties. Old Manrope/DM Sans dependencies and CSS references are removed.
- Browser font loading was checked with Uzbek punctuation, including `O‘zbekiston` and `G‘alaba`.

The user's existing project sources were consulted: cp.uz uses Public Sans, Deenly pairs Public Sans with Barlow, and KEPScience pairs Onest with Literata. Those projects informed the restrained interface and serif/sans hierarchy; no Figma design was supplied. Primary font references: [Adobe Source Serif](https://github.com/adobe-fonts/source-serif) and [Inter](https://rsms.me/inter/).

## Material UI audit

Existing MUI forms, dialogs, menus, alerts, pagination and navigation controls were retained. The remaining custom control and surface sites were migrated:

| Area | Result |
| --- | --- |
| 25 native button sites | `ButtonBase` for filters, study answers, replay moves and engine variations |
| 47 card/panel sites | `Paper`, preserving the original section/article/aside or router-link semantics |
| Study figures, resource entries, PGN disclosure | Three additional `Paper` conversions with `figure`, `article` and `details` semantics |
| 64 table element sites | `Table`, `TableHead`, `TableBody`, `TableRow` and `TableCell`; accessible scrolling stays in `TableContainer` |
| Shared UI | `Typography`, `Chip` and `LinearProgress`; the goal selector uses `TextField select` and `MenuItem` |
| Shared icons | MUI `SvgIcon` with the existing Lucide geometry, outline fill and explicit dimensions |

All authored interface controls use MUI. The follow-up control pass replaces native disclosure summaries with a shared MUI `Accordion`, the hidden PGN upload with `InputBase`, the reader's progress indicator with `LinearProgress`, and remaining fieldsets with `FormControl`/`FormLabel`. Loading states also use real MUI components instead of imitating their class names. Semantic content markup and the specialized chess board remain HTML/SVG.

Tournament scheduling uses MUI X `DateTimePicker` instead of a native `datetime-local` input. The shared Day.js localization provider supplies Uzbek calendar names and control labels; theme defaults use a 24-hour clock and `DD.MM.YYYY` dates. The accessible section-based field shares the application's input styling in both themes. Empty or invalid schedules cannot be submitted, and local times are serialized to UTC without a timezone shift. Future frontend work follows the same rules in `frontend/AGENTS.md`.

Elevated surfaces share the existing soft shadow tokens. The Paper rules preserve intentional colored surfaces, including the dark green Storm card. Result chips render as spans so row flex rules cannot stretch them. Keyboard focus is visible on Material button primitives.

## Footer

`SiteFooter` uses Material layout, typography, lists, links and a top-return button. Fourteen navigation destinations are grouped under Ta’lim, Mashq va o‘yin, and Shaxmat olami. FIDE and Lichess credits link directly to their sources. Desktop, tablet and phone layouts have separate arrangements; focused board/training routes keep their existing footer behavior.

Thirty-three superseded footer CSS rules were removed so the old panel and column styles no longer compete with the new component.

## Verification

- MUI control follow-up (2026-11-07): 115 frontend tests passed; TypeScript and production build passed. Twenty-four skeleton/theme/viewport combinations passed without JavaScript errors, horizontal overflow, or active placeholder buttons. Browser checks also covered Uzbek desktop/touch date pickers at 320/375/1440 px, invalid/empty schedules, UTC preservation when creating/editing, schedule removal, repeated PGN file upload, all six disclosures, keyboard toggling, mobile chapter navigation, and knowledge-check answers. Temporary harness pages were removed after verification.
- Frontend: 44 tests passed in six files; TypeScript and production build passed; dependency audit reported zero vulnerabilities.
- Nineteen workflow checks passed: lesson completion and persistence, book saving, goal preference saving, study replay/castling, a real local board move, rating table, analysis variation/restore, PGN disclosure, footer navigation/top return, real font loading and official photographs. No JavaScript errors were observed.
- The layout sweep covered 321 route/state/viewport/theme combinations: all route families, six player profiles, four event pages, active training/game/tournament states, all 30 lessons and 15 guides, and anonymous/auth pages. The only two reported layout issues were the same anonymous 320 px header overflow in light/dark mode. A narrower wordmark treatment fixed it.
- A subsequent 14-case header check covered 320, 360, 375, 768, 1024, 1280 and 1440 px in both themes with no overflow or JavaScript errors. Visible icon outlines and dimensions also passed.
- Home, footer, library, learning roadmap, guide reader, player profile, famous games, analysis and dashboard screenshots were visually reviewed. Runtime reports and captures remain in ignored `output/playwright/`.

Browser writes used a separately identified QA guest. Its progress, preferences, bookmark and temporary game/training records were removed after verification with a database backup and ownership checks. Accounts 4 and 14 and the curated content were preserved.

A comparison of 33 database tables with the pre-QA backup confirmed the original data was unchanged. Only the automatic world-rating cache timestamps (`checked_at` and `next_refresh_at`) advanced on two lists; session records were excluded from the comparison.
