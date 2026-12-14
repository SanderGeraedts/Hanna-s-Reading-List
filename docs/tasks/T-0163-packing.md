---
id: T-0163
title: "Add Packing: a month's finished books into a snug box, stacked in the attic"
description: "A packing puzzle on the Games page: books sized by pages in their spine colours, a few reading things, a box made to fit; packed boxes get a label in the attic."
status: Done
size: full
depends_on: [T-0162]
decisions: [D-0002, D-0107, D-0129]
raised_on: 2026-12-05
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/332"]
---

# Goal

Hanna's choice of 5 December 2026 (same handover line as T-0162).

- A month's **finished** books (each once) go into one box: a book piece is 4 cells long and 1–3
  thick (up to 350 pages, up to 700, more), in its spine colour with its accent band; flat or on
  its side (↻ Turn, or R). A few reading things fill the gaps: mugs, bookmarks, candles.
- **Snug and always solvable:** the packing is built first (flat stacks as high as a book is
  long, standing books, fillers on top of stacks and at the end of each layer, layers making the
  box about square) and the box drawn around it, so every cell is filled exactly when every piece
  is in. The same month and books always give the same box.
- A month is ready from the 1st of the next month; every earlier month with a finish can be packed.
- No timer; a piece that doesn't fit slides back; one dragged out of the box goes back to the
  table; 💡 Hint shows a piece and where it can go. Drag, tap the piece then the cell for its
  top-left corner, or Enter on a piece then arrows and Enter on the box.
- Packed: the lid closes with its label ("November 2026"), the box stacks in the drawn attic; tap
  a box to see its books (they open the book).
- Saved in the extras entry (D-0107) as `pack: ['2026-11', …]`, merged as a union; a halfway box
  stays on this device.

# Done when

`pnpm exec vitest run src/lib/packing.test.ts src/components/games` passes (ready months, books of
a month, thickness, every box for 1–20 books covered exactly once and about square, the solution
places legally, fits/hint, clean/merge/save-back, packing a month to the end by keyboard and
opening it in the attic, a piece that doesn't fit); and Hanna has packed a month in the local app
and says it is right.

# Notes

- Logic: `src/lib/packing.ts`. Component: `src/components/games/PackingGame.tsx`.

# Design

Built from Hanna's grilled choices. UX review after the build is still to do.

# Test

# Log

- 2026-12-05 developer: built Packing (box built from the packing so it always fits, books by pages and spine colour, mugs/bookmarks/candles, turn, drag/tap/keyboard, hint, lid with label, attic with the books of each box, `pack` extras key as a union, halfway box on the device); packing.test.ts 18 passed, GamesPage packing tests pass; full run `pnpm exec vitest run --exclude ".claude/**"`: 491 files passed, 2 skipped, 6069 tests passed, 23 skipped; `pnpm exec tsc --noEmit` clean. Remaining: Hanna packs a month in the local app; UX review; not pushed.
- 2026-12-05: Hanna tried it in the local app and said push; it goes live in one squashed PR with the village, Tidy up and the Games page.
- Remaining: the UX designer's review after the build; Hanna checks it on the live site.
- 2026-12-09 ux-designer: reviewed: changes needed: by day the box view's ← All months / Hint / Turn / Take it out and the "still to pack" line are unreadable on the lilac wallpaper (1.2–1.6:1); on a phone the box area blocks scrolling and pieces are about 29 px; months list oldest-first with the attic far below, and the Games dot never goes away. Fixes in T-0176 (Hanna: no dot for Packing).
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
