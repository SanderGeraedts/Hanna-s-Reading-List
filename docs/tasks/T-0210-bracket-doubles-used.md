---
id: T-0210
title: "Show the doubles the tournament's legs were won on, with a count each, on the prediction bracket"
description: "A small dartboard in the real colours on the bracket page: each double (D1–D20 and the bull) lights up with its count of legs won once used; filled by Claude through set_doubles, which only ever raises counts."
status: Done
size: full
depends_on: [T-0209]
decisions: [D-0136, D-0137]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026), on her prediction bracket page (`src/components/darts/predict/BracketPage.tsx`, data in `src/lib/darts/predict.ts`, saved in the account's `games` field, D-0136; Claude fills it through the bracket MCP server, D-0137):

1. **"Doubles used" block**: a small dartboard in the classic colours (`BOARD_COLOURS` of the darts Dartboard card). Each double segment D1–D20 lights up when any leg in the tournament was won on it, the bull (inner bull = D25) too; unused ones are dimmed (~0.45, like the medal's unearned rings).
2. **A count per double** (her change the same day): next to each lit double a small number just outside the board (the bull's next to the bull); dark doubles show no number.
3. Under it one line: "18 of 21 used · 211 legs · from 14 of 15 matches" (matches with throw data of matches played, results known). Empty: "No doubles yet". An accessible list ("D20 ×51" …).
4. **Data**: per bracket, compact: 21 counts (D1–D20, bull) plus the matches with data; in the games-field worst-case size test.
5. **MCP** `set_doubles(bracket, counts: {"D20": 51, …}, matches_with_data)`: the counts are the TOTALS for the whole tournament; each count only goes up (max of old and new), the same for matches with data; it never lowers or clears anything. Tested.
6. Demo data (`?bracket=demo&view=bracket`) with a few counts.

# Done when

Tests for the data (only up, clean), set_doubles (only up, never lowers or clears, the guarantee), the block (lit doubles, counts, the line, the accessible list); the block on the dev server with the demo; the worst-case size test still under the budget with every double counted; full vitest + build + `harness check` green.

# Notes

- Never touch `deploy/`, `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, `.github/`, Netlify config.
- No count editing in the app (not asked); Claude fills it.

# Design

A dash card like the T-0209 blocks: the board about 17rem wide, numbers in white on the rim, the lit doubles with a light gold edge and their count in gold just outside the rim; the line centred under it.

# Test

- `src/lib/darts/predictDoubles.test.ts`: reading "D20", "BULL", "D25" …; counts and matches with data only go up (at most all the draw's matches); the cleaner (22 numbers in range, an empty one dropped, a new size clears it); the demo has 18 of 21 used; set_doubles keeps the larger count per double, reports what it kept, refuses unknown doubles and bad counts, never lowers matches with data; the guarantee refuses a lowered count, fewer matches or a cleared board.
- `src/server/bracketMcp.test.ts`: set_doubles through JSON-RPC (raise, then a lower call changes nothing and writes nothing) and the counts in list_brackets.
- `BracketPage.test.tsx`: "No doubles yet"; with counts: the line "3 of 21 used · 6 legs · from 1 of 1 match", the accessible list "D16 ×2, D20 ×3, Bull ×1", three lit doubles and their counts.
- Worst case (`predictStats.test.ts`, T-0209's test with every double at 9999 added): 22,985 bytes of the 24,576-byte budget.

# Log

- 2026-12-13 Hanna: doubles dartboard on the bracket, approved via feature-chat
- 2026-12-13 Hanna: Gilding vs Lee (3-0, no PDC dart data) won-leg doubles: D8 D3 D12 D16 D4 D14 D20 D16 D12 D20 D20 D10 D12 (13 legs). Still without data: Scutt vs Wilson, White vs Cheng.
- 2026-12-13 Hanna: Scutt vs Wilson (3-1, no PDC dart data) won-leg doubles: BULL D10 D4 D10 D18 D20 D6 D10 D16 D8 D20 D8 D4 (13 legs). Still without data: White vs Cheng.
- 2026-12-13 Hanna: show a count per double too
- 2026-12-13 Hanna: White vs Cheng (3-0, no PDC dart data) won-leg doubles: BULL D10 D10 D20 D20 D18 D12 D12 D20 D8 D18 D20 (12 legs). All 15 played matches now covered.
- 2026-12-13 Hanna: White vs Cheng darts per won leg, same order as the doubles: 13 14 12 15 17 21 14 18 16 17 17 12.
- 2026-12-13 Hanna: Gilding vs Lee darts per won leg, same order as the doubles: 12 18 15 17 13 15 15 21 15 14 15 15 16.
- 2026-12-13 Hanna: Scutt vs Wilson darts per won leg, same order as the doubles: 12 14 15 13 11 13 13 16 14 18 17 21 24. All 15 played matches now have doubles and darts per leg.
- 2026-12-13 developer: built the doubles data (`Bracket.dbl`: 21 counts then the matches with data, only ever raised), the "Doubles used" block after "180s and big fishes" (an SVG board in BOARD_COLOURS, unused doubles at 0.45, lit ones with a gold edge and their count outside the rim, the bull's above it; the line and a hidden list for screen readers), set_doubles on the bracket MCP server and the counts in list_brackets; demo counts (18 of 21 used). Looked at the demo on the dev server at phone width: "18 of 21 used · 115 legs · from 19 of 20 matches". Full vitest: 565 files passed (2 skipped), 6805 tests passed (22 skipped); `pnpm run build` built; `harness check`: tasks, decisions, engineers, generated files all ✓.
- 2026-12-13 Hanna: the doubles board follows the Legs block's tournament/round switch
- 2026-12-13 developer: `Bracket.dbl` is now per round (each round 21 counts then that round's matches with data), the board in the Legs block follows its ‹ Whole tournament › switch ("No doubles yet" for a round without any), and set_doubles takes a `round`; demo counts spread over the rounds. Tests in `predictDoubles.test.ts` and `BracketPage.test.tsx` rewritten for rounds.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
