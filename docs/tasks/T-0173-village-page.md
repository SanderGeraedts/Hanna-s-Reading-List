---
id: T-0173
title: "Give the village its own drawn page, with the finished treehouses living in it"
description: "A 🏡 Village page under More: a flat pastel hillside scene whose lane winds down the page (newest at the top) with cottages, surprise buildings and finished podcast treehouses by finish date, residents who say hello, sky by time of day and four seasons; the dashboard keeps a slim village strip and the Treehouse block keeps only the tree in progress."
status: Done
size: full
depends_on: []
decisions: [D-0107]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Goal

Hanna (feature-chat, 9 December 2026): the Village block below the pile is cramped, the dashboard
is too full, and the village has become its own little world. It gets its own page, and the
finished podcast treehouses (T-0158) move into it.

# Decided with Hanna

**Village page**
- A 🏡 Village page under More (pinnable like the others: `src/lib/pageTabs.ts`).
- One flat pastel drawn scene (same style as `CottageArt` / `BuildingArt` / `TreehouseArt`): a lane
  that **winds down the page, newest at the top**, zigzagging like a hillside village; the page
  scrolls normally (phone and computer; on a wide screen the zigzag uses the width).
- Along the lane, **by finish date** (newest first): finished cottages, surprise buildings and
  finished treehouses mixed together. Treehouses without a saved finish day (older than the newest
  `MAX_FINISHED` = 30) stand at the old end.
- **At the newest end (top):** the cottage plot in progress (bricks + builder, as in `CottagePlot`)
  and the tree with the half-built treehouse.
- **Tap a building:** its resident pops out (villager, creature or forest animal) with a short
  **hello line**; a **second tap** opens a small card in the village: who lives there, the day it
  was finished, the books (or for a treehouse "built from 20 episodes"; the newest treehouse also
  names the podcasts of its remembered episodes) and "Open in the album →" (`openAlbum('village')`).
- **Hello lines** (fixed templates, computed in `src/lib/`, tested; no AI):
  - about her reading: pages read yesterday/today, books left on the pile this month, the book that
    built their house, …
  - about the season and time: "Brr, frosty this morning!", "Good evening, the lamps are on",
    Christmas wishes in December, …
  - never her dog's real name or other private text written into the repo.
- **Sky by time of day:** morning, day, evening (lit windows), night (stars), as the village
  already does.
- **Four seasons:** blossom in spring, green summer, orange leaves in autumn, snow on roofs in
  winter, a little Christmas in December. The hello lines match.
- The villagers' daily suggestion bubble shows on the page too (the same suggestion as on the
  dashboard strip, never two different ones; noted once as today).
- Forest animals in treehouses just live there and peek out: no suggestions.
- Empty village: the empty plot and "Finish a book from your pile to lay the first brick".
- Reduced motion: no animation, everything still readable.

**Dashboard**
- The Village block becomes a **slim strip**: plot progress ("Cottage 7: 12 of 20 pieces"),
  today's villager suggestion when there is one, and "Visit the village →". Welcome cards for a new
  villager / finished cottage keep working (on the strip or the page).
- The Treehouse block keeps only the tree in progress; its "Your forest" row goes, replaced by one
  line "N finished treehouses live in your village" (link to the page) when N > 0.

**Album**
- The village album on the Albums page gets a simple page per finished treehouse: drawing, animal,
  finish day, "built from 20 episodes" (podcast names only for the newest).

**Not doing**
- No change to what is saved (extras keys `treehouse`, `village` stay as they are), nothing on the
  server at Sander's home.
- No podcast names for older treehouses.

# Done when

1. `pnpm exec vitest run --exclude ".claude/**"` and `pnpm run build` pass; new logic in `src/lib/`
   (merged timeline of cottages + treehouses by date, hello lines, season pick) has tests.
2. Contrast of text on the scene/cards checked in `src/lib/colours.test.ts` (day and night).
3. Hanna tried it in the local app (demo data, computer and phone width) and said it's right.

# Log

- 2026-12-09 lead: grilled with Hanna (feature-chat, 12 questions); she said "Go".
- 2026-12-09 developer: built on branch `village-page-b-2026-12-09` (local only, no PR). New 🏡 Village
  page under More after Garden (`VillagePage.tsx`): sky by time of day, hillside by season, lane
  zigzagging down in rows of 2 (phone) to 5 (wide) stops, plot + half-built tree at the top, tap =
  resident's hello, second tap = card (who, day, books / "built from 20 episodes", podcasts for the
  newest treehouse, "Open in the album →"); same daily suggestion as the strip (shared
  `VillageSuggestion.tsx`). Pure logic + tests in `src/lib/villagePage.ts`. Dashboard Village block
  is a slim strip; Treehouse block lost "Your forest" for one line to the village; village album gets
  a page per finished treehouse. Keepsake star bigger, gold with a dark outline. Dev-only previews:
  `?village=all` now also lends 9 treehouses and (when her village has fewer than 2) 6 buildings on
  the lane; `?villageDay=2026-01-15T20:00` sets the scene's day/hour (`?villageDay=off`). Choices beyond
  the spec: the tree tile shows only once a treehouse has a piece; on the same finish day a cottage
  stands before a treehouse; hello lines on reading use the real day, season lines the preview day; a
  finished cottage is announced on the strip and its resident waves on the page (the page's plot keeps
  the device "seen" mark). Nothing saved changes. Check output in *Test* below.
- Remaining: Hanna's check in the local app (demo data, computer and phone width).

# Test

- `pnpm exec vitest run --exclude ".claude/**"`: `Test Files  513 passed | 2 skipped (515)`,
  `Tests  6267 passed | 23 skipped (6290)`.
- `pnpm run build`: `✓ built in 1.52s`.
- New: `src/lib/villagePage.test.ts` (timeline, rows, strip/treehouse lines, podcasts of the newest
  treehouse, day parts, seasons, hello lines, previews), `src/components/VillagePage.test.tsx`, the
  Village block in `src/lib/colours.test.ts` (pills day and night, hillside ink per season, keepsake
  star outline on card and lilac).
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
