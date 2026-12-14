---
id: T-0201
title: "Show each tournament round's target, the pages still needed and a recap after it"
description: "Round preview with the opponent's final target and pages per day, a live 'pages to win' countdown, and a recap card after each round."
status: Done
size: full
depends_on: [T-0199]
decisions: [D-0118]
raised_on: 2026-12-12
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (12 December 2026, the Worlds is running) wants a clear target per tournament round, on the
tournament card (`TournamentCard.tsx`, `TournamentsSlot.tsx`; scores in `tournaments.ts`).

1. **Round preview** (before a round's first day, and on the round's days): her opponent, their
   **final target** for the round (she chose to see it up front: the opponent score the round will
   end with, from `usualCalendarDay` × the round's days × the round factors, the same formula as the
   knock-out, worked out for all the round's days) and the pages a day she needs: "Beat 186 by
   Sunday: about 47 a day".
2. **Pages to win**, during a round: "34 more pages to win this round" (target − her score so far,
   a tie is hers so she needs to reach the target); when she is past it: "You're ahead of their
   target 🎯".
3. **Round recap**, after a round: a small card under the bracket with both scores, the days played
   and her top book of that round (most darts pages in the round's days). It stays until the next
   round's result replaces it.

Premier League: per league night (her 7 days against their target). World Cup: her team score with
her dog (as in the knock-out). Nothing saved.

# Done when

Unit tests for the target and the pages-to-win (the target equals the opponent's final score in
`knockout()` once the round is over), shown on the dev server (`?demo=1&preview=world-cup`), full
vitest + build + `harness check` green.

# Notes

Make sure the shown target is exactly the opponent's final score: compute it from the same code
path (refactor `knockout` so the full-round score is one function both use).

# Design

Small lines in the card's existing style; the recap a compact card with the book cover/title.

# Test

- `pnpm exec vitest run src/lib/darts/roundTarget.test.ts src/components/darts/roundTarget.test.tsx src/lib/darts/tournaments.test.ts src/lib/darts/worldCup.test.ts src/lib/darts/news.test.ts`:
  5 files, 40 tests passed. Among them: the target equals the opponent's final score in every
  round of a finished knock-out (and in the World Cup pairs), it doesn't move during the round,
  pages to win = target − her score, the preview before a round, the Premier League night, the
  recap with its top book.
- Dev server (`?demo=1`, then `?preview=world-cup`, Darts tab): the World Cup card shows
  "🎯 Their target: 186 by Monday" and "You're ahead of their target 🎯" under the live score.
  The recap only shows after a round is decided, which the preview (a cup starting today) doesn't
  reach: it is covered by the component test.
- Full run: `pnpm exec vitest run --exclude ".claude/**"`: 557 files passed (2 skipped), 6726
  tests passed (22 skipped); `pnpm run build` OK; `pnpm exec harness check` all ✓.

# Log

- 2026-12-12 lead: grilled with Hanna; she asked to build, push when all is finished.
- 2026-12-13 developer: built on branch `rounds-holidays-2026-12-12` (local, not pushed).
  `knockout()` now works out the opponent's score with one function, `opponentAfter(perDay, days)`,
  for the score so far and for the whole round, and keeps the round's target in `Knockout.targets`
  (no score changes: same sum as before). New `src/lib/darts/roundTarget.ts`: the round to aim at
  (the one being played, else the next one she is drawn in), "Beat 186 by Sunday: about 47 a day",
  "34 more pages to win this round" / "You're ahead of their target 🎯" / "Level with their target:
  a tie is yours 🎯", the Premier League night (her 7 days against their score of the night), and
  the recap of her last decided round (both scores, days played, top book with its cover).
  Shown on the tournament card. Choice: before a round starts, the target can still move a little,
  because the opponent's pace comes from her reading up to the day before the round; from the
  round's first day it is fixed. Checks: see *Test*.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
