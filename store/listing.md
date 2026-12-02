# Slide & Stack: Block Puzzle

**Slide a Row. Make Room.**

Place blocks, clear lines, and slide rows in a relaxing offline puzzle.

Slide & Stack is a relaxing offline block puzzle on an 8×8 board. Drag glossy blocks into open spaces, clear complete rows and columns, and build combos to beat your best score. Earn a slide by clearing lines, then shift a row to make room for your next piece. Play at your own pace and resume your saved run.

Category: Game → Puzzle. Search terms include block puzzle, offline puzzle, 8×8 grid, clear rows and columns, combos, slide rows, and high score. Name clearance and search rankings are unverified.

## Artwork and screenshot capture

The 512 × 512 store icon is in `assets/icon.png`. The adaptive foreground keeps the sliding row within the mask safe zone. `feature.png` is the 1024 × 500 feature graphic. Regenerate both with `npm run assets`.

Five portrait gameplay screenshots await device capture. Use a disposable checkout for the following fixture injection. Keep the release checkout clean.

1. Generate real reachable positions with `node scripts/showcase.ts > showcase.json` (use UTF-8 output). Each entry records its seed, complete move history and exact board.
2. In the disposable checkout, replace the initializer's `ref.current=p` immediately before `display(p);go("home")` (after formatting, these are separate lines) with `p.run = require("./showcase.json").slide.run; p.best = p.run!.score; p.tutorial = true; ref.current = p`. Choose the relevant entry below. Restart the Android client after changing entries.
3. Use Continue and open slide selection for **Slide a Row. Make Room.** Use the `cross` position and its indicated move for **One Move. Two Clears.** Use the `combo` position and its indicated move for **Keep the Combo Going.** Capture the board during score feedback. For **Beat Your Best Score**, use the `best` position, then play its indicated move to reach Results. For **Play Offline, At Your Pace**, use `offline`, close to Home, disconnect the device after the bundle has loaded, and continue the run.
4. Capture the real display in portrait with the Android screenshot shortcut. Crop only system chrome if needed. Apply captions outside the board and export five individual images. Verify the board, score and charge remain readable at listing size.
