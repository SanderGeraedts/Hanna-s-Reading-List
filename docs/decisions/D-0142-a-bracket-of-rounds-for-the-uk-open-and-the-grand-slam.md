---
id: D-0142
title: "The UK Open and the Grand Slam are a second bracket kind: rounds with their own draw, behind the tree's functions"
description: "A bracket with `rd` (per round two draw entries a match) is a bracket of rounds: the UK Open (160 slots, nine rounds, a new draw each round, players joining in rounds 2–4) and the Grand Slam (16 groups of 3, then a knockout of 16); results, picks, days, sessions, scores and stats go through the same functions as a tree, which read its shape; match stats only from the last 32 on; older u/s brackets without `rd` stay trees."
status: Accepted
date: 2026-12-18
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [games, darts, brackets, storage, budget]
---

# Context

Every prediction bracket (T-0170, D-0136) was one binary tree of `size` slots: a match's players come
from the two matches before it. Hanna (13 Dec 2026, T-0217) wants the UK Open as it is played: about
160 players, players joining in rounds 2, 3 and 4 (the top 32), and from round 4 a new random draw
after every round; and the Grand Slam's 2026 format: 48 players in 16 groups of 3, only the group
winner to a knockout of 16. Neither fits a tree. Considered: (a) a second bracket kind with per-round
pairings behind a small interface; (b) a 256-slot tree with byes (wrong pairings from round 4); (c)
picks only, no stats. The team chose (a) (14 Dec 2026). The size budget (D-0139, 31 kB) can't hold a
UK Open with every match stat; Hanna chose stats only from the last 32 on (14 Dec 2026).

The task called the Grand Slam "code g"; in the app `g` is the World Grand Prix and the Grand Slam is
`s`. This decision is about `u` and `s`.

# Decision

1. **The kind.** A bracket of code `u` or `s` with an `rd` array is a bracket of rounds
   (`src/lib/darts/rounds.ts`); without `rd` it is a tree, so older UK Open and Grand Slam brackets
   load as before. New `u` and `s` brackets are brackets of rounds.
2. **The shape.** Fixed per code: the UK Open has 160 slots (round 1: 0–63 in draw order, joining in
   round 2: 64–95, round 3: 96–127, round 4, the top 32: 128–159) and 32, 32, 32, 32, 16, 8, 4, 2, 1
   matches; the Grand Slam has 48 slots in groups of three (A: 0–2 …) and 48 group games (each pair of
   a group once), then 8, 4, 2, 1. Matches are numbered round by round, as in a tree.
3. **The draw.** `rd[r]` holds two entries per match of round r, or nothing: a slot, slot count + a
   match of the round before (its winner, for rounds drawn before that round is played), `-2` a bye,
   `-1` not drawn. The UK Open's rounds 2 to the semi-finals are drawn (by her, or by Claude with
   `set_round_draw`); its round 1 is the typed draw and its final the two semi-final winners. The Grand
   Slam's last 16 is A's winner against B's, C's against D's … unless she typed its draw, then a tree.
   In round 1 of the UK Open an empty slot is a bye once the draw is done.
4. **The interface.** `roundCount`, `roundStart`, `matchesIn`, `matchCount`, `matchAt`, `roundOf`,
   `nextMatch`, `feeders` and `roundLabels` take a draw size (a tree) or a bracket, and `playersOf`
   asks `rounds.ts` for a bracket of rounds. Results, picks, path picks, days, sessions, scores, the
   stats blocks, the cleaner and the MCP server all go through these, so both kinds share them.
5. **Groups.** The real group winner is the player with two wins; the results always win. Until
   they decide it (a 1-1-1 tie, or games still to play) the winner set by her or Claude (`gw`) counts,
   never one who lost two games; before the games it is provisional and isn't scored. A person's group winner follows from their game picks, on a 1-1-1
   tie the one they chose (`gt`). A right group winner is one more right pick.
6. **Stats only from the last 32 on** (Hanna, 14 Dec 2026): for a bracket of rounds match stats,
   doubles, darts per leg, 9-darters and big fishes are only kept from the UK Open's last 32 and the
   Grand Slam's last 16 on; earlier rounds keep picks, draws and results. The worst case is then 26,390
   bytes (UK Open) and 17,374 (Grand Slam), under D-0139's 31 kB.
7. **Afterwards** a bracket of rounds keeps only its score line (no last-16 tree).
8. **Claude** (D-0137) gets two add-only tools: `set_round_draw` (UK Open: only real winners of the
   round before or players joining, into undrawn matches) and `set_group` (players into empty group
   slots, a winner only when none is known and the results don't rule it out); `set_picks` also takes Claude's group winner on its own
   1-1-1 tie. `keepsHerData` also guards her draw entries, group winners and tied-group choices.

# Rationale

The tree's functions are used everywhere (stats, MCP, the page, the cleaner). Letting them read the
shape keeps one set of rules for results, picks and scores, and a new kind costs one file of its own.
Fixed shapes per code keep the saved value small and need no size to choose.

# Consequences

- The page shows a bracket of rounds as columns side by side, each in drawn order, without lines;
  the draw of a round is typed on 🏁 Results; the Grand Slam has a groups card.
- A kept UK Open or Grand Slam bracket has only its score line.
- Reversible: dropping `rd` from new brackets makes them trees again; saved brackets of rounds would
  then need converting or dropping.

# Guidance for agents

- New per-match data for a bracket of rounds goes only in its stats rounds (`statsRound`); rerun the
  worst-case test in `src/lib/darts/rounds.test.ts` first.
- Call the shape functions with the bracket, not `b.size`, wherever a bracket of rounds can come.
- Never let Claude change a draw entry, group winner or tied-group choice she set.
