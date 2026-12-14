---
id: T-0217
title: "Pick the UK Open round by round from each new draw, and the Grand Slam's groups then its knockout"
description: "UK Open: nine rounds from round 1, every round's pairings from a draw typed by Hanna or filled add-only by Claude, picks once a round is drawn, rounds as columns; Grand Slam: 16 groups of 3 with game and group-winner picks, then a 16-player knockout. Handed back to the architect: the bracket shape and the size budget need decisions first."
status: Open
size: full
depends_on: [T-0219]
decisions: [D-0136, D-0137, D-0139]
raised_on: 2026-12-13
done_on: ""
result: []
---

# Goal

Hanna (13 December 2026), approved via feature-chat:

**UK Open (code u)**: about 160 players. Round 1: 64 players; round 2: the 32 winners + 32 new; round 3: 32 winners + 32 new; round 4: 32 winners + the top 32; then last 32, last 16, quarter-finals, semi-finals, final. Rounds 1–3 are drawn before the event, from round 4 on a new random draw after each round. Every round's pairings come from a draw typed by Hanna or filled by Claude (`set_round_draw(bracket, round, pairs)`, add-only, only real winners of the round before, never over hers). A round can be picked once its draw is in; no bonus or champion picks. Rounds as columns side by side (R1 … F, "Round 4 · last 64"), each in drawn order, no connector lines. Smaller fields (158, 153) with byes.

**Grand Slam (code g)**, 2026 format: 48 players in 16 groups of 3, only the group winner to a 16-player knockout. Every group game (48) pickable, each right one a right pick; her group winner follows from her game picks (on a 1-1-1 tie she chooses), a right group winner one more right pick. The real group winner from the results or set by hand / by Claude (`set_group(bracket, group, players, winner?)`, add-only). The 16 winners fill the knockout in the official order (or by hand). Groups and players typed or filled by Claude.

Other tournaments unchanged; old u/g brackets (a fixed tree) still load. A decision for the new bracket shapes; the size test; a demo UK Open (rounds 1–3 drawn, round 4 drawn after round 3, round 5 not yet) and a Grand Slam mid-groups.

# Done when

As above: tests, the demo, the size test, full vitest + build + `harness check` green.

# Notes

- Status Open: the coordinator asked for "Todo"; `harness check` accepts only Open, Doing, Done and Dropped, and Open means not started. Moved to the next update (Hanna); nothing of it is in this push.

- 2026-12-13 developer: handed back before building, for two decisions:
  1. **The bracket shape.** Every bracket today is one binary tree of `size` slots (`playersOf`, `roundOf`, `matchAt`, `nextMatch`, `feeders`, the stats, the MCP and both page views lean on it). A UK Open has new entrants in rounds 2–4 and a fresh draw per round, so a match's players come from that round's draw, not from two matches before; the Grand Slam has groups before a tree. Options: (a) a second bracket kind with per-round pairings (`rounds: number[][]` of slots, names growing as entrants join) and its own views, sharing results, picks and scoring through a small interface; (b) model the UK Open as a 256-slot tree with byes (wrong pairings from round 4, so no); (c) picks only, no stats, for these two. Recommendation: (a), with the tree functions behind that interface.
  2. **The size budget.** A UK Open has about 160 names and 159 matches against the Worlds' 128 and 127. With every T-0209–T-0216 stat at its most the Worlds bracket is already at 31,075 of 31,744 bytes (D-0139, after T-0220): a UK Open with the same stats would need about 7 kB more, over the account server's own 32 kB cap, which only Sander can raise. Options: (a) no per-match stats for u and g (picks, draws and results only, about 12 kB in the worst case); (b) stats for the last 32 on only; (c) ask Sander to raise the hook's cap. Recommendation: (a) or (b), decided with Hanna.
- T-0219's path picks don't apply to UK Open rounds from round 4 (drawn after the round before); they do to the Grand Slam's knockout.

# Log

- 2026-12-13 Hanna: UK Open random draw per round and Grand Slam group picks, approved via feature-chat
- 2026-12-13 Hanna: UK Open picks from round 1
- 2026-12-13 developer: not built; handed back to the architect for the two decisions in the Notes (bracket shape, size budget)
- 2026-12-13 Hanna: moved to the next update
- 2026-12-14 Hanna: size budget answered: picks and results for every round, match stats (as the Worlds) only from the last 32 on, for the UK Open and the Grand Slam's knockout (option b).
- 2026-12-14 lead: bracket shape: option (a), a second bracket kind with per-round pairings behind a shared interface (a team choice, reversible; the architect records it as a decision when the build starts). Both questions answered: ready to build.
