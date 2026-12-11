---
id: T-0187
title: "Build village shops from finished books, ten books a shop, one street per reading year along the lane"
description: "Every finished book (sleep reads half) adds a piece to a village shop; 10 pieces a shop, a different shop each time with a felt shopkeeper; per reading year, back in time, along the village lane with a signpost per year; tap a shop for its shopkeeper and the 10 books that built it."
status: Done
size: full
depends_on: [T-0173]
decisions: [D-0002]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

Like the cottage builder (`src/lib/cottage.ts`), but for **every finished book**. Worked out from
her books only: nothing new saved (a device "seen" mark for the pop-in, like the cottages, is fine).

- **Counts**: every finish day of every book (pile, Someday, re-reads, audiobooks); a sleep read
  (`sleepReadIds`, src/lib/sleepSeries.ts) counts as **half a piece**. A pile book builds both its
  cottage piece and a shop piece.
- **10 pieces per shop**: foundation, walls, door, big window, awning, sign, window display,
  lamp, flower boxes, shopkeeper moves in. Halves: a piece shows once a whole piece is reached.
- **A different shop each time** in a fixed order: bakery, bookshop, tea room, florist, toy shop,
  ice-cream parlour, cheese shop, sweet shop, hat shop, music shop (more is fine); after the list,
  repeat in new colours.
- **One street per reading year, back in time**: each year's finishes build that year's shops
  (count restarts on 1 January); past years full, the current year shows the shop in progress.
- **On the village lane** (`src/lib/villagePage.ts`, the Village page from T-0173): shops stand
  along the same winding lane as cottages, with a **signpost per year**.
- **Tap a finished shop**: its felt shopkeeper (a new felt villager fitting the shop, e.g. bear
  baker, owl bookseller) says hello and a small card lists the 10 books that built it with finish
  dates. The shop in progress shows which piece is next.
- Defaults: new piece pops in on the next village visit (like cottage pieces); the dashboard
  village strip also shows the shop in progress; reduced motion respected; phone width works.

# Done when

Tests for counting (every finish, re-reads, sleep halves, per-year restart), shop order/pieces and
the per-year layout on the lane pass; full vitest, build and `harness check` pass; Hanna tries it on
demo data at phone and computer width and says it's right.

# Test

- `pnpm exec vitest run src/lib/shops.test.ts src/components/VillagePage.test.tsx src/lib/villagePage.test.ts src/components/VillageCard.test.tsx`:
  `Test Files  4 passed (4)`, `Tests  58 passed (58)`.
- `pnpm exec vitest run --exclude ".claude/**"`: `Test Files  535 passed | 2 skipped (537)`,
  `Tests  6509 passed | 23 skipped (6532)`.
- `pnpm exec tsc --noEmit -p .`: no output (clean).
- `pnpm run build`: `✓ built in 1.70s` (`src/routeTree.gen.ts` restored: line endings only).
- `pnpm exec harness check`: decisions, engineers and generated files ✓; `✗ tasks: docs/tasks/index.md
  is out of step` because the index doesn't list T-0186/T-0187 yet (already so at ce677ed; the lead
  regenerates it at merge, as agreed).

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat), she approved the plan.
- 2026-12-10 developer: built on branch `village-shops-2026-12-10` (local only, no PR).
  `src/lib/shops.ts`: every dated finish of every book up to today (re-reads and audiobooks too; a
  sleep read from `sleepReadIds` is half a piece, counted in halves so no rounding), 10 pieces a
  shop, 10 shops in the fixed order then round two with new colours and a new shopkeeper name,
  one street per reading year (restarts on 1 January; past years keep only finished shops, this
  year has the shop in progress), a device "seen" mark (`shops.seen`) for the pop-in.
  `villageLane` in `src/lib/villagePage.ts` puts a signpost at the top of each year and this year's
  shop in progress first, and mixes finished shops with cottages and treehouses by finish day.
  `ShopArt.tsx` draws the shop piece by piece (dashed next piece, emoji window display, sign word)
  with the felt shopkeeper in the doorway; four new felt animals in `VillagerArt` (bear, cat, fox,
  squirrel). Village page: one tap on a shop brings out the shopkeeper's hello and the card with
  the books and finish days (sleep reads marked half); the shop in progress says what comes next;
  a new piece pops in once (not with reduced motion) and a newly opened shop's keeper waves by
  itself. Dashboard strip: a line "The bookshop: 3 of 10 pieces" with a small drawing.
  Choices beyond the spec: finishes without a kept day build nothing (no year to put them in);
  a past year's leftover pieces don't carry over; a book that crosses the line after a half
  finishes that shop and the leftover half carries into the next; on the same day a shop stands
  after that day's cottages and treehouses; shopkeepers: Bruno the bear (bakery), Ottilie the owl
  (bookshop), Clementine the cat (tea room), Hettie the hedgehog (florist), Felix the fox (toy
  shop), Sasha the seal (ice cream), Monty the mouse (cheese), Sukie the squirrel (sweets),
  Rosalind the rabbit (hats), Wilfred the badger (music). Checks: see *Test*.
- Remaining: Hanna's check in the local app
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
