---
id: T-0160
title: "Add surprise buildings, villagers and a Village block"
description: "About one in five new building plots becomes a surprise building with a felt villager who suggests a pile book a day; the cottage builder moves to its own Village block."
status: Done
size: full
depends_on: []
decisions: [D-0001, D-0002, D-0107, G-0019]
raised_on: 2026-12-05
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/332"]
---

# Goal

Hanna's choices of 5 December 2026 (handover "GRILLED 5 Dec 2026 (budget 5%) SURPRISE BUILDINGS +
VILLAGE BLOCK"). About one in five new plots of the cottage builder (fixed per plot number, only
plots begun on or after 2026-12-05) becomes a surprise building: bookshop, bakery, windmill,
lighthouse, flower shop or post office, each once before any repeats (then in new colours with a
cousin villager). Pieces 1 to 10 are a cottage's; at 10 a "Coming soon: <building>!" sign goes up;
pieces 11 to 20 are the building's own. A finished building brings a named felt villager (Olive
the owl, Hazel the hedgehog, Milo the mouse, Seb the seal, Rosie the rabbit, Basil the badger), each
with a taste, welcomed once per device. Once there is a villager, one suggestion a day from her
pile (never Up next) sits in a bubble above the village row, with "Add to Up next" and, once a day,
"Another one". Finishing a suggested book earns a keepsake shown in the building's window and in
the Village album. The cottage builder leaves the pile block for a new "Village" block right below
it. Not in the 3D meadow.

# Done when

`pnpm exec vitest run src/lib/villagers.test.ts src/components/VillageCard.test.tsx src/components/CottagePlot.test.tsx src/lib/cottage.test.ts src/lib/dashboardLayout.test.ts`
passes, covering: surprise plots are deterministic, none before 2026-12-05, each building once
before repeats, the sign at 10 pieces, suggestion candidates exclude Up next and non-pile books,
one suggestion per day ("Another one" once), and a keepsake when a suggested book is finished.
Hanna checks the Village block in the local app.

# Notes

- Logic: `src/lib/surprise.ts` (buildings, pieces, villagers, seeded rolls), `src/lib/cottage.ts`
  (`villageFrom` marks surprise plots, `piecesOf`, `showsComingSoon`), `src/lib/villagers.ts`
  (tastes, daily suggestion, keepsakes, welcome mark, `villageResidents` for the tidy-up game's
  village interiors), `src/lib/villageStore.ts` (the `village` extras key: compact strings
  `YYMMDD|plot|id8`, at most 24, under 600 bytes).
- Drawing: `BuildingArt.tsx` (pieces 11 to 20, sign, keepsakes, mini buildings), `VillagerArt.tsx`
  (felt animals in SVG), `CottageArt.tsx`, `CottagePlot.tsx`, `VillageCard.tsx`, `VillageAlbum.tsx`.
- The day's suggestion is noted by itself only after her saved extras were read this visit
  (`useOwnChallenges` returns `heard`), so a stale device copy never overwrites newer extras.
- Nothing in `shelfMerge.ts`, `src/server/shelf.ts`, `deploy/nas/`, `.github/` or Netlify.

# Design

Village block under the pile block: the plot with bricks and builder; a "Coming soon" board in the
grass from piece 10; the village row scrolls sideways, newest first, the suggesting villager's
building marked and scrolled into view, a small ✦ on buildings with keepsakes; "Open the village
album" button. Suggestion bubble: the villager peeking from their doorway, title and small cover
(tap opens the book), "Add to Up next" (or "✓ In Up next"), "Another one" once a day. Windmill
sails turn, bakery chimney puffs, lighthouse beam glows at night, windows light up in the evening;
no motion with reduced motion.

# Test

# Log

- 2026-12-05 developer: built surprise buildings (6 kinds, cousins after 6), felt villagers with tastes and a one-time welcome card, the daily suggestion with Add to Up next and Another one, keepsakes (new `village` extras key), the Village dashboard block below the pile block, and surprise buildings, villagers and keepsakes in the Village album; `villageResidents(books, pets)` exported. Check: villagers.test.ts 14 passed, VillageCard.test.tsx 7 passed; full run `pnpm exec vitest run --exclude ".claude/**"`: Test Files 486 passed | 2 skipped (488), Tests 5996 passed | 23 skipped (6019); `tsc --noEmit` clean.
- Remaining: Hanna tries the Village block in the local app; tasks index to be regenerated after merging; no PR yet (local branch village-2026-12-05).
- 2026-12-05: Hanna tried it in the local app and said push; it goes live in one squashed PR with the village, Tidy up and the Games page.
- Remaining: the UX designer's review after the build; Hanna checks it on the live site.
- 2026-12-09 ux-designer: reviewed: matches the design (Village block, empty state, sign, row, album, reduced motion); one small fix: the ✦ keepsake star is too faint and small (3.3:1, 2.6:1 on the lilac highlight); can pass. The fix rides along with T-0173.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
