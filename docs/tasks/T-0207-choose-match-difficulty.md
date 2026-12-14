---
id: T-0207
title: "Ask before each 501 match whether she wants an easy, normal or hard Bookworm"
description: "A choice per 501 match (easy 80 %, normal, hard 120 % Bookworm), changeable on the match's first day; easy wins don't count for flights or badges, hard wins get a 💪 mark and a flight for 5."
status: Done
size: full
depends_on: [T-0200, T-0202]
decisions: [D-0116, D-0117]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (13 December 2026): let her set the Bookworm easier or harder depending on her next days.
Her choices:

- **Asked before each match** (the everyday 501 vs the Bookworm, `src/lib/darts/game.ts`): "New
  match! Easy, normal or hard?" in the darts room (This match section) and as the darts line on the
  dashboard while unanswered on the match's first day.
- **Strength**: easy = the Bookworm's day × **0.8**, hard × **1.2**, normal as now, for the whole
  match (on top of its usual factor).
- **No answer**: the match is normal; on the match's **first day** she can still switch and it
  counts for the whole match; after that the choice is locked (shown, not changeable).
- **Easy wins** don't count for match flights or badges (matches-won flights of T-0202, the darts
  badges) and don't move the Bookworm's factor (no 5 % step after an easy match, won or lost).
- **Hard wins** count as usual, plus a **💪 Hard win** mark in the match history (T-0200) and a new
  flight for **5 hard wins** (rewards.ts, id ≤ 12 chars).

# Done when

Tests: easy/hard scale the Bookworm's days by 0.8/1.2; a choice made after day 1 is ignored; easy
matches leave the factor and the win-count rewards alone; 5 hard wins unlock the flight. Seen on
the dev server (`?demo=1`). Full vitest + build + `harness check` green.

# Notes

- **Saving** (it must sync across her devices, and the 501 is worked out again from her pages
  every time, so every past choice must be kept): the extras entry is almost full (worst case about
  5,006 of 5,120 bytes, T-0198). Prefer the account's `games` field (D-0136, Q-004, load/save
  server functions exist) if it can hold a darts entry without a server change; otherwise store it
  in the darts key as compactly as possible (only non-normal matches, e.g. `x: "12e15h"`) and add a
  worst-case size test. Never a change to `deploy/nas/`, `src/server/shelf.ts` or `shelfMerge.ts`:
  if neither works without one, stop and report.
- Matches already played before this change stay normal.

# Design

Three soft pastel buttons (Easy · Normal · Hard) with one line under each ("Bookworm reads 20 %
less" / "as usual" / "20 % more"); after the first day a small locked chip "Easy match".

# Test

- `src/lib/darts/levels.test.ts` (13): easy/hard scale The Bookworm's day by 0.8/1.2 (on top of
  the factor, for the whole match, only that match); a choice after the match's first day is
  ignored (`setLevel` returns the copy unchanged); an easy match leaves the factor alone, won or
  lost; easy wins don't count as matches won (flights, match-winner barrel), legs still do; a hard
  win counts and adds a hard win; 5 hard wins unlock the `hard-5` flight ("Strong arm"); the match
  history marks a hard win; two devices merge (newer copy wins a match both answered); cleaning and
  the LEVELS_MAX cap; never saved in the extras entry (`cleanDarts` drops `x`).
- `src/lib/gamesRoom.test.ts`: worst case of the games room with the match levels at their most
  (1,200 matches): **3,502 of 4,096 bytes** (levels 1,238 B); the whole `games` field with the
  brackets at their most stays under 32 kB.
- `src/components/darts/MatchLevel.test.tsx` (4): the three buttons, her pick shown and still
  changeable on day 1, the locked chip after, nothing for a match never answered; the device copy.
- `src/components/darts/DartsPage.test.tsx`: the dashboard darts line asks "🎯 New match! Easy,
  normal or hard?" on a new match's first day until answered.

# Log

- 2026-12-13 lead: grilled with Hanna; build with the bundle, push when all is finished.
- 2026-12-13 developer: built easy / normal / hard per 501 match. Saved in the account's `games`
  field under `lv` through the existing games room (`gamesRoom.ts`, loadRoom/saveRoom: no change to
  `src/server/`, `deploy/nas/`, `shelf.ts` or `shelfMerge.ts`), one character per match from the
  first answered one, plus a copy on the device (signed out, demo, before the room loads). Worst
  case 3,502 of 4,096 B for the whole room. `play501` takes `level` (× 0.8 / × 1.2, easy leaves the
  factor); every view of the 501 (darts room, dashboard line, badges, season) gets the choices in
  memory on the darts settings (`Darts.x`, dropped by `cleanDarts`). Easy wins are left out of
  matches won (match flights, match-winner barrel) and of the darts badges for won legs (first leg,
  nine-darter, big fish, bullseye; a 180 still counts); leg-count flights, trophies and Order of
  Merit points still count them. New flight `hard-5` "Strong arm" for 5 hard wins; 💪 Hard win in
  the match history. UI: three pastel buttons in This match (Easy / Normal / Hard with one line
  each), a locked chip after day 1; the dashboard darts line reads "🎯 New match! Easy, normal or
  hard?" while unanswered on day 1 and opens the darts room. Seen on the dev server with `?demo=1`
  (kick-off, the three buttons, Easy and Hard picked, the dashboard line asking). Checks: full
  vitest 556 files passed, 2 skipped; 6736 tests passed, 22 skipped. `pnpm run build` ✓ built.
  `pnpm exec tsc --noEmit` clean. `harness check`: ✓ tasks 172, index in step; ✓ decisions 128
  records, 5 overrules valid; ✓ engineers 2; ✓ generated files current.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
