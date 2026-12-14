---
id: T-0162
title: "Add a 🎲 Games page with Tidy up and our own walled merge garden"
description: "One playroom under More with a card per game and a dot when something waits; Tidy up moves in; a new walled garden where two of a kind grow into the next."
status: Done
size: full
depends_on: [T-0161]
decisions: [D-0002, D-0107, D-0129]
raised_on: 2026-12-05
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/332"]
---

# Goal

Hanna's choices of 5 December 2026 (the line "GRILLED 5 Dec 2026 (to build TODAY after village
+ tidy" at the top of `docs/handover-2026-11-29.md`). Our own games, own names and art.

- **🎲 Games** under More (pinnable through ✏️ Pick my tabs), at `?view=games&game=<id>`: a card
  per game (Tidy up, Walled garden, Packing, Kitchen), each with a dot and a short line when
  something waits. Tidy up lives here now: `?view=tidy` still opens it (as `game=tidy`), and a
  pinned Tidy up tab becomes Games. The dashboard's Waiting line says "Something is waiting in
  Games" with what waits, and opens Games.
- **Walled garden** (new, empty at start; her other gardens are untouched): a seed packet of 3
  starters per reading day from 2026-12-05 (the same three for the same day), a golden packet
  per book finished from then. A 6 × 5 board: two equal things grow into the next; onto a free
  cell a thing moves, onto another thing they swap. Chains: seed > sprout > bud > flower >
  bouquet > flower arch; pebble > stepping stone > path > birdbath > fountain; acorn > sapling >
  little tree > apple tree > orchard corner; egg > chick > hen; bee > hive. The last of a chain is
  placed freely in the walled garden picture and can be moved; hens and bees wander gently (still
  with reduced motion). No room for 3 more: packets wait in the basket, never lost.
- **Saved** in the extras entry (D-0107) as `garden: { s, o, g, p }`: a stamp, packets opened,
  the board as two characters a cell, placed things as `f5@x,y` (whole %). Two devices: the
  newest stamp wins as a whole (a packet opened on the other device simply waits again here,
  with the same contents).
- Drag with pointer events, tap then tap, and the keyboard (Enter on cells, arrows between
  cells; arrows move a placed thing). Pop and chime follow her Calm reading sounds.

# Done when

`pnpm exec vitest run src/lib/walledGarden.test.ts src/lib/games.test.ts src/components/games src/lib/pageTabs.test.ts src/components/PageTabs.test.tsx src/lib/colours.test.ts`
passes (chains, packets per day and per finish, merge, swap, plant and move, the basket on a full
board, clean/merge/save-back and the extras round trip, the cards and dots, Tidy up inside Games,
the dashboard line); and Hanna has tried the Games page and the garden in the local app and says
they are right.

# Notes

- Logic: `src/lib/games.ts`, `src/lib/walledGarden.ts` (not `garden.ts`: `src/lib/garden/` is
  her other garden), `src/lib/seeded.ts`. Components: `src/components/games/` (GamesPage,
  GamesWaiting, GardenGame, GardenArt). Wiring: `src/lib/extras.ts`, `src/lib/ownChallenges.ts`
  (type), `src/components/OwnChallenges.tsx` (merge on save, save back on load),
  `src/lib/pageTabs.ts`, `src/components/PageTabs.tsx`, `src/components/tidy/TidyPage.tsx`
  (← All games), `src/components/Dashboard.tsx`, `src/routes/index.tsx`, `src/styles.css`.
- Nothing in `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `deploy/nas/` changes.
- The garden key is under 1 kB at its fullest (60 placed things).

# Design

Built from Hanna's grilled choices: on a computer the board beside the garden picture, on a phone
under each other. UX review after the build is still to do.

# Test

# Log

- 2026-12-05 developer: built the 🎲 Games page (cards, dots, Tidy up inside with ?view=tidy kept, pinned Tidy tab becomes Games, dashboard line), the walled merge garden (packets per reading day and golden per finish, 6 × 5 board, merge/move/swap, place and move top items, wandering hens and bees, basket) and the `garden` extras key with newest-stamp merge; check files pass (walledGarden 11, games 3, GamesPage 9, colours, pageTabs, PageTabs); full run `pnpm exec vitest run --exclude ".claude/**"`: 491 files passed, 2 skipped, 6069 tests passed, 23 skipped; `pnpm exec tsc --noEmit` clean. Remaining: Hanna tries it in the local app; UX review; branch `games-2026-12-05` not pushed, no pull request; task index not regenerated.
- 2026-12-05: Hanna tried it in the local app and said push; it goes live in one squashed PR with the village, Tidy up and the Games page.
- Remaining: the UX designer's review after the build; Hanna checks it on the live site.
- 2026-12-09 ux-designer: reviewed: matches Hanna's choices (cards, dots, board beside/under the picture, keyboard); fix before passing: on a phone the board and picture block page scrolling, the "Make room…" note is faint by day (1.6:1), buttons are 27 px tall; smaller: things drawn small, lowercase status line, faint focus on placed things. Fixes in T-0176.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
