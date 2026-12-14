---
id: T-0216
title: "Show the highest checkouts, a first-9 average leaderboard and comebacks on the prediction bracket"
description: "A Highest checkouts top 5 with the round switch, a First 9 tab in Leaderboards (from 5 legs), and a Comebacks list in the records block; six new per-match stats filled add-only by Claude, saved in base 36 (D-0140) to stay in the 31 kB budget."
status: Done
size: full
depends_on: [T-0212, T-0214]
decisions: [D-0136, D-0137, D-0139, D-0140]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026):

1. **Highest checkouts**: a top 5 next to Best checkout % in the Stats section, as "170 · Chris Dobey vs C. Dekker · Round 1", with the whole tournament / round switch; a tie: the earlier match first.
2. **First-9 average**: a fifth Leaderboards tab: Σ points of the first 3 visits of every leg ÷ Σ darts in them × 3 (a leg that ended sooner counts what was thrown); at least 5 legs to be listed; follows the Leaderboards round switch.
3. **Comebacks** in the 180s/big-fish/9-darter block: (a) the winner was behind in sets at some point ("Cor Dekker beat Chris Dobey 3-2 from 1-2 down"); (b) the winner won the deciding set after being 2 or more legs behind in it ("from 0-2 down in the deciding set"). Biggest first (sets behind, then legs), top 5 and "Show all", "No comebacks yet".
4. Stored per match, add-only through the MCP; re-check the size budget; demo data for all three.

# Done when

Tests for the storage (range, add-only), the three lists (order, ties, rounds, the 5-leg minimum, both comeback kinds), the MCP fields, the blocks on the page; the worst-case size test under the budget; full vitest + build + `harness check` green.

# Notes

- Six new stat kinds, appended to `STAT_KINDS`, two values each (the match's first player first): `hc` highest checkout (2–170), `f9` first-9 points, `f9d` first-9 darts, `ss` sets won (legs in a match without sets), `cbs` both players' sets when the winner was furthest behind, `cbl` both players' legs in the deciding set when the winner was furthest behind in it.
- MCP fields in `set_results` and `set_stats`: `winner_/loser_highest_checkout`, `_first9_points`, `_first9_darts`, `_sets`, `_sets_when_most_behind`, `_deciding_set_legs_when_most_behind`; only empty values are filled.
- Legs for the 5-leg minimum: first-9 darts ÷ 9, rounded up.
- Size: in the old comma format the worst case would have been about 34.5 kB, over the server's 32 kB; D-0140 saves the stats in base 36 at a fixed width: 28,931 bytes with everything.

# Design

Highest checkouts like the averages list, the number first in gold. The First 9 tab after Quickest, "105.20 · 6 legs". Comebacks as a short numbered list under the records' rows, with a quiet "Show all (n)".

# Test

- `src/lib/darts/predictMore.test.ts`: the new values stored and refused out of range, set_stats filling only empty ones with the side by winner/loser; highest checkouts order, ties and a round; first-9 from 5 legs, exact sum, a round; comebacks both kinds, the order and the lines; the demo.
- `src/components/darts/predict/BracketPage.test.tsx`: Highest checkouts (5 lines), the First 9 tab, the Comebacks list, "No checkouts yet" and "No comebacks yet".
- `src/lib/darts/predictStats.test.ts`: the base-36 text of a match with every value at its most; worst case 28,931 bytes.

# Log

- 2026-12-13 Hanna: three more stats, approved via feature-chat
- 2026-12-13 developer: built the six stat kinds in base 36 (D-0140), `highestCheckouts`, the `f9` leaderboard, `comebacks`/`comebackLine`, the Highest checkouts block, the First 9 tab and the Comebacks list, the MCP fields, demo values (every fifth match a comeback). Full vitest: 571 files passed (2 skipped), 6853 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (181), decisions (130), engineers, generated files all ✓.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
