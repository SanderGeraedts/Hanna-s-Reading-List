---
id: T-0164
title: "Add the Kitchen: a calm bake for every finished book, in her recipe book"
description: "A baking game on the Games page: each finished book unlocks a bake named after it in its cover colours; five calm steps; each bake goes into her recipe book."
status: Done
size: full
depends_on: [T-0162]
decisions: [D-0002, D-0107, D-0129]
raised_on: 2026-12-05
done_on: 2026-12-05
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/332"]
---

# Goal

Hanna's choice of 5 December 2026 (same handover line as T-0162).

- Every book finished from 2026-12-05 unlocks a bake named after it ("Lemon tart for <title>"),
  one of 14 recipes, always the same for the same book, in the book's cover colour and accent;
  her last 3 finishes before that day unlock one each, to start with.
- Five calm steps, no fail and no timer: the four ingredients into the bowl; stir in circles (or
  🥄 Stir); roll out the dough or pour into the tin (drag across, or the button); into the oven and
  out; decorate freely by picking a topping (sprinkles, berry, icing, mint leaf, sugar heart,
  chocolate curl) and tapping the bake, up to 12.
- Each bake goes into **My recipe book** with its book (newest first), its ingredients and its
  decoration.
- Saved in the extras entry (D-0107) as `bakes`: a 7-character key from the book id per bake, in
  baking order, with the decoration (3 characters a topping) on the newest 12; merged as a union.
- `latestBake(bakes, books)` is exported for the village bakery's window (Hazel the hedgehog);
  not wired here.

# Done when

`pnpm exec vitest run src/lib/kitchen.test.ts src/components/games` passes (what unlocks, the
name and recipe, five steps, the decoration code, clean/merge/save-back, the recipe book and
latestBake, the extras round trip, baking a book through all five steps into the recipe book); and
Hanna has baked one in the local app and says it is right.

# Notes

- Logic: `src/lib/kitchen.ts`. Components: `src/components/games/KitchenGame.tsx`, `KitchenArt.tsx`.
- Ingredients go in by tap (or Enter); dragging them is not built (stirring and rolling do drag).

# Design

Built from Hanna's grilled choices. UX review after the build is still to do.

# Test

# Log

- 2026-12-05 developer: built the Kitchen (bakes unlocked per finish from 5 Dec plus her last 3, 14 recipes in the book's colours, five steps, toppings, recipe book, `bakes` extras key, `latestBake` exported for the village bakery, not wired); kitchen.test.ts 8 passed, GamesPage kitchen test passes; full run `pnpm exec vitest run --exclude ".claude/**"`: 491 files passed, 2 skipped, 6069 tests passed, 23 skipped; `pnpm exec tsc --noEmit` clean. Remaining: Hanna bakes one in the local app; UX review; dragging ingredients into the bowl not built (tap/Enter only); not pushed.
- 2026-12-05: Hanna tried it in the local app and said push; it goes live in one squashed PR with the village, Tidy up and the Games page.
- Remaining: the UX designer's review after the build; Hanna checks it on the live site.
- 2026-12-05 developer: taken out again at Hanna's request, with her saved data (T-0166).
- 2026-12-09 lead: went live in #332; the game was removed again with her saved bakes in T-0166 (her choice), so Hazel's window and the UX review are no longer needed. Done.
