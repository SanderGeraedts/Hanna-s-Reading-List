---
id: T-0205
title: "Give Order of Merit points only for tournament results, to her and the creatures alike"
description: "No more 501 leg/match points for her and no daily pace points for the creatures: everyone's Order of Merit points come from the tournament brackets only, 2026 included."
status: Done
size: small
depends_on: [T-0201]
decisions: [D-0118]
raised_on: 2026-12-12
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (12 December 2026): her 501 matches against the Bookworm count for the Order of Merit, but
the Bookworm and the creatures can't earn points that way (they get a daily "season pace"
instead). That doesn't feel fair. Her choice: **tournaments only, right now** (2026 included).

- Everyone, her and every creature in the table, gets points only from tournament results, with
  the same `tournamentPoints(reached, champion)` scale: worked out from the real brackets of each
  played tournament (knock-out rounds each player reached, champion bonus; Premier League by the
  same stage rule as hers, `stageOf`). Players not in a tournament's field get nothing from it.
- No 501 points (`POINTS.leg`, `POINTS.match`) and no `creaturePoints` daily pace; the rivals'
  final bonus (`rivalBonus`) is replaced by their real bracket results.
- A skipped tournament (entries) is not played: nobody gets points from it.
- Hanna knows and accepted: her 2026 place changes, and because the seeding of later tournaments
  comes from the Order of Merit, the running Worlds bracket may reshuffle.

# Done when

Tests: her points come only from tournaments; a creature's points equal its bracket results; a
creature that reached a final gets the same points she would. Full vitest + build +
`harness check` green.

# Notes

`src/lib/darts/orderOfMerit.ts` (herPoints, creaturePoints, orderOfMerit), `rivals.ts`
(rivalBonus), `season.ts` (meritOf). Update text that explains the Order of Merit in the darts
room, if any, so it says tournaments only.

# Design

Nothing new; the table's numbers change.

# Test

Tests (orderOfMerit/part3/rivals): herPoints counts tournaments only; a creature champion gets tournamentPoints(4, true) = 57, every field player at least the last 32's points; another year gives none. tsc clean; src/lib/darts + src/components/darts: 53 files, 429 tests passed.

# Log

- 2026-12-12 lead: asked by Hanna; she chose tournaments only, right now, knowing the running Worlds may reshuffle.
- 2026-12-13 lead: built: creatureTournamentPoints from the brackets (knock-out: furthest round, a decided win into the next; Premier League 0/3/4), herPoints without the 501, rivalBonus and the daily pace removed.
- Remaining: Hanna checks the Order of Merit on the live site.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
