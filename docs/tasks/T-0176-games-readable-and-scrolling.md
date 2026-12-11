---
id: T-0176
title: "Make the Games page readable by day and scrollable on the phone"
description: "Fixes from the 9 December UX review of the walled garden and Packing: readable buttons and hints on the lilac wallpaper, page scroll over empty board space, 44 px buttons, newest months first with the attic on top, and no Games dot for Packing."
status: Done
size: small
depends_on: []
decisions: []
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Goal

The UX review after the build (T-0162, T-0163; 9 December 2026) found problems Hanna will hit.

# To fix

1. Packing box view: ← All months / Hint / Turn / Take it out and the "still to pack" line are
   1.2–1.6:1 on the lilac wallpaper by day (`PackingGame.tsx:400-422`, `.btn.small`, `.muted` on
   `.tidy-play-head`/`.tidy-play-line`): put the header on a dark card like the walled garden's.
2. Faint grey text straight on the wallpaper (`PackingGame.tsx:67, 89`, `GardenGame.tsx:226`,
   `BookPostGame.tsx:81, 285`): use the wallpaper's dark grey; add a case to `colours.test.ts`.
3. `touch-action: none` only on draggable things (filled cells, placed garden things, Packing
   pieces), not on `.wg-board`, empty `.wg-cell`, `.wg-picture`, `.pk-svg`.
4. Packing: newest month first, attic on top, older months behind "Show older months", Pack-it
   buttons aligned right. **Hanna (9 Dec): no Games dot for Packing at all** (`src/lib/games.ts:50`).
5. `min-height: 44px` for ← All games, ← All months, Hint, Turn, 🌱 Open a packet (phone at least).
6. Packing on the phone: table under the box at full width with bigger cells; a piece dropped
   about one cell off snaps to the nearest fitting spot.
7. Garden: things drawn ~⅓ bigger (seed vs acorn), capital letter in the status line, a "put two
   the same together" hint while the board is empty, a dashed focus ring on placed things.

# Done when

`colours.test.ts` covers the wallpaper text; tests + build pass; Hanna checks Packing and the
garden on her phone in the local app.

# Log

- 2026-12-09 ux-designer: review findings (see T-0162/T-0163 logs).
- 2026-12-09 lead: Hanna chose "no dot for Packing".
- 2026-12-09 lead: built directly (branch games-fixes-2026-12-09): 1 header on a card; 2 wallpaper text in --header-muted (Book post line 285 sits on the cream panel, so it stays); 3 touch-action only on filled cells, placed things and pieces; 4 Packing newest first, attic on top, "Show older months", Pack-it buttons right, no Games dot; 5 44 px buttons; 7 things ⅓ bigger, capital in the status line, first-time hint, stronger focus glow. Not done yet: 6 (bigger Packing cells / snap on the phone). Targeted tests: 8 files, 263 passed; `tsc --noEmit` clean. Remaining: Hanna's local check; item 6.
- 2026-12-09 developer: item 6 built with T-0182 (branch packing-more-2026-12-09): on a phone (640 px or narrower) the box view is only as wide as the box, so the table sits under it at full width with bigger cells (a 8-wide box: about 40 px cells at 390 px); a piece dropped up to about a cell off snaps to the nearest spot where it fits (all widths). Tests in src/lib/packingMore.test.ts (snapSpot). Remaining: Hanna's local check.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
