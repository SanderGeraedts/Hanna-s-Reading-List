---
id: T-0219
title: "Close picks at the session's start time and let later rounds of one session be picked through the bracket"
description: "Picks close at 11:59 (afternoon) or 17:59 (evening) Dutch time on the match day, the session stored as one letter a match and filled add-only through set_match_days; a later match of the same session is a path pick from your own winners before it, scored when that player wins it, greyed when they are out."
status: Done
size: full
depends_on: [T-0213]
decisions: [D-0136, D-0137, D-0139]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026):

1. Until now picks closed at midnight before the match day (`pickClosed`, 6 Dec 2026). New: in Dutch time (Europe/Amsterdam) an afternoon match closes at 11:59 on its day and an evening match at 17:59; a match without a session counts as afternoon.
2. The session per match: set by Hanna on 🏁 Results, filled by Claude through `set_match_days` (an optional `session`, add-only, hers never overwritten).
3. **Path picks**: when a match's picks close before its two players are known (later rounds in the same session, like a European Tour Sunday evening), everyone picks "through the bracket": per side their own pick of the match before (or the known winner). Right when that player really wins that match; a player already out can't score and shows grey. Matches whose players are known before closing work as before.
4. For every tournament. Old brackets still load (no session = afternoon).

# Done when

Tests with a fixed clock for 11:59 / 17:59 (winter and summer time), path picks and their scoring, dead paths, the MCP add-only; the demo has an evening with path picks; full vitest + build + `harness check` green.

# Notes

- Storage: `Bracket.sess`, one letter per match (`a`, `e`, `-` not set), trailing `-` left off: at most 127 bytes; the worst case is 29,068 bytes of the 31,744-byte budget (D-0139).
- T-0213 added no stored start times: the Worlds' order of play gives a session where the official draw is in (`matchTime`), else the stored letter, else afternoon. A stored letter wins.
- The clock: `dutchClock()`; the page re-renders once a minute and checks again when a pick is tapped. Without a time (older callers) the whole day counts, as before.
- A path match: its players aren't known and a match before it that is still to be played closes at the same moment (or is itself a path match).
- T-0217's UK Open rounds from round 4 are drawn after the round before, so they are never path matches; the Grand Slam's knockout is.

# Design

A path match shows a bold "Your path" line and the player buttons of her own winners; a pick whose player is out is greyed. Day lines say "picks close at 17:59" on the day and "picks close tomorrow at 11:59" the day before. On 🏁 Results a small "Session" select per open match: Not set (afternoon/evening from the order of play), Afternoon · picks close 11:59, Evening · picks close 17:59.

# Test

- `src/lib/darts/predictSessions.test.ts`: Dutch time in winter and summer from a fixed clock; 11:58 open, 11:59 closed, 17:58/17:59 for the evening, no session = afternoon, no time = the whole day; the session letters cleaned and old brackets unchanged; path matches and their options, not on another day or session, closed at 17:59; scoring a path pick, a dead one; `set_match_days` session add-only and the guarantee; get_round's session, closing time and path flag; Claude's path pick and its refusals.
- `src/components/darts/predict/BracketPage.test.tsx`: at 13:00 Dutch time an evening bracket shows "picks close at 17:59", her quarter-final picks make the semi-final's "Your path", the path pick saved, the session set on Results.

# Log

- 2026-12-13 Hanna: picks close 11:59 / 17:59 on the day; path picks for later same-evening rounds, approved via feature-chat
- 2026-12-13 developer: built `Bracket.sess`, `sessionOf`/`closesAt`/`dutchClock`, `pickClosed` and `setPick` with the time, path matches (`pathMatch`, `pathOptions`, `deadPick`), the session select on Results, "Your path" on the cards, `session` in set_match_days (add-only, in the guarantee), session/picks_close/path_pick in get_round and Claude's path picks; demo: today's match in the evening, tomorrow's in the afternoon, the quarter-finals to the final on one evening. Looked at the demo on my dev server (port 3001, then stopped): the semi-finals show "Your path" at 1280 px and 390 px. Worst case 29,068 bytes. Full vitest: 573 files passed (2 skipped), 6867 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (185), decisions (130), engineers, generated files all ✓.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
