---
id: T-0169
title: "Let Packing's attic grow with her boxes"
description: "A new attic thing every second packed box, twelve in all, and a dashboard line with Got it when the attic is full."
status: Done
size: small
depends_on: []
decisions: [D-0107]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna (5 December 2026): "add a little something to the attic from the packing game". Asked,
she chose an attic that **grows with her boxes**, **one new thing every 2 boxes**: a round window
(moon at night, sun by day), string lights, a rag rug, a bird's nest, a mouse hole, a hanging lamp,
a rocking chair, an old trunk, bunting, a sleeping cat (tail flicks; still with reduced motion),
dried flowers and a telescope. When all twelve are there, the dashboard says so with **Got it**,
like the game collections (saved as the extras' `attic: 1`).

# Done when

`src/lib/packingAttic.test.ts` passes and the attic shows its things in the app.

# Notes

- `src/lib/packing.ts` (`ATTIC_THINGS`, `atticCount`, `atticThings`, `atticNext`, `atticFullLine`),
  `src/components/games/AtticArt.tsx` (roof beam behind the boxes, a floor strip below them so the
  boxes never hide the floor things), `PackingGame.tsx`, `GamesWaiting.tsx` (`atticFullLines`),
  `Dashboard.tsx`, `extras.ts` / `ownChallenges.ts` (`attic`).
- Also fixed: the month names in Packing were dark on the dark card.

# Design

Checked in screenshots (phone width, 24 packed months): the beam things over the boxes, the floor
strip with telescope, chair, trunk with the cat, rug and mouse hole.

# Test

`pnpm exec vitest run --exclude ".claude/**" src/lib/packingAttic.test.ts` → 3 passed. Full suite:
499 files passed, 6126 tests passed, 22 skipped. `pnpm run build` → built.

# Log

- 2026-12-05 developer: built after two click questions with Hanna; she said to push without trying it locally.
