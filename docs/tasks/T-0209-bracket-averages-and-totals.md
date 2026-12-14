---
id: T-0209
title: "Show a round's best and lowest averages and the tournament's 180s and big fishes on the prediction bracket"
description: "Per match averages, 180s and big fishes entered by Claude through the bracket connection (or by Hanna); a top 5 / lowest 5 averages block per round and a totals block with the record and whether it is on track."
status: Done
size: full
depends_on: []
decisions: [D-0136, D-0137]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026), on her prediction bracket page (the real Worlds, `src/components/darts/predict/BracketPage.tsx`, data in `src/lib/darts/predict.ts`, saved in the account's `games` field, D-0136; Claude plays along through the bracket MCP, `src/server/bracketMcp.ts`, D-0137):

1. **Per-match stats**: for each match, both players' 3-dart average (one decimal), number of 180s and of big fishes (170 checkouts). Optional on `Bracket` (older brackets still load).
2. **Entered by Claude**: extend the MCP: `set_results` takes optional stats per result, and a new tool (e.g. `set_stats`) fills stats for matches that already have a result. Like everything in this MCP: **only fills what is empty, never changes what Hanna entered** (a value she typed is hers). Hanna can type or fix a value herself in the app (where she enters/sees a result).
3. **Records**: a new MCP tool (e.g. `set_records`) lets Claude enter, per tournament code, the record most 180s and most big fishes in one edition with the edition it was set ("2024/25"); Hanna can correct them in the app. Kept with her brackets (not per bracket if a per-code store is smaller).
4. **Averages block**: top 5 and lowest 5 player-averages of a round: flag, player, average, opponent ("Luke Littler · 104.2 · beat Ryan Joyce"), a green mark for a win, grey for a loss. Shows the round being played now, else the last round with averages; ‹ › arrows switch rounds. "No averages yet" when none.
5. **Totals block**: 180s and big fishes so far in the tournament, the record (with its edition) and "on track": expected = total so far ÷ matches with stats × all matches of the tournament (size − 1). "on track 🔥" when expected > record, else "behind". "No stats yet" when none.
6. Both blocks next to Today's games / Latest results, fitting a phone.
7. **Best checkout %** (added 13 December 2026): per player per match the checkout percentage (one decimal) and the checkouts hit, in the same per-match stats (optional, fill only empty, typed or fixed by Hanna where she edits stats; `set_stats` and the stats in `set_results` take them). A block per round exactly like the averages block (same card, same ‹ › switching: round being played now, else the last round with data; rows flag · player · 64.3% · beat/lost to Opponent, green mark for a win, grey for a loss), **top 5 only**. A player counts only with at least 3 checkouts hit in that match (3/3 = 100% doesn't top it). Empty: "No checkout stats yet". Demo stats include checkouts; the worst-case size test too. (Claude's later source: Sport1 statistik pages, CHECKOUTS and CHECKOUT_PERCENTAGE; no code for it here.)

# Done when

Tests for the stats data (clean/merge, never overwrite hers), the MCP tools (fill only empty), top/lowest 5 per round, the on-track sum; both blocks on the dev server with the bracket demo (`?bracket=demo&view=bracket`, with demo stats). Worst-case size of the games field with stats for a 128-player bracket stays under its limit (size test). Full vitest + build + `harness check` green.

# Notes

- Storage: compact (e.g. per match one string "1042,987,3,1,0,0" or base-36), and check the `games` field limit used by the predict brackets; if it can't fit without a server/NAS change, stop and report.
- Never touch `deploy/`, `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, `.github/`, Netlify config.

# Design

Two compact cards in the page's existing style (darts pastels); numbers right-aligned; "🔥" only when on track.

# Test

- `src/lib/darts/predictStats.test.ts`: stats set and cleared per value, only for matches with both players known; typed averages and percentages; the cleaner (bad values and unknown matches dropped, older brackets load as before); an undo keeps the match's own stats and clears the later ones; the newer device/server copy carries them; records (set, clear, clean); averages top 5 and lowest 5 (never one in both) and the round the block opens on; best checkout % top 5 with the 3-checkout minimum; the 180s and big fishes sum and "on track" (expected > record; a 128 draw counts 127 matches).
- **Worst case** (same file): a full 128 draw (30-letter names, 4 people, every pick, result, day and seed, every stat at its longest incl. checkouts), records for every tournament, 200 flags and a saved top 32: **22,868 bytes of the 24,576-byte budget** (the stats 5,081 bytes), untouched by the cleaner; under the account server's own 32 kB cap for the brackets, and with the room at its 4 kB most under the `games` field's 64 kB. No server change needed.
- `src/lib/darts/predictMcpStats.test.ts`: set_results with stats, set_stats (fills only empty, keeps and reports what is there, refuses unplayed matches and bad values, checkouts too), get_round's stats, set_records (only unset, by code or bracket id), and the guarantee refusing a changed or cleared stat or record.
- `src/server/bracketMcp.test.ts`: the tools list, and set_results with stats, set_stats and set_records through JSON-RPC.
- `BracketPage.test.tsx`: the three blocks' empty states, typing stats (incl. checkouts) and a record on the page, the top lists and "on track 🔥"; `predictDemo.test.ts`: the demo fills all three blocks.

# Log

- 2026-12-13 lead: grilled with Hanna; she said build and push.
- 2026-12-13 Hanna: add best checkout % top 5, via feature-chat in session 9d
- 2026-12-13 developer: built the per-match stats (`Bracket.stats`: one text per match, six values, ten once a checkout value is in), records per tournament code (`Predict.records`), the Averages, Best checkout % and "180s and big fishes" blocks after Today's games / Top 32, the stats fields under a played match on 🏁 Results and "Edit the records"; MCP: set_stats and set_records, stats in set_results, stats in get_round and records and code in list_brackets. Touched tests: 9 files, 117 passed; tsc clean. Looked at the demo (`?bracket=demo&view=bracket`) on the dev server at phone and desktop width: all three blocks show (180s on track 🔥, big fishes behind); fixed a wrapping number and the stats table's name column (the table scrolls sideways on a phone).
- 2026-12-13 developer: with T-0210 and T-0211 on the same branch, full vitest: 566 files passed (2 skipped), 6817 tests passed (22 skipped); `pnpm run build` built; `harness check` all ✓. The worst case with all three tasks' data at its most: 24,222 bytes of the 24,576-byte budget.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
