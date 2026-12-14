---
id: T-0211
title: "Show the legs (doubles, quickest legs, darts per leg) and a 9-darter watch on the prediction bracket"
description: "A Legs block with the doubles board, the quickest legs and a darts-per-leg chart for the whole tournament or a round, and a 9-darter watch with its record in the totals block; filled by Claude through add-only MCP tools."
status: Done
size: full
depends_on: [T-0209, T-0210]
decisions: [D-0136, D-0137]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026), on her prediction bracket page (data in `src/lib/darts/predict.ts`, saved in the account's `games` field, D-0136; Claude fills it through the bracket MCP server, D-0137):

1. **"Legs" block**: the T-0210 doubles board moves into it. Under the board:
   - **Quickest legs**: darts only, no names: the 5 lowest darts counts that occurred with how many legs each ("10 darts ×1 · 11 darts ×8 · …").
   - **Darts per leg**: a small bar chart of legs per darts count (from the fewest to the most that occurred), the quickest bar highlighted, an accessible text alternative, and the average ("15.6 darts per leg").
   - **Scope**: "Whole tournament" by default; the same ‹ › arrows as the averages block step through single rounds. So the histogram is stored per round (the whole tournament is their sum).
2. **9-darter watch** in the "180s and big fishes" block: before any, "No 9-darter yet" with the record (most 9-darters at one edition, a record filled by MCP like the 180s record) and on track by matches played (as the 180s); after one or more, a gold card listing each as player vs opponent · round (names shown here), with a short confetti burst once per new 9-darter per device (seen ones remembered in localStorage; no confetti with reduced motion).
3. **Data**, compact, in the size test: per round a darts histogram; a list of 9-darters {player, opponent, round}.
4. **MCP**, add-only: `set_leg_darts(bracket, round, counts)` (the round's totals, each count max(old, new)); `add_nine_darter(bracket, player, opponent, round)` (ignored when already there); the 9-darter record through `set_records`. Tests.
5. Empty state "No legs yet"; on a phone the blocks stack; the demo has one 9-darter.

# Done when

Tests for the data (only up, clean), the sums (quickest, bars, average, on track), the MCP tools (add-only, the guarantee), the block and the 9-darter card with its confetti once per device; both on the dev server with the demo; the worst-case size test still under the 24 kB budget; full vitest + build + `harness check` green.

# Notes

- Never touch `deploy/`, `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, `.github/`, Netlify config.
- Storage: `Bracket.legs` per round the legs per number of darts from 9 (index 0 = 9 darts, 40 and over together, at most 999 a place, trailing zeros left off); `Bracket.nine` as [player slot, opponent slot, round] (draw slots, not names, to stay small; at most 12); the record as `records[code].n`.

# Design

The Legs card in the T-0209 style: the board (T-0210), the ‹ Whole tournament › switch, "Quickest legs" as one line, "Darts per leg" as light bars with the quickest in gold and a few darts labels under them, the average centred under the chart. The 9-darter card is a gold gradient inside the totals card.

# Test

- `src/lib/darts/predictLegs.test.ts`: darts per leg per round only going up (40 and over together, out of range refused), the cleaner, a new size clears it; the whole tournament is the rounds' sum; the quickest five, the bars (gaps kept) and the average; 9-darters added once, by slots, at most 12, cleaned; the watch (on track by matches played); the demo; set_leg_darts (totals, keeps the larger, reports what it kept, refuses under 9 darts and bad counts), add_nine_darter (by name or slot, the same one ignored), the 9-darter record in set_records, and the guarantee refusing a lowered count, a removed 9-darter or a changed record.
- `src/server/bracketMcp.test.ts`: both tools through JSON-RPC (a lower call and a repeat change nothing and write nothing) and `legs` in list_brackets.
- `BracketPage.test.tsx`: "No legs yet" and "No 9-darter yet"; the quickest line, the average and the hidden list for the whole tournament, then one round after ›; the gold card with the names; the confetti fires once over two renders, the seen one remembered.
- Worst case (`predictStats.test.ts`, with every darts-per-leg count at 999 in every round, 12 9-darters and every record added): 24,222 bytes of the 24,576-byte budget.

# Log

- 2026-12-13 Hanna: legs records, approved via feature-chat
- 2026-12-13 Dobey vs Dekker (2-3), from Hanna's Sport1 ticker PDF, per leg winner/darts/double: S1: Dobey ?/? (16 left, unclear), Dobey 11 D20, Dobey 16 D10. S2: Dekker 15 D10, Dobey 11 D16, Dekker 16 D20, Dobey 18 D8, Dekker 17 D11. S3: Dobey 18 D12, Dekker 15 D20, Dobey 19 D8, Dobey 11 D20. S4: Dekker 16 D12, Dekker ?/? (64 left, unclear), Dekker 15 D4. S5: Dobey 12 BULL (170 checkout), Dekker 14 D20, Dobey 13 D12, Dekker 16 D16, Dekker 15 D18, Dekker 15 D20.
- 2026-12-13 developer: built `Bracket.legs` and `Bracket.nine`, the "most 9-darters" record, the Legs block (the doubles board moved in, ‹ Whole tournament › switch, quickest legs, darts-per-leg bars with the quickest in gold, average, hidden list), the 9-darter watch in "180s and big fishes" (gold card, confetti once per device, none with reduced motion), set_leg_darts and add_nine_darter on the bracket MCP server, `nine_darters` in set_records, `legs` in list_brackets; demo with darts per leg and one 9-darter. Looked at the demo on the dev server at phone width: board, "9 darts ×1 · 10 darts ×1 · 11 darts ×9 · 12 darts ×20 · 13 darts ×33", the chart, "14.5 darts per leg", and the gold card "Luke Littler vs Ryan Joyce · Last 32"; dev server stopped. Full vitest: 566 files passed (2 skipped), 6817 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks, decisions, engineers, generated files all ✓.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
