# Navigation and responsive interaction review

Reviewed locally on 2026-10-30 at `http://127.0.0.1:5186`.

## Changes

- Returning from a detail page restores the catalog's scroll position and focuses the original link, including when catalog content loads asynchronously. New page/workspace navigation starts at the top; filters preserve the current position. Chapter hashes have separate history positions because native anchor links retain the browser history entry's React Router key. Restoration stops when the user interacts and has a bounded retry window.
- Removed obsolete sticky-header offsets from document anchors, reader/curriculum sidebars, setup panels and catalog sections. The header continues to scroll with the document. Reader chapter links now focus labelled sections; the mobile contents panel closes after choosing a chapter, and both contents lists identify the current section.
- Saving a guide or book updates its state, saved counts and selected list in place. Creating the first guest profile no longer replaces an open article with a loading screen. Catalog bookmark overrides survive filtering a card out and back in. Temporary save/copy failures use the existing MUI toast; content load failures retain retry controls.
- Mobile header controls have larger touch targets. Theme selection is available inside the drawer, reducing header crowding. Navigation calls the FIDE page “Jahon reytingi” consistently.
- Master-game collections have icons, counts and clear selection states. Phones use a horizontally scrollable collection row; desktop uses four columns and intermediate screens two. A directly linked collection scrolls into view horizontally without moving the page vertically.
- Fixed the mobile rating table's rank header width so the player column has adequate space. Expected ratings also display their monthly baseline on phones; zero change labels no longer repeat unnecessary information. Desktop retains all columns.
- The race creation panel aligns with the shared content width and explains the invitation step. Room loading has a visible state. Race/tournament copy and action feedback uses toasts; tournament details have a list back link. An active tournament game has a clear board action. Mobile standings keep rank, player and points visible, with Buchholz/wins/byes below the name.
- Authentication reads the latest CSRF cookie, with the existing response token as fallback. This recovers when an initial session read fails and handles token rotation across tabs without weakening CSRF or rate limits. Successful session updates clear stale session-read errors. HTML 403 and request-limit failures have specific Uzbek messages. Django signup email/password rules remain in force and now explain failures in Uzbek.

## Verification

- Browser navigation covered every public content detail at widths 1440 and 390: 30 lessons, 15 guides, nine player profiles, 24 competition details, 14 study previews and 35 master-game analyses, plus 17 root/error route types. All 288 page checks completed without a page error, document overflow or clipped action label.
- Desktop main/More navigation and mobile drawer links were clicked. Header layout passed at widths 320, 390, 768, 1050, 1180 and 1440; its height is 60 px on smaller screens and 64 px on larger screens. The logged-out header also passed at 320. Light/dark drawer operation and keyboard search-result navigation were exercised.
- Catalog → article → Back restored an observed 906.5 px scroll position and its original link. Forward, native chapter Back/Forward, restoration from the top of a catalog, mobile contents closing, chapter focus and anchor offsets passed. The tested chapter appeared about 39 px below the viewport top.
- Bookmark tests covered guest creation, article DOM/scroll retention, book save/remove without catalog refetches, saved counts, filtering/reinserting a saved guide and a simulated failed save. Guest conversion, logout/login, retained bookmarks, password visibility, invalid credentials, localized weak-password validation and recovery from a simulated failed initial session read passed.
- All four master collections returned their expected 7/6/7/8 records. Study filters returned six endgame, eight master-game and 14 total lessons. Curriculum expansion/collapse, empty search/reset, all six rating discipline/category combinations and rating search/reset were exercised. Mobile rating tables were inspected at 320 and 390. FIDE source refresh can still show its existing stale-cache notice when the external source is unavailable.
- Two isolated browser profiles created/joined a race, verified the two-player start requirement and entered focused boards after the shared countdown. The same profiles created/joined a one-round tournament, opened their games, played four legal moves to checkmate and verified final standings. The losing participant reviewed the finished game with native Stockfish and completed its private practice checkpoint.
- Backend: 116 tests passed; Ruff check and formatting check passed. Frontend: 66 tests passed, including cookie-token rotation, HTML 403 and request-limit coverage. The final TypeScript/production build passed after the navigation fixes.

Screenshots, scripts, browser state and detailed crawl reports remain ignored under `output/`; no session credentials are committed.

## Local data

Backups were taken before this pass and before QA cleanup. Cleanup removed only the two explicitly created QA accounts, their tournament/game, race/two runs, private study session, bookmarks and server sessions. Comparison with the initial backup found zero deleted pre-existing rows and zero modified pre-existing rows across the 22 recorded tables. Three drill attempts and one training run created during concurrent app use were retained. Development servers remain running. This pass made no remote push or deployment.
