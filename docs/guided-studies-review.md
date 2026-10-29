# Guided studies and shared page UX

Reviewed locally on 2026-10-30. The application remains available at `http://127.0.0.1:5186`.

## Learning and content

- `/studies` contains 14 original Uzbek lessons and 39 checkpoints: eight master-game lessons and six endgame lessons. Master-game checkpoints reproduce positions from the existing sourced PGNs. Common theoretical positions and accepted endgame moves were cross-checked with the official Lichess Practice chapters and Syzygy; provenance is in `content/README.md` and the fixtures.
- Sessions save a private snapshot of the lesson and check moves on the server. Hints, wrong attempts, alternate accepted continuations, revealed solutions and independent first-attempt credit are separate. Answers and explanations are returned only after resolving the current checkpoint. Saved sessions resume at the same position; finished lessons become due for review after one day.
- Completed endgame lessons can start an unrated Stockfish game from an exact checkpoint, with the learner on the correct side.
- A participant can review a finished game, cache the Stockfish result and practice up to three selected decisions privately. Active games and spectators cannot access this review. Analysis samples at most 80 human decisions, retains the total and reports sampling; mate findings use a mate label instead of an artificial centipawn loss. This bounded search is a learning aid, not an exhaustive annotation service.
- The daily plan combines a lesson or saved session, five puzzles, and a master-game lesson. Topic selection uses each puzzle's latest untimed attempt among the most recent 300 attempts in 30 days, with at least five distinct positions before recommending a weaker topic. Timed runs are excluded from that estimate. Actual completions update the plan.
- Four themed collections organize existing scores: Uzbek wins (7), sacrifices (6), championship finals (7), rapid/blitz (8). All filters retain their URLs. Guided lessons are discoverable from matching game cards, analysis, the learning page, the footer, search and navigation.
- Added Madaminov, Omonova and Nadirjanova: nine profiles and 216 monthly rating snapshots in total. Six existing results now link to these profiles without creating duplicate rows. Competition totals remain 24 events and 49 selected results; existing game coverage remains 35 scores. No unverified personal usernames or portraits were invented.

## Page and notification behavior

- Ordinary pages, workspaces and the footer share a 1240 px content cap and common responsive gutters. Puzzle/play setup and topic sections now align with their headings; home sections no longer add a second horizontal inset. Article text and chessboards retain their own readable sizes inside the shared outer container.
- Main navigation displays five existing Lucide icons. The menu collapses at 1180 px to keep labels and account controls from crowding. The header scrolls with the page; its sticky positioning and scroll listener were removed.
- Curriculum accordion padding now targets the actual MUI ButtonBase root, fixing the flush icons and cramped text. Stage icons use the same subtle green treatment, with smaller, consistent titles and numeric progress.
- A shared MUI Snackbar provider displays temporary action feedback for games, studies, puzzle actions, lesson mistakes, profile settings and account actions. The knight drill's invalid-square message no longer inserts a full-width banner above the board. Toasts dismiss after 4.5 seconds, support manual dismissal and repeated identical messages, and fit narrow screens. Load failures retain persistent retry controls; teaching explanations remain readable in the lesson.
- Mobile competition results show each participant, category, score, award and source together. The full table remains available through an expandable section.

## Verification

- Backend suite: 114 tests passed. The 11 study/plan/personal-review tests passed again after the final engine-label change. Ruff check and formatting check passed. The existing randomized drill test now checks that a source belongs to the actual curated archive instead of assuming every source is on Lichess.
- Frontend: 63 tests passed; TypeScript and production build passed. Content checks replay every accepted move with chess.js, verify master checkpoints against PGN positions, confirm the composed mates and validate collection references.
- Playwright: all 14 lessons and 39 checkpoints were completed through the actual board UI. Wrong move, hint, alternate answer, refresh/resume, completion and starting/finishing an endgame against Stockfish were exercised.
- A four-ply local game was played to mate, reviewed with native Stockfish and converted into a private practice session, then completed. A five-puzzle practice run was solved on the board: automatic advancement worked for all five positions, the run ended at five, and the daily plan displayed three completed steps.
- 78 public-page combinations were checked: 13 routes, widths 1440/390/320, light/dark. Main/header/footer alignment and horizontal overflow checks passed. Mobile results and the expanded full table were exercised; collection selections, search and desktop/mobile navigation were verified. A 500 px scroll moved the header from y=12 to y=-488.
- The invalid-knight toast was checked for unchanged board geometry, repeat behavior, manual/automatic dismissal and mobile bounds. Screenshots and disposable QA scripts are ignored under `output/playwright/`.

## Local data and scope

The additive study migration and initial import retained all 31 pre-existing table fingerprints during the upgrade. Backups were taken before the upgrade, browser QA and QA cleanup. Only the explicitly created browser QA account, its two games and 15 study sessions were removed, along with its attempts and server session. All existing accounts remain. The later comparison showed no deleted existing rows; a legitimate practice run/attempt and corresponding rating change from concurrent app use were retained.

No production deployment, real account reset or remote push was performed. Docker/PostgreSQL and remote CI were not run in this local pass.
