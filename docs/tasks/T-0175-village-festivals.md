---
id: T-0175
title: "Hold four village festivals a year that grow with each reading day"
description: "Spring fair, summer fête, harvest festival and winter market: a week each on the village page where every reading day adds the next decoration and stall, villagers run stalls, and a keepsake goes into the village album."
status: Done
size: full
depends_on: [T-0173]
decisions: [D-0107]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Goal

Hanna (feature-chat, 9 December 2026): the village celebrates four times a year, and her reading
makes the festival happen. Builds on the village page (T-0173).

# Decided with Hanna

- **Four festivals, one week each:** spring fair (2nd week of April), summer fête (2nd week of
  July), harvest festival (2nd week of October), **winter market 27 December – 2 January**.
- **Each reading day** that week adds the next thing: bunting → stalls → lanterns → band → the
  big centrepiece (maypole / summer bonfire / harvest wagon / Christmas tree) on day 5. 5 of 7
  days = the full festival. A day without reading never takes anything away.
- **Villagers run stalls** that fit them (the bookshop owl sells books, the baker sells treats);
  creatures and forest animals wander around. With few villagers, cottage creatures run the rest.
- **Keepsake:** one per festival in the village album ("Winter market 2026: 6 of 7 days"); the
  drawing is fancier the more days she read.
- Dashboard village strip: "Winter market this week: 3 of 7 days".
- Everything works out from her reading log (no new saved data expected); reduced motion calm.

# Done when

Tests for the festival calendar (incl. the week crossing New Year) and the day count pass;
`pnpm run build` passes; Hanna tries it locally with a faked festival week and says it's right.

# Log

- 2026-12-09 lead: grilled with Hanna (feature-chat). First one: winter market 2026/27.
- 2026-12-09 lead: built directly (branch games-fixes-2026-12-09, on top of T-0173): src/lib/festivals.ts (+ test), FestivalScene (panel, drawing, keepsake rosette; + test) on the Village page under the news, the strip line on the dashboard, "Festival keepsakes" in the village album. Try it: `?demo=1&view=village&villageDay=2026-12-29T19:00` (winter market; the village clock decides which festival shows; add `&festival=5` to lend 0–7 reading days, `&festival=off` to clear). Targeted tests 30 passed; `tsc --noEmit` clean. Remaining: Hanna's local check.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
