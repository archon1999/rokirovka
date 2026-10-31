# Centered chess game workspace · 2026-11-01

The game page previously gave all remaining width to a single notation panel, leaving the board against the left side of the content. Desktop play now uses equal side rails around a height-limited board. At 1000 px and above the board is exactly centered within the shared content width, independently of the number of moves.

The left rail holds game status, color/increment information, board rotation, PGN download and game actions. Invitation and finished-game actions appear before secondary tools so the primary action remains visible. The right rail holds notation and permanent replay controls. Notation scrolls inside its panel as the game grows.

Live games can be browsed without sending moves: selecting an earlier move disables board input and shows “Tarix ko‘rinishi”. The live-position button or End returns to the current server position. Left/right, Home/End and F support navigation and rotation. These shortcuts ignore the board's own keyboard navigation, editable fields, sliders and dialogs. The game clock continues while browsing history.

Below 1000 px the board stays centered above a compact action row and notation. Short landscape screens use the board beside the controls, with both clocks in a compact row. Resignation retains its confirmation dialog. The loading skeleton uses the same grid and board dimensions.

## Verification

- 101 frontend tests, TypeScript and the production build passed. No backend/API, engine or content changes were required. The backend image must nevertheless be rebuilt with the new frontend index because document metadata uses that file.
- Real Chrome interaction used a separate `board-qa.localhost` session, leaving the user's `127.0.0.1` session intact. Computer play returned genuine Stockfish replies to e4 and a touch-tapped Nf3. Live history, return-to-live, Home/End, rotation, resignation cancellation, a finished game, local white/black moves and a waiting friend invitation were exercised. No browser console errors were recorded.
- Desktop board center error was 0 px at 1024×768, 1280×720, 1440×709 and 1920×1080. Left and right rails had equal widths. Phone portrait center error was 0 px at 320×568, 375×667 and 390×844. Those phones and 667×375 landscape had no document overflow with the tested move list; notation itself remains scrollable.
- With only the QA game's API response held temporarily, the loaded board and skeleton both measured x=380, y=138, 680×680 at 1440×900. Interception and touch emulation were cleared, and the viewport override was reset after testing.
- Screenshots and measurements are under ignored `output/centered-game-*`. The final screenshot uses the ordinary 1440×709 browser viewport.
