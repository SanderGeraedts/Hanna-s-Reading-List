---
id: T-0189
title: "Add a Veg patch page where pages read grow surprise vegetables she picks and cooks into felt recipe cards"
description: "A 🥕 Veg patch page under More: 6 beds grown by pages read (audiobook minutes ≈ pages), surprise seeds with rare ones, tap to pick into a pantry, cook recipes that use the vegetables up into felt cards in a cookbook."
status: Done
size: full
depends_on: []
decisions: [D-0002]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

- **Own page under More**, pinnable (`src/lib/pageTabs.ts`, like the Aquarium, `?view=veg`).
- **6 beds.** Growth = **pages read** from the reading log (`readingLog` share × pages; audiobook
  minutes count 1 min ≈ 1 page; percentage-only books by a sensible page guess). Pages read after a
  bed was sown grow it. Ripe thresholds roughly 50 pages (radish) to 300 (pumpkin).
- **Surprise seeds**: after a pick a surprise seed is sown (deterministic from the bed and pick
  count, so every device agrees); now and then a **rare** one (golden tomato, giant pumpkin, purple
  carrots…), more likely after a long reading day.
- **Vegetables** (Hanna, second round): classic — carrots, radishes, peas, lettuce, leeks,
  potatoes, onions, beetroot; summer — tomatoes, courgettes, cucumbers, peppers, sweetcorn, green
  beans; autumn/winter — pumpkins, kale, Brussels sprouts, cabbage, parsnips; fruit & herbs —
  strawberries, raspberries, rhubarb, basil, mint, chives. Quick and slow ones mixed (herbs/radish
  quick, pumpkin/sprouts/parsnip slow). Drawn in the felt style.
- **Season**: surprise seeds lean to the real season (spring: peas, radishes, strawberries,
  rhubarb; summer: tomatoes, courgettes, beans, sweetcorn…; autumn: pumpkins, parsnips, beetroot…;
  winter: kale, sprouts, leeks, cabbage), with a smaller chance of anything else.
- **Rare** (about 1 in 20 seeds, extra chance after a day with 100+ pages): fairy-tale — glass
  strawberries, moon melon, star-shaped courgette, glowing night mushroom; book-themed — bookworm
  apple, pumpkin with a bookmark leaf, letter-shaped radishes. (This replaces the earlier golden/
  giant examples.)
- **Cookbook size**: about 20 recipes — ~15 everyday ones (soups, pies, salads, jam, pesto…) from
  ordinary veg, ~5 special ones needing a rare vegetable (e.g. moon melon sorbet, bookworm apple
  crumble). This replaces the "~12 recipes" below.
- **Beds and unlocking** (Hanna, third round; replaces "6 beds"): start with **3 beds**; every
  **3 recipes cooked** unlock one more bed, up to **9** (18 recipes → all 9).
- **Seed kinds unlock**: the seed box starts with 6 easy kinds (radish, lettuce, carrot, peas,
  strawberries, basil); each recipe cooked adds 1–2 new kinds (season lean applies within what is
  unlocked); **rare seeds only after the first recipe**. Make sure the first recipes can be cooked
  from the starter kinds alone, and that every recipe is reachable (no dead end).
- **All recipes cooked** (Hanna): the cookbook shows a one-time celebration ("You cooked every
  recipe!") and a note "Ask Claude for new recipes"; a small dashboard reminder stays until the
  recipe list grows (worked out by comparing cooked recipes with the recipe catalogue, so adding
  recipes in a later change clears it by itself).
- **Picking**: a ripe vegetable sparkles until she taps it; it never goes bad. Picked → **pantry**
  (count per vegetable).
- **Cookbook**: ~12 recipes, each needs certain vegetables (e.g. soup: 3 carrots + 2 leeks); when
  the pantry has them, **Cook** uses them up and adds a **felt recipe card** to the cookbook. Rare
  vegetables unlock special recipes.
- **Saving**: small state (per bed: pages-at-sow / pick count; pantry counts; cooked recipes) in a
  new `extras` key (`veg`), following the precedent of `podcasts` / `treehouse` / `listen`: merged
  safely across devices, well inside the extras size limit (check the budget). Not on `Book`; no
  server or deploy/nas change. If extras turns out to be the wrong place, stop and tell the lead.
- Empty state (no reading yet): bare beds with "Read a few pages and something will sprout".
- Reduced motion: no sparkle animation. Phone width works.

Not doing: choosing seeds, vegetables going bad.

# Done when

Tests for growth by pages, surprise/rare seeds being stable, picking, cooking (uses up, adds card,
can't cook without enough) and the extras merge pass; full vitest, build and `harness check` pass;
it works on demo data at phone and computer width.

# Test

Developer's run (the tester's own run is still to come), 10 December 2026:

- New and touched tests: `pnpm exec vitest run src/lib/veg src/components/veg src/lib/pageTabs.test.ts src/components/PageTabs.test.tsx` → `Test Files  5 passed (5)`, `Tests  51 passed (51)`; the budget test prints `Veg patch at its most: 397 bytes` and `extras: others 4200 B + Veg patch = 4604 B of 5120 B`.
- Full suite: `pnpm exec vitest run --exclude ".claude/**"` → `Test Files  540 passed | 2 skipped (542)`, `Tests  6553 passed | 23 skipped (6576)`.
- `pnpm exec tsc --noEmit -p .` → no errors; `pnpm run build` → `✓ built in 1.65s`.
- `pnpm exec harness check` → decisions, engineers and generated files pass; `✗ tasks: docs/tasks/index.md is out of step with the task files` only because the index is regenerated by the lead at merge.
- Local app on demo data (`?demo=1`, then `?view=veg`, dev server on port 3189) at 390 px and 1280 px: 3 ripe beds sparkle, picking all three and then cooking Garden salad works, no horizontal scroll (scrollWidth 390 and 1280), no page errors.

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat), she approved the plan and said to push it
  together with T-0185..T-0188 once everything is finished.
- 2026-12-10 developer: built on branch `veg-patch-2026-12-10` (not pushed): the 🥕 Veg patch page under More (`?view=veg`, pinnable), `src/lib/veg/` (25 vegetables + 7 rare ones, 20 recipes: 15 everyday + 5 special; growth by pages read; stable surprise seeds leaning to the season, rare 1 in 20 or 1 in 8 after a 100-page day, only after the first recipe; picking; cooking; beds 3 → 9, one per 3 recipes; seed box 6 starters + 1–2 per everyday recipe) and its felt art, the `veg` extras key (cleaned, merged across devices as grow-only counts, at most 397 bytes) and the "you cooked every recipe" line in Waiting for you. A playthrough test reaches all 20 recipes (about 5,700 pages with every ripe bed picked). No server, shelf-saving or Book change. Check: new and touched tests 51 passed; full vitest 6553 passed | 23 skipped; tsc clean; build ✓; harness check passes but for the tasks index (left to the lead).
- Remaining: Hanna's check in the local app
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
