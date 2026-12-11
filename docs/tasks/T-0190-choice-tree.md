---
id: T-0190
title: "Offer a choice of two bonuses after each finished book, growing a yearly Choice tree of four five-step branches"
description: "After a finish, pick one of two offered branch steps (garden path, cookies & creatures, village, veg patch); five growing steps per branch with a crown at the end; the tree blooms when all four are done and a new one starts each 1 January; 🌳 Choice tree page under More."
status: Done
size: full
depends_on: [T-0187, T-0189]
decisions: [D-0002, D-0033, D-0103]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

- **Branches, 5 steps each, growing bonuses:**
  - Garden path (src/lib/garden/path.ts, marks per D-0103 §8): extra stone → lantern → bench →
    little bridge → fountain.
  - Cookies & creatures (src/lib/creatures/cookies.ts, D-0033): extra cookies → cookie-day bonus →
    more cookies → rare egg chance → a special creature treat.
  - Village (T-0187 shops, villagers): extra shop piece → festival decoration → villager visit →
    village-square item → statue.
  - Veg patch (T-0189): faster growing → extra rare-seed chance → bonus seed kind → giant harvest →
    bonus bed.
  Exact numbers are the developer's to choose sensibly; each step clearly bigger than the last.
- **The choice**: after each finished book (not sleep reads), **2 options**, each the next step on
  its branch; which branches are offered rotates (deterministic, so devices agree); finished branches
  are not offered.
- **End**: the 5th step gives a **crown keepsake**; all 4 branches done → the tree **blooms**; no
  more choices that year (normal rewards unchanged). A **new tree each 1 January** (finishes count
  in their year).
- **Where**: a "Choose your bonus" section on the finish card (src/lib/finishCard.ts and its
  component); skipping keeps the choice **waiting** on a **🌳 Choice tree** page under More
  (pinnable, `src/lib/pageTabs.ts`), which draws the year's tree with every pick (felt/pastel style).
- **Saving**: only her picks (book id/finish day → branch) are saved, in a new small `extras` key
  (`tree`), merged safely across devices like `podcasts`/`treehouse`/`listen`; every bonus is
  worked out from the picks, so the path, cookies, village and veg patch read them. Nothing on
  `Book`; no server/deploy change. Earned cookies stay worked out, never stored (D-0033).

# Done when

Tests for the offer (2 options, rotation, finished branches skipped), the picks → bonuses (stone,
cookies, shop piece, veg), crowns, bloom, yearly reset, waiting choices and the extras merge pass;
full vitest, build and `harness check` pass; it works on demo data.

# Test

Developer's run (the tester's own run is still to come), 10 December 2026:

- New and touched tests: `pnpm exec vitest run src/lib/tree src/components/tree src/lib/veg src/components/veg src/lib/shops.test.ts src/components/garden/gardenBudget.test.ts src/lib/pageTabs.test.ts src/components/PageTabs.test.tsx` → `Test Files  11 passed (11)`, `Tests  173 passed (173)`; the budget test prints `Choice tree at its most: 173 bytes` and `extras: others 4200 B + Veg patch + Choice tree = 4785 B of 5120 B`.
- Full suite: `pnpm exec vitest run --exclude ".claude/**"` → `Test Files  545 passed | 2 skipped (547)`, `Tests  6612 passed | 23 skipped (6635)`.
- `pnpm exec tsc --noEmit -p .` → no errors; `pnpm run build` → `✓ built in 1.70s` (`src/routeTree.gen.ts` only changed line endings, restored).
- Local app on demo data (`?demo=1`, then `?view=tree`, dev server on port 3190) at 390 px and 1280 px: 20 choices waiting, picking seven in a row grows the buds from the trunk, the status line says what was picked, no horizontal scroll (scrollWidth 390 and 1280), no page errors. The demo has no unanswered finish card for a non-sleep book, so "Choose your bonus" on the finish card is covered by the component test, not seen on demo data.

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat), she approved the plan and said to push it
  together with T-0185..T-0189 once everything is finished. Build after T-0187 and T-0189.
- 2026-12-10 developer: built on branch `choice-tree-2026-12-10` (not pushed), on top of the aquarium-2 branch and the veg patch. `src/lib/tree/store.ts`: one `tree` extras key, per year a string of branch letters in pick order (p path, c cookies, v village, g veg; at most 20); years before last year fold into four step counts ("5530"), at most 10 years kept; merged across devices (the longer string wins, a folded year takes each branch's larger count), 173 bytes at most. `src/lib/tree/choiceTree.ts`: the finishes that earn a choice (shelf books, not sleep reads or wishes, by day, added, id), the offer (two branches, rotating with each pick, finished branches skipped), crowns, bloom, a new tree each 1 January (last year's choices still wait in January), and every bonus worked out from the picks. Numbers: cookies +15, +25, +40, an egg (`m:tree-<year>`, rare one time in two, else uncommon), +100; village +1, +2, +3, +4, +5 shop pieces with bunting, a visitor, a well and a statue listed on the Village page; veg patch +50 pages of growth, +0.1 rare-seed chance, one more seed kind, 3 of each starter vegetable, one more bed (never past 9); garden path a pebble, lantern, bench, bridge and fountain by the finish's stone (a `tree` mark with its step: its own picture in the flat garden, a lilac ✿ in one draw call in the 3D garden). "Choose your bonus" on the finish card (Skip leaves it waiting) and a 🌳 Choice tree page under More (`?view=tree`, pinnable) drawing the year's felt tree with every pick, crowns and bloom. Cookies stay worked out (D-0033); no server, shelf-saving or Book change. Check: new and touched tests 173 passed; full vitest 6612 passed | 23 skipped; tsc clean; build ✓; local app on demo data at 390 and 1280 px fine. For the architect: every 2026 finish so far counts, so she starts with 20 choices waiting; the village keepsakes are a line on the Village page, not drawn in the scene.
- Remaining: Hanna's check in the local app
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
