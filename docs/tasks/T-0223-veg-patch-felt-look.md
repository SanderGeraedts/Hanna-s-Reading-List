---
id: T-0223
title: "Redraw the veg patch as felt toys: beds, vegetables, a pantry of crates and jars, recipe cards and season touches"
description: "Same veg patch and layout, every picture redrawn in the app's felt style; picked veg in felt crates and jars on a pantry shelf; felt dishes on stitched recipe cards; frost, blossom, sun or leaves by the garden's season. Look only, nothing saved changes."
status: Open
size: full
depends_on: []
decisions: [D-0002]
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna (14 December 2026, via feature-chat), plan approved and parked for a later session
("remember it for next time"). The veg patch (T-0189, `src/components/veg/`, `?view=veg`) gets a new
look, nothing else:

- **Felt toys**, like her creatures and dog: felt vegetables with little stitches and a soft shine
  (rare ones too, e.g. moon melon); beds of felt soil in a wooden frame. The layout (cards per bed)
  stays.
- **Pantry**: picked vegetables in felt crates and jars on a pantry shelf instead of a plain list;
  cooking still starts from there.
- **Recipe cards**: the dish drawn in felt, with a stitched border.
- **Season touches**: frost on the bed edges in winter, blossom in spring, sun in summer, leaves in
  autumn, by the garden's seasons (`lookSeason`).
- Unchanged: growth, her picked and cooked things, unlocked beds and everything saved (extras key
  `veg`; extras are nearly full, so no new key).

Not doing: new growing stages, garden jobs or a cooking game.

# Done when

- A demo veg patch shows felt vegetables in felt beds, the pantry shelf with crates and jars, felt
  recipe cards and the season's touch (each season previewable).
- Her saved veg data loads unchanged (existing tests stay green; no change to the saved shape).
- Readable at 390 px and 1280 px (colours test for any new text on felt).
- Full vitest + build + `harness check` green; Hanna tries it locally before the push.

# Notes

- Art lives in `src/components/veg/VegArt.tsx` (SVG). Felt look references: the creatures, the
  aquarium's felt fish (T-0185), the village pages.

# Design

To be written by the UX designer when the task starts.

# Test

# Log

- 2026-12-14 Hanna: approved the plan via feature-chat; build in a later session
