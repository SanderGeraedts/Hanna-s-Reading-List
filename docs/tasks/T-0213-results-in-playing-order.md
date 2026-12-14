---
id: T-0213
title: "List the matches in playing order when filling in results, played ones at the end"
description: "On 🏁 Results a round's matches without a result come first in playing order (day, then the official order of play, then the draw; no day last), those with a result below in the same order, re-sorted on a save; the Score card and the stat blocks are only as tall as their content."
status: Done
size: small
depends_on: []
decisions: [D-0136]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026), filling results by hand on her prediction bracket:

1. Matches **without** a result first, in playing order: match day, then start time if known, else the draw order; matches with no day last within the group.
2. Matches **with** a result below, also in playing order.
3. Re-sort on a save (a winner tapped or undone), never while she is typing.
4. Only the results-entry view changes; the picks view and the bracket drawing stay as they are.
5. The Score card is only as tall as its content (not stretched to Latest results' height); the stat blocks the same.

# Done when

Tests for the order (Worlds round by the order of play, a result moves below, days then draw without an order of play, no day last); the Score card and the stat blocks with `align-self: start` checked on the dev server at desktop width; full vitest + build + `harness check` green.

# Notes

- Start times are not stored: they come from the static Worlds order of play (`src/lib/darts/orderOfPlay.ts`, `matchTime`, T-0194), so no new data and no MCP change. Without it (another bracket, or a round whose order of play isn't published yet) the order is day, then the draw.
- `resultsOrder(b, round, count)` in `orderOfPlay.ts`; `BracketPage.tsx` uses it in results mode. The order follows the saved results only: typing a stat changes nothing in it.

# Test

- `src/lib/darts/resultsOrder.test.ts`: the Worlds first round in the order of play (Littler v Kist third), two results moving below in playing order, day order with no day last and the draw as tie-break.

# Log

- 2026-12-13 Hanna: when filling results by hand, list matches in the order they're played
- 2026-12-13 Hanna: matches with a result move to the end
- 2026-12-13 Hanna: the Score card is too tall, remove the unused space
- 2026-12-13 developer: built `resultsOrder` (open first, then played; each by day, the official order of play, the draw) for the 🏁 Results view, and `align-self: start` for the Score card (`bracket-score-card`) and the stat blocks (`bracket-stats-card`). Times come from the static order of play, so nothing new is stored. Looked at the demo at 1280 px on my dev server (port 3001): the Score card only as tall as its table. Full vitest: 571 files passed (2 skipped), 6853 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (181), decisions (130), engineers, generated files all ✓.
- 2026-12-13 Hanna: remove the space between the cards above the bracket (Score, Latest results, Today's games, Top 32)
- 2026-12-13 developer: the cards above the bracket in two flex columns (left Score and Today's games, right Latest results and the top 32), each straight under the one before; one column on a phone in the old order (Score, Latest results, Today's games, top 32), checked on my dev server at 1280 px and 390 px. Full vitest: 573 files passed (2 skipped), 6867 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (185), decisions (130), engineers, generated files all ✓.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
