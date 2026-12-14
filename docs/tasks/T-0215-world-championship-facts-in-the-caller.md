---
id: T-0215
title: "Let the caller tell a World Championship fact about once a game at a leg start"
description: "In her 501 games the walk-on at one of the first four legs of each match adds a cheerful 'Did you know?' about a past PDC World Championship final or record, seeded, never one said lately (remembered per device); a static list checked on English Wikipedia."
status: Done
size: small
depends_on: []
decisions: []
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/364"]
---

# Goal

Hanna (13 December 2026): in her 501 games the caller sometimes says a World Championship fact at the start of a leg, about once per game, in the cheerful TV caller tone of the existing lines. Seeded, never the same fact twice in a row (the last few remembered per device). Data is a static list in code, no storage. Only facts a Wikipedia page states.

# Done when

Tests: a fact at most once a match (on one of its first four legs, never a rematch leg), seeded, no repeat of the last 8 said, every fact well-formed, the walk-on shows and remembers it; full vitest + build + `harness check` green.

# Notes

- `src/lib/darts/worldsFacts.ts`: the 33 finals 1994–2026 and 18 records/firsts, 51 facts in all; `worldsFact(leg, recent)` picks; `recentFacts`/`markFactSaid` keep the last 8 in localStorage (`hrl:darts:facts`).
- `src/components/darts/WalkOn.tsx`: the fact under the caller's line and in the `aria-label`; the walk-on then stays 8 s instead of 4 s (still a tap to skip).
- One fact per match: a match plays at least 4 legs (best of 3 sets of 3 legs), so one of legs 1–4, picked from the match number, always comes.

# Design

A small butter-coloured line under the caller's italic line in the walk-on, at most 34 characters wide; nothing else changes.

# Test

- `src/lib/darts/worldsFacts.test.ts`: well-formed facts, finals 1994–2026 one a year, one fact per match over 200 matches, none in a rematch leg, seeded, 120 matches without a recent repeat, stepping past a recent one, storage kept to 8 and rubbish ignored.
- `src/components/darts/WalkOn.test.tsx`: the fact on the fact leg (in the label, remembered, 8 s), only the usual line on another leg.

# Log

- 2026-12-13 Hanna: past WC finals and records as caller lines, about once a game at a leg start, approved via feature-chat
- 2026-12-13 developer, sources (English Wikipedia, read 13 December 2026):
  - Finals 1994–2026 (all 33, champion, sets, runner-up): "PDC World Darts Championship", finals table; spot-checked 2009 (Taylor 7–1 van Barneveld, "2009 PDC World Darts Championship"), 2017 (van Gerwen 7–3 Anderson, "2017 …"), 2022 (Wright 7–5 Smith, "2022 …"), 2026 (Littler 7–1 van Veen, "2026 …").
  - 114.05, van Gerwen v van Barneveld, 2017 semi-final, highest ever; 109.34 highest losing average, same match: "2017 PDC World Darts Championship" and the main page.
  - 110.94, Taylor v van Barneveld, 2009 final, "remains a record for the PDC World Championship final": "2009 PDC World Darts Championship".
  - First nine-darter, van Barneveld v Jelle Klaasen, 2009 quarter-final: "2009 …" and the main page.
  - Two nine-darters in finals (Lewis 2011, Smith 2023) and "Sixteen nine-dart finishes have been thrown at the World Championship": main page.
  - 42 maximums in the 2017 final (Anderson and van Gerwen): main page and "2017 …" ("The match also featured 42 180s").
  - 24 maximums in a match, Wright 2022 semi-final and Smith 2022 final: main page; Wright's also on "2022 …" ("breaking Anderson's record … with 24").
  - 83 maximums, Smith at the 2022 Worlds; 1,127 maximums at the 2026 Worlds: main page's records list.
  - Littler 73 maximums at the 2026 Worlds (Ballon d'Art); Littler the fourth player to retain the title, the first since Anderson in 2016; Paul Lim, 71, oldest to win a Worlds match: "2026 PDC World Darts Championship".
  - Taylor 14 titles; youngest champion Littler (17 years 11 months, 2025); oldest champion Taylor (52 years 5 months, 2013); youngest finalist Littler (16, 2024 final): main page. Taylor eight in a row 1995–2002: the main page's finals table.
- 2026-12-13 developer, not added, unverified: the split of the 42 maximums in the 2017 final (the main page says Anderson 22, van Gerwen 20; the 2017 page's statistics box reads the other way round), so the fact names no split. The 2026 edition's total of 1,127 maximums is on the main page's records list but not on the 2026 page itself (useful later as the bracket's 180s record through set_records).
- 2026-12-13 developer: built `worldsFacts.ts` (51 facts) and the walk-on fact. Full vitest: 571 files passed (2 skipped), 6853 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (181), decisions (130), engineers, generated files all ✓.
- 2026-12-13 Hanna: have the Bookworm say the facts instead of the caller. Fix: in the walk-on the fact now sits in a speech bubble next to the Bookworm's head, starting with the Bookworm's name; the screen-reader label says "<worm> says: …". vitest WalkOn + worldsFacts: 2 files, 10 tests passed.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
