# Analysis variations review

Local improvement pass on 2026-10-29, following the [content review](content-review.md).

## Variation tree, puzzle controls and race update · 2026-10-31

Analysis now keeps a legal move tree rather than a single saved alternative. Playing a different move adds a sibling; nested continuations and separate Stockfish lines remain selectable. The first continuation stays the main line. Branches can be folded, and the active move scrolls inside the notation panel. Arrow keys, Home/End and replay follow the selected branch. Returning to the source's teaching position selects a node on the main line without deleting alternatives.

PGN import retains recursive annotation variations, comments and NAGs after server validation. The client checks its main line against the server's parsed moves and rejects a mismatch. PGN export writes the whole tree, including FEN setup and annotations, regardless of the current cursor. Limits are 600 half-moves per path, 3,000 added nodes and 32 nested imported variations. Drafts remain in page memory: download PGN before leaving or reloading the page. Source games are unchanged.

Ordinary practice, review, daily and Streak sessions wait for **Keyingi masala**. The previous automatic-next preference and switch have been removed, so a stored preference cannot override manual continuation. Storm and races still advance automatically after a completed position.

Legal drops now return acceptance to the board library. Asynchronous moves preview the legal player position while the server responds; the opponent reply then travels separately. Failed requests or incorrect answers restore the authoritative FEN. Piece travel takes 180 ms, independent of the 300 ms theme transition, and respects reduced motion. A new puzzle mounts a fresh board so unrelated positions do not animate into one another. Promotion, castling and en passant use chess.js legal moves.

Race rooms now have a starting grid, eight invitation slots, a synchronized countdown and a compact timer. Actual participant scores move knight markers along a shared score axis; the axis is a count of solved puzzles, not a fixed finish target. Place and distance to the leader use the server's score/mistake ranking. A successful move response updates the local participant before the next room poll. Final standings are shown only after the room has expired.

Verification: **89 frontend tests** and the production build passed. Real-browser checks covered three manually created branches, a nested branch, branch folding/return, two distinct Stockfish continuations, and actual PGN download/reimport retaining all three original branches. A native drag completed the first move of a five-half-move puzzle; both automatic opponent replies and timed continuation worked. An ordinary solved puzzle remained at position 1 for over two minutes, then advanced only when its button was clicked. An incorrect move returned its rook to the server position. A two-person test race showed acknowledged scores and finished standings. The analysis document matched the viewport in both axes at 390×844; the compact engine left 99 px for the variation list. The loading layouts follow the new notation, room grid and race console. QA guests and progress were isolated from existing local accounts.

The sections below are historical records of the earlier layouts and single-variation implementation.

## Workspace update · 2026-10-31

The analysis workspace now shares the site header's content width. Only the board and evaluation bar occupy the left side. Player names, Stockfish, replay controls, move navigation, board flip and the move list occupy one panel on the right. Import lives in a PGN/FEN dialog; source notes live in the About tab. Move numbers and white/black columns remain correct for a FEN starting with Black on a later full move.

Board dimensions come from the actual space below the heading, measured again on resize and font load. The desktop page does not scroll; the notation and source notes scroll within the console. On phones, the board and compact console stack within the same viewport. The header's collapsed top margin previously added 12 px to the document; the root now establishes a formatting context to keep that margin inside the page.

Stockfish is opt-in and refreshes automatically after a position changes. Requests are debounced and aborted on navigation; up to 48 exact FEN results are cached. Evaluation and best-move arrows only use results for the displayed position. Unknown scores are visually distinct from equality. The evaluation bar is a display scale, not a probability of winning. Replay supports play/pause, arrows and Home/End; F flips the board and L switches the engine. A tested variation can be resumed after returning to the main line. Drafts still live only in page memory, and exported PGN contains the current line.

Verification for this update: 72 frontend tests passed with one worker (the initial parallel run timed out in an unchanged, CPU-heavy PGN fixture test). Browser checks covered automatic engine analysis, variation/main-line return, keyboard replay after selecting a move, play/pause, PGN import, invalid FEN feedback and a Black-to-move FEN at move 17. Desktop document and viewport heights both measured 709 px, with content and header starting at x=100; a 390×844 phone viewport had equal page/viewport dimensions in both axes. The following sections describe the earlier implementation and checks.

## Learner-facing changes

- Playing the next recorded move advances the replay cursor without deleting the rest of the game or changing its result. Playing an alternative creates a local continuation. **Asosiy davomga qaytish** restores the original moves, source headers, result and cursor. Further exploration keeps that first snapshot intact.
- Each Stockfish suggestion opens on the board at its first move. The whole suggested continuation is available through the move list and replay controls, with the same return action. Castling, en passant and underpromotion are validated by replaying legal moves from the original starting position.
- The board shows whose turn it is and marks an explored variation. **Joriy FEN** follows the displayed position and supports copying or selecting its text. Copy/import/export confirmations use a snackbar, so they do not shift the board.
- Replay controls include the first and last position. Arrow keys move one half-move; Home/End jump to the ends. Text editing, dialogs and board-square keyboard navigation keep their own controls. The active move scrolls inside the move list without moving the page.
- Engine results are associated with their complete FEN. Changing position cancels a pending request and hides results from other positions; returning to the last evaluated position can reuse its result. Opening another source clears the original-line snapshot.
- Long imported player names wrap within the board column. Previously, unbroken PGN names could stretch a 320 px page to 856 px. The replay controls and FEN field also fit narrow screens.

Variations and the last engine result live in the current page's memory. Reloading or leaving the page does not save a draft; PGN export retains the current complete continuation. Restoring a line before export retains the imported headers and result. No source game is updated. This pass adds no dependency, API endpoint or database migration.

## Executed verification

- `scripts/verify.ps1` passed: Ruff lint/format, **79 Django tests**, production settings checks, dependency audit with **zero reported vulnerabilities**, **32 frontend tests** and a production build. The final CSS overflow fix also passed a fresh TypeScript/production build.
- Six new unit tests cover retaining the original line, castling, en passant, black-to-move underpromotion, illegal moves and invalid cursors.
- **20 real-browser workflow checks** passed with no JavaScript errors. They exercised source restoration, actual PGN download/reimport and metadata, clipboard copying, stable success feedback, keyboard focus isolation, native Stockfish suggestions, two variation previews, cancellation of a delayed native-engine response, move-list scrolling and source changes. The archive game contained 64 half-moves.
- **32 layout cases** passed with no overflow, unexpected error alerts or JavaScript errors: engine results, an explored variation, long PGN names and an actual black underpromotion at widths 320, 375, 768 and 1440 in both themes. Promotion used the board's real piece-selection dialog and retained move number `42...`.
- Desktop and phone screenshots were inspected for the board, variation controls, engine rows and long names.

Browser scripts, reports, downloaded PGN and screenshots are ignored artifacts under `output/playwright/review-v6-*` and `output/playwright/v6-*`. The isolated QA guest was removed after an SQLite backup; existing account ID 4 and all seeded content counts were preserved. The cleanup script and backup remain under ignored `output/cleanup_analysis_qa.py` and `output/qa-analysis-before-cleanup-*`.
