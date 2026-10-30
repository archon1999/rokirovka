# Page skeleton parity

Reviewed locally on 2026-10-30 at `http://127.0.0.1:5186`.

## Implementation

- Replaced the generic grid of 210 px blocks throughout the app. Each page family now has its own MUI skeleton: curriculum/sidebar/expanded stage, lesson/article/exercise board, guide cards and reader/contents, library guides and resource entries, player profiles and season events, ratings/results tables, master collections/featured game/cards, study lists/previews, dashboard/learning plan, authentication forms, setup forms and focused game workspaces.
- Skeletons reuse the real layout classes, columns, responsive breakpoints, padding, radii and surfaces. Text placeholders inherit the surrounding font and line height. Square board placeholders use the same board containers and viewport sizing as the live boards. Mobile tables retain the same visible columns as their loaded versions.
- Shared static page titles/descriptions live in `shared/pageIntros.ts` and supply both actual headings and route placeholders. Hidden text inside MUI skeletons preserves wrapping for these known headings. Dynamic content lengths and list counts remain estimates until their response arrives; the placeholders do not claim zero layout shift for every possible response or error notice.
- Moved route suspense inside the shared layout. Header, footer and the main container stay mounted while a page module loads. Authentication uses the same extracted `AuthLayout` around both the skeleton and the form. Home sections now reserve space for their independently loaded material; saved/tab counts, alphabet/category filters, study counts and educational-game statistics have matching placeholders.
- Temporary search results use the same row layout. Keyboard selection skips placeholder rows. Loading groups identify themselves as busy, hide decorative placeholders from accessibility navigation and do not accept pointer interaction. Reduced-motion preferences disable wave animation in both themes.

## Verification

- Controlled browser requests held each API response while capturing the skeleton, then released the real response and captured the ready UI. The comparison covered 17 public/auth page types and 10 authenticated/workspace page types at widths 1440 and 390: 54 paired checks, with no document overflow or page runtime errors in the completed comparison runs.
- Game, puzzle, study and educational-game board rectangles matched exactly in all eight desktop/mobile comparisons: x, y, width and height differences were all zero. Public lesson/study/analysis board widths and heights also matched; variable article content can move a board that follows the text on mobile.
- A delayed lazy page module retained the exact existing header DOM node and the same 1240 px curriculum container. Dark skeletons passed at 1440, 390 and 320. The reduced-motion animation name was verified as `none`. A simulated failed guide request removed the skeleton, displayed retry, and recovered to actual cards after retry.
- A disposable guest profile created a local game, puzzle run, study session, educational drill, race room and tournament through the UI. The local game was played to checkmate to exercise the finished-game review page. Test entities were isolated from existing users.
- All 66 frontend tests passed, as did TypeScript and the final production build. The build reports a 674 kB entry chunk (202 kB gzip), above its 650 kB warning threshold; route placeholders are deliberately available before the page modules. Screenshots, network-gating scripts, browser state and detailed geometry reports stay ignored in `output/`.

Backups bracketed browser QA. Cleanup removed only the disposable guest and its local game, tournament, race/two runs, study session, drill and server session. Comparison across the existing application tables found no deleted or modified pre-existing rows and no leftover QA records. The development servers remain running.

No backend behavior, content records, production deployment or remote push was changed by this pass.
