---
id: T-0180
title: "Walk a monthly treasure map on the Games page: one step per reading day, a chest on day 20"
description: "A Treasure map card on the Games page: a new hand-drawn map each month (themed by month), each reading day one step, stops with a drawn find on days 4/8/12/16, the chest with the month's trinket on day 20, finds kept in a Treasure chest album."
status: Done
size: full
depends_on: []
decisions: []
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- **A card on the Games page** (next to garden, Packing, Bookbinding, Book post).
- A new hand-drawn flat map each month, themed to the month (snowy island in December, blossom
  valley in April, …).
- **Each reading day = one step** on the dotted path. Stops on days 4, 8, 12, 16: a landmark
  (bridge, cave, shipwreck, windmill) with a little drawn find (compass, seashell, lantern).
- **Day 20 = the chest** with that month's special trinket; extra days make the trail sparkle.
- **Keepsakes only**, collected in a "Treasure chest" album; no cookies, tokens or eggs.
- Defaults: sleep-read days count (her rule: they are reading days); past maps stay in the album;
  worked out from the reading log (nothing new saved); starts in the month it's built.

# Done when

Tests for steps/stops/chest per month pass; build passes; Hanna tries it on demo data.

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 lead: built directly (branch games-fixes-2026-12-09): src/lib/treasureMap.ts (+ test; 12 month themes), TreasureMapGame (+ test) as a 🗺️ card, never a dot. The "Treasure chest album" is a "Your treasure chest" section on the card itself (past months, their finds and trinkets). Targeted tests 34 passed; `tsc --noEmit` clean. Remaining: Hanna's local check.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
