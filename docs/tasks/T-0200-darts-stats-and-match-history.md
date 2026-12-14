---
id: T-0200
title: "Add best darts night, average per month, tournament record, checkout % and match history to the darts stats"
description: "Five new things in the darts room's Stats: best night, a month-by-month average chart, a card per tournament, checkout % and a folded match history."
status: Done
size: full
depends_on: [T-0199]
decisions: [D-0116, D-0118]
raised_on: 2026-12-12
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (grilled 12 December 2026) wants more darts numbers in the Stats section of the darts room
(`Sections.tsx` Stats, `stats.ts`). Nothing new is saved: all worked out from her books, like the
rest of the darts stats.

1. **Best darts night**: her highest *game score* on one darts night ever (the tournament pages:
   `season().byDay`, i.e. normal pages doubled, genre boost, plus sleep reads and podcasts as they
   are, T-0199), with the date and the books that made it (`books` of that day, titles).
2. **Average per month**: a small pastel bar chart, one bar per month since the kick-off, the
   average (pages per reading day, the same pages as the 3-dart average since T-0199: sleep reads
   and podcasts in, not doubled) on top of each bar. Tap a bar: that month's pages and reading days.
   Must fit a phone (scroll sideways or squeeze when many months).
3. **Tournament record**: a small card per tournament she has played (from `season().tournaments`),
   each year's result as a line ("2026 · semi-final", "2027 · champion 🏆"; Premier League: her
   place / champion), her best result highlighted. Skipped tournaments (entries) are left out.
4. **Checkout %**: of all 501 legs where she reached 0 (`herLeft <= 0` at some point), the share
   she checked out (won) before the Bookworm. Shown as a tile like "62% · 8 of 13"; "–" before any.
5. **Match history**: under Stats, a folded "Match history" (closed until tapped, `<details>`
   is fine). One row per finished 501 match, newest first: dates, sets score (e.g. 3–1) and 🏆
   when she won. Tapping a row shows each set's legs and the books that checked them out.

# Done when

New unit tests for each calculation pass (`src/lib/darts/*.test.ts`), the Stats section shows all
five on the dev server with demo data (`?demo=1`), full vitest + build + `harness check` green.

# Notes

- Pastel darts tokens (lilac, pink, peach, butter, mint, sky); follow the existing tiles' look.
- T-0202's new flights use the best night and checkout % from here: export them as functions.

# Design

As above; keep it calm and compact; the history stays folded so the room doesn't grow.

# Test

- `src/lib/darts/history.test.ts` (10 tests): best night (darts nights only, up to today, books biggest first; null before), average per month (every month since the kick-off, empty months as "–"), tournament record (wording, Premier League place, best marked, field sizes compared), checkout % (decided legs on a finish only), match history (finished only, newest first, legs and checkout books).
- `src/components/darts/DartsPage.test.tsx`: the Stats card shows the best darts night, checkout %, average per month and a closed match history.
- `pnpm exec vitest run src/lib/darts/history.test.ts src/components/darts/DartsPage.test.tsx`: Test Files 2 passed (2), Tests 15 passed (15).

# Log

- 2026-12-12 lead: grilled with Hanna; she asked to build, push when all is finished.
- 2026-12-12 developer: built `src/lib/darts/history.ts` (bestNight, monthlyAverages, tournamentRecord, checkoutRate, matchHistory, exported for T-0202) and `StatsMore.tsx` (month bars that scroll sideways on a phone, tap for pages and reading days; record cards with the best line in lilac with a star; folded match history with a fold per match). Choices: the Premier League line says "final" / "semi-final" when she reached the final night, otherwise her league place ("3rd place"); a tournament still running says "still playing"; the best line is only marked once a tournament has two or more years. Check: Test Files 2 passed (2), Tests 15 passed (15). Remaining: Hanna looks at the Stats section in the local app.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
