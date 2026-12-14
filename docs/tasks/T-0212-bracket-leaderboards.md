---
id: T-0212
title: "Show player leaderboards (average, 180s, checkout, quickest) on the prediction bracket"
description: "A Leaderboards block with tabs Average, 180s, Checkout and Quickest over the whole tournament or one round, top 5 with show all, knocked-out players greyed with a cross; filled by Claude through the add-only MCP stats; a Whole tournament step in every round switcher; the brackets budget raised to 31 kB (D-0139)."
status: Done
size: full
depends_on: [T-0209, T-0211]
decisions: [D-0136, D-0137, D-0139]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026), on her prediction bracket page (data in `src/lib/darts/predict.ts`, D-0136;
Claude fills it through the bracket MCP server, D-0137):

1. **Leaderboards block** with tabs **Average · 180s · Checkout · Quickest**:
   - top 5, then "Show all (n)" / "Show top 5"; empty state "No leaderboard yet";
   - Average is exact: Σ points ÷ Σ darts × 3 over the player's matches;
   - Checkout counts only players with at least 10 checkout tries (hit ÷ tried);
   - Quickest sorts by the quickest leg, then by the most legs won in 12 darts or fewer;
   - a tie: the player who reached the value in an earlier match stays above;
   - knocked-out players stay in the list, greyed, with a ✕ ("knocked out" for screen readers);
   - on a phone the tabs sit side by side above the table.
2. **A round switcher** in the block, "Whole tournament" by default.
3. **A "Whole tournament" step in every round switcher** (Averages, Best checkout %, Legs, Leaderboards); on the whole tournament the Averages and Checkout lines show their round. All switchers share the Legs block's look.
4. **Data via MCP, add-only**: points, darts, checkout tries, quickest leg and legs in 12 darts or fewer per player per match, in `set_results` and `set_stats`.
5. If the data doesn't fit, record a decision; keep the worst-case size test. The demo includes a knocked-out player.

# Done when

Tests for the four boards (sums, the minimum tries, the tie rule, knocked out, a single round), the MCP fields (add-only), the block (tabs, show all, ✕, the switch) and the switchers' Whole tournament step; the worst-case size test under the budget; on the dev server with the demo; full vitest + build + `harness check` green.

# Notes

- Never touch `deploy/`, `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, `.github/`, Netlify config.
- Storage: five more kinds in `Bracket.stats` per match, after the T-0209 ones: `pt` (points), `d` (darts), `tr` (checkout tries), `q` (quickest leg, 9 or more), `q12` (legs in 12 darts or fewer), two values each (side 0 = the first player of the match), trailing empty values left off.
- Budget: the worst case (a full 128-player draw, every value at its most) is 30,213 bytes, over the old 24 kB; D-0139 raises `PREDICT_BUDGET` to 31 kB, under the account server's own 32 kB cap, so no server change.

# Design

The Leaderboards card in the T-0209 style: the shared ‹ Whole tournament › switch at the top, a row of four tabs (`role="tab"`), a compact table (rank, player, value, for Checkout "hit/tried", for Quickest "12 · 3 legs ≤12"), knocked-out rows at 55% with a ✕ after the name, and a quiet "Show all" link button under it.

# Test

- `src/lib/darts/predictLeaders.test.ts`: Average from points and darts (not a mean of match averages), 180s added up with the earlier-match tie rule, Checkout only from 10 tries, Quickest then legs in 12 or fewer, knocked out from every result, a single round sums only its matches, the demo has all four boards with a knocked-out player; the MCP fields for winner and loser, hers kept.
- `src/components/darts/predict/BracketPage.test.tsx`: the block with tabs, Show all, the ✕ rows and the round switch; Averages over the whole tournament showing each line's round.
- `src/lib/darts/predictStats.test.ts`: worst case 30,213 bytes, under 31 kB (D-0139) and the hook's 32 kB; `src/lib/gamesRoom.test.ts` now checks the whole `games` field under 40 kB (was 32 kB) with brackets at 31 kB.

# Log

- 2026-12-13 Hanna: player leaderboards, approved via feature-chat
- 2026-12-13 Hanna: a Whole tournament option in every round switcher
- 2026-12-13 developer: built the five new stat kinds (`pt`, `d`, `tr`, `q`, `q12`) in `set_results`/`set_stats` (add-only, checked by the guarantee), `leaderboard()` and `knockedOut()` in `predictStats.ts`, the Leaderboards block (tabs, top 5 / show all, ✕ for knocked out, round switch, "No leaderboard yet"), a shared `ScopeSwitch` with a Whole tournament step for Averages, Best checkout %, Legs and Leaderboards (lines show their round), demo values with a knocked-out player; D-0139 raises the brackets budget to 31 kB (worst case 30,213 bytes). Full vitest: 567 files passed (2 skipped), 6829 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks, decisions, engineers, generated files all ✓. The dev-server look comes with T-0214's Stats section.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
