---
id: D-0131
title: "A lemon tree grows with every month her pile shrank, in the plant's pot; the music corner leaves the book room; only the koala stands on the shelves by default"
description: "Building on D-0045 and replacing its §4 plant rule: the room plant becomes a lemon tree that takes a step for every finished calendar month from December 2026 in which she read more from her pile than she added (pileMonths), never a step back; seven steps from a sprout to lemons at 24 months, then one more lemon every 3; in December it moves aside for the Christmas tree. The music stand and instruments leave the book room (practice is ticked on the dashboard). The small free shelf decorations are off by default, switched off once on devices that saved them, the koala and bought ones kept."
status: Accepted
date: 2026-12-02
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [room, pile, decorations, music]
---

# Context

Hanna's plan "Getting through the pile", part B (the room), approved on 2 December 2026
(`docs/handover-2026-11-29.md`). The yearly plant (D-0045 §4) grew with the books she finished
this year; she wants something in the room that rewards getting through her pile instead, slowly,
over a long time. She also wanted the book room tidier: the music corner (D-0125 §5, T-0156) and
most of the small shelf decorations had to go.

# Decision

1. **The lemon tree** replaces the plant in the same pot and the same spots (`plantSpot`), under
   the same 🎨 switch (its key stays `plant`, its label is *Lemon tree*). This replaces D-0045 §4's
   plant rule; the rest of D-0045 stands.
   - It grows with every **shrinking month**: a calendar month from **December 2026** on in which
     `pileMonths` (`src/lib/pile.ts`) has `net < 0` (she read more from her pile than she added).
     What counts as the pile is whatever `pileMonths` says.
   - Only **finished** months count, so nothing is ever taken away: a month that grew just doesn't
     count. The month she is in shows as "This month your pile is shrinking so far."
   - Seven steps: a sprout (0), a seedling (1), a little bush (3), a bush (6), a young tree (10),
     a little lemon tree in blossom (16), a lemon tree with lemons (24). From 24 on, one more lemon
     every 3 shrinking months up to 12, so there is always a next step.
   - Its line, in a tap on the tree (a short note) and under its switch in 🎨: "Your lemon tree:
     4 months your pile shrank. Next: a bush at 6."
   - Low-poly, at most five draws, under half a metre at scale 1.
   - **In December** (Hanna, 2 December) it stays in view while the Christmas room shows: on a
     computer on the floor left of her dog's basket, where the music corner stood; on an upright
     phone a small one on top of the case at the left, opposite the little tabletop tree, with the
     Christmas and celebration pieces keeping clear of it.
2. **The music corner leaves the book room**: the music stand, the clarinet and the oboe and its
   🎨 switch go. Her musicians, the practice ticks (the dashboard's Reading today card), the
   calendar's 🎵 and the year-story concert are unchanged. This replaces the room part of D-0125 §5.
3. **Shelf decorations**: by default only the koala stands on the shelves, with her favourite
   creature (chosen elsewhere) and anything she bought. The cat, the mug of tea, the ivy, the
   candle, the succulent, the picture frame and the pampas vase are off and can be switched back on
   under 🎨. A device that saved its decorations before this switches those seven off **once**
   (the room's `decorVersion`), keeping her order, the koala's own setting and every bought
   decoration as it was; from then on her switches hold.

# Rationale

Her own choices. Counting only finished months keeps her promise that a bad month never takes
anything away, and a slow scale (two years to lemons) fits a big pile.

# Consequences

- `src/lib/lemonTree.ts` works the tree out from all her books (not the filtered shelf), with its
  test; `plantStage` and `PLANT_STEPS` are gone (`finishesInYear` stays).
- `src/components/LemonTree.tsx` draws it; `RoomExtras.tsx` drops the growing plant and the music
  corner and gains `lemonDecemberSpot`.
- The computer's framing takes in the left point (`ROOM_REACH.lemon`) only in December.
- `musicCornerGeometry` in `music/musicModels.ts` is no longer drawn in the room.

# Guidance for agents

- Follow `pileMonths` for what counts; never subtract months.
- Room settings stay per device; bump `DECOR_VERSION` only for a one-time change of the defaults.
