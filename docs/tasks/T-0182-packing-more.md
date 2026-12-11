---
id: T-0182
title: "Pack holiday suitcases, choose Cosy or Tricky boxes with a perfect-pack star, and pick the tape"
description: "Packing extras: a suitcase after each holiday (holiday things as fillers, luggage tag in the attic), a Cosy/Tricky choice per box (odd shapes, fragile items, fewer fillers; a knot on the label), a gold star for a perfect pack, and a tape choice (brown, pastel washi, twine bow) shown on the box in the attic; plus bigger pieces on the phone (T-0176 item 6)."
status: Done
size: full
depends_on: [T-0176]
decisions: [D-0136]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

**Holiday suitcase**
- When a holiday (holiday mode, `src/lib/holiday.ts`) has ended, a suitcase waits in Packing with
  the books she finished on that holiday; fillers are holiday things (sunglasses, sun hat,
  passport). No finished books on the holiday → no suitcase.
- A packed suitcase stands in the attic beside the boxes with a luggage tag ("Holiday,
  12–19 Aug 2027") and travel stickers; tap to see its books.

**Cosy or Tricky, per box**
- Opening a month (or a suitcase) asks **Cosy** (as now) or **Tricky**.
- Tricky = an odd box shape (L-shaped crate, a divider, a corner taken by a lamp) + fragile items
  (teacup, snow globe: nothing heavy on top; some "this way up") + fewer fillers. A rope knot on
  a Tricky box's label. The box must stay solvable (test it).
- **Perfect pack ⭐:** every cell filled, nothing left out → gold star on the label (Cosy or Tricky).

**Decorating**
- After packing: tape choice: brown paper tape, pastel washi (a few patterns), or twine bow.
  The attic draws each box with its tape. Old boxes: plain brown; tap one in the attic to re-tape.

**Also:** T-0176 item 6: on a phone the pieces' table sits under the box at full width with bigger
cells, and a piece dropped about one cell off snaps to the nearest spot where it fits.

**Saving:** the extra per-box choices (tape, star, tricky) and packed suitcases go with the packed
months in the `games` field (D-0136), a few bytes each, read back safely by its cleaner (old saves
still load). Nothing changes on the server at Sander's home.

**Not doing:** series gift boxes, seasonal baskets, year trunk, stickers, wax seals, own labels.

# Done when

Tests for the suitcase list, Tricky boxes (solvable), the perfect-pack check and the saved
choices pass; build passes; Hanna tries it on demo data at computer and phone width.

# Log

- 2026-12-09 lead: grilled with Hanna; she said build.
- 2026-12-09 developer: built on branch packing-more-2026-12-09 (local only). `src/lib/packing.ts`: Tricky boxes made from the Cosy packing (a lamp in the top right corner with a teacup under it, the other layers end in two mugs, then fillers turn into crate wood until about half the Cosy count is left, mugs and candles with no book right on them become teacups and snow globes), `misfit`/`fits` with Tricky's rules (no book right on top of something fragile, a snow globe can't be turned, nothing on the crate), `snapSpot`, `booksIn`; the marks (tape, knot, star) and packed suitcases as one `~` entry in the `pack` list (old saves load unchanged; an older app drops only that entry, never a month; 84 bytes for a year of boxes with every mark and two suitcases). `src/lib/packingHoliday.ts`: the suitcase after a holiday. `PackingGame.tsx`: Cosy/Tricky choice, "Close the lid" once every book is in (the star only when nothing is left out), tape picker after packing and in the attic (re-tape), suitcases with luggage tag and stickers in the attic, holiday fillers (sun hat, sunglasses, passport), bigger cells on a phone (T-0176 item 6). Dev only: `?preview=holiday-over`. Also fixed: the open box's card in the attic had dark text on the night card. Decisions beyond the spec: see *Notes*. Check output in *Test*. Remaining: Hanna's local check at computer and phone width.

# Notes (developer, 9 December 2026)

Choices the spec left open, all reversible:

- **Where the choices are saved:** `pack` still lives in the extras entry (D-0136 point 4 moves it to the `games` field in a later task); the marks and suitcases ride inside it as one `~` entry, so they move with it. A letter per box: a–x = tape (none, brown, dots, stripes, checks, twine) × Tricky × star.
- **Perfect pack:** a box was always full once every piece was in, so a star needs a way to finish without everything: once every book is in, "Close the lid" packs it without the rest (no star).
- **Tapes:** brown paper tape; pastel washi in pink dots, mint stripes and lilac checks; a twine bow. Picking one is optional: a box without one stays plain brown.
- **Suitcases:** no tape (a strap and travel stickers instead); they don't count towards the attic's things. Only the current holiday is kept by holiday mode, so a suitcase not packed before she sets the next holiday is gone with it.
- **Snapping** works at every width, not only on the phone; the bigger cells are for 640 px and narrower.

# Test

Run on 9 December 2026, branch packing-more-2026-12-09:

- `pnpm exec vitest run --exclude ".claude/**" src/lib/packingMore.test.ts src/lib/packing.test.ts`: 2 files, 74 passed (Tricky solvable for 1–20 books in 4 months: exact cover, every piece legal one by one, the hint reaches a full box; fragile/upright/crate rules; perfect pack; snapping; suitcase list; saved choices, old saves, an older app's cleaner, two-device merge, caps, size).
- `src/components/games/PackingMore.test.tsx`: 6 passed (Tricky packed whole gets knot and star; Close the lid gives no star; a halfway Tricky box carries on as Tricky; tape after packing and re-tape in the attic; the suitcase packs, stands in the attic and opens; no suitcase while on holiday or without finished books). `GamesPage.test.tsx`: 8 passed. `devDemo.test.ts` (with `?preview=holiday-over`): passed. `colours.test.ts`: 221 passed.
- Size: "Packing marks: a year of boxes and two suitcases add 84 bytes to the extras entry (budget 5120 B)".
- Full run `pnpm exec vitest run --exclude ".claude/**"`: Test Files 521 passed | 2 skipped (523); Tests 6351 passed | 23 skipped (6374).
- `pnpm exec tsc --noEmit`: clean. `pnpm run build`: built (src/routeTree.gen.ts only changed line endings, restored). `pnpm exec harness check`: tasks, decisions, engineers, generated files all ✓.
- Looked at on the dev server (port 3100, demo data, `?preview=holiday-over`) at 1280 and 390 px: the attic with tapes, knots, stars and a suitcase; the open box with "Re-tape the box"; the Cosy/Tricky choice; a Tricky suitcase and a Tricky month (lamp, crate wood, teacup).
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
