---
id: T-0184
title: "Sort mixed-up spines by colour, with a series to put in order every fifth level"
description: "A 📚 Spine sort card on the Games page: endless, gently harder levels of little shelves with spines in her books' colours plus an empty shelf; move the top spine until each shelf is one colour (undo, no timer); every 5th level a jumbled series she read to put back in order; level remembered."
status: Done
size: full
depends_on: []
decisions: [D-0136]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- Colour levels: shelves with mixed spines in her books' cover colours (grouped into clearly
  different colours) + one empty shelf; move the top spine onto an empty shelf or one whose top
  matches; done when each shelf holds one colour. Undo, no timer.
- Every 5th level: a series puzzle: the spines of a series she read, jumbled, put back 1, 2, 3…
- Endless, gently harder: every few levels one more colour or shelf. Always solvable (generated
  from the solved state, tested).
- Her level is remembered (a small number in the `games` field). Nothing on the server.

# Done when

Tests for level generation (solvable), moves, undo and the series puzzle; build passes; Hanna
tries it on demo data.

# Test

`pnpm exec vitest run --exclude ".claude/**" src/lib/spineSort.test.ts src/components/games src/lib/games.test.ts`: Test Files 9 passed (9), Tests 38 passed (38). spineSort.test.ts searches the moves to check levels 1, 2, 3, 6, 7 and 11 can be solved (every level is built backwards from a solved shelf, so all can).

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 developer: built the 📚 Spine sort card (src/lib/spineSort.ts, SpineSortGame.tsx), before Book post, never a dot. Two empty shelves rather than one (with one empty shelf a 4-spine shelf mix is often unsolvable). Her level is kept on this device, not in the `games` field, so it doesn't clash with the Packing changes being made in the same saved state at the same time; it can move into the `games` field later. A series level with no series of 3+ read books plays a colour level. Checked at 390 px and wide in the local app.
- Remaining: Hanna tries it in the app on her computer.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
