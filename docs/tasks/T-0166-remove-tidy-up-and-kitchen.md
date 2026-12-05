---
id: T-0166
title: "Take Tidy up and the Kitchen out, with Hanna's saved rooms and bakes"
description: "Games keeps the walled garden and Packing; the tidy and bakes extras keys are dropped, so the next save erases them."
status: Done
size: small
depends_on: [T-0161, T-0164]
decisions: [D-0107]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna (5 December 2026): "Remove the tidy up and kitchen game." Asked what should happen to her
saved rooms and bakes, she chose **erase it for good** over keeping them hidden. So:

- 🎲 Games shows the walled garden and Packing only; the dashboard's Games line only counts those.
- `tidy` and `bakes` are no longer extras keys: `cleanExtras` and `extrasOf` drop them like any
  unknown key, so the next save of her extras erases them from her account.
- An old `?view=tidy` or `?game=tidy|kitchen` link opens the playroom; a pinned Tidy up tab was
  already mapped to Games.
- Untouched: the village and its bakery building, the Tidy shelf / Dust buster badges (dust).

# Done when

- `src/lib/gamesRemoved.test.ts`, `src/lib/games.test.ts` and
  `src/components/games/GamesPage.test.tsx` pass, and the full suite passes.
- Hanna sees Games with only the garden and Packing in the local app.

# Notes

- Removed: `src/components/tidy/`, `src/lib/tidy.ts`, `src/lib/kitchen.ts`, `KitchenGame.tsx`,
  `KitchenArt.tsx`, their tests and their styles (`.tidy-*`, `.kt-*`). The four `.tidy-*` classes
  Packing uses stay. The pop and chime moved to `src/components/games/gameSound.ts` (garden and
  Packing use them).
- The NAS snapshots the data every hour (G-0023), so Sander could still find the old rooms in a
  snapshot for a while; Hanna was told it can't be brought back from the app.

# Design

Nothing new: two cards fewer on the Games page.

# Test

See *Done when*; output in the Log.

# Log

- 2026-12-05 developer: removed after Hanna's request; she chose to erase the saved rooms and bakes.
- 2026-12-05 developer: Hanna said push (without trying it locally); merged with T-0165..T-0169 and pushed together.
