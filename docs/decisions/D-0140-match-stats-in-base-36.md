---
id: D-0140
title: "A bracket's match stats are saved as base-36 values of fixed width, without commas"
description: "Bracket.stats keeps per match one text of base-36 values, a fixed width per kind (the most it can be in base 36), '_' for an empty place and trailing empty places left off, so T-0216's six new kinds fit the 31 kB budget (D-0139); the comma-separated decimal text of T-0209 was never released."
status: Accepted
date: 2026-12-13
decided_by: developer
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [games, darts, storage, budget]
---

# Context

T-0209 saved a match's stats as decimal numbers joined by commas ("1042,987,3,1,0,1"). T-0212
brought that to 20 values a match and the worst case of a full 128-player bracket to 30,213 bytes of
the 31,744-byte budget (D-0139). T-0216 adds 12 more values a match (highest checkout, first-9
points and darts, sets, and the comeback's sets and legs), about 4 kB more: over the budget and over
the account server's own 32 kB cap. Hanna asked for no server change. The stats format had not been
released yet (T-0209 to T-0216 go out in one push), so no saved data uses it.

# Decision

Per match one text: for each kind of `STAT_KINDS` in order, both players' value (the match's first
player first) in base 36, left-padded with `0` to a fixed width per kind (the length of its maximum
in base 36: an average up to 1800 takes 3 places, a count up to 99 takes 2, sets up to 35 one), and
`_` repeated for an empty place. Empty places at the end are left off. `POINTS_MAX` is 46,655 (three
places; a 13-set final is at most 65 legs × 501 points).

# Rationale

No commas and fewer digits: the worst case with every T-0216 value and the big-fishes list is
28,931 bytes, under the budget without raising it. The format is still plain text in the JSON,
checked and cleaned like before, and only `parseStats`/`encodeStats` in `predict.ts` know it.

# Consequences

- A new kind goes at the end of `STAT_KINDS`, so older texts still read (their missing places are empty).
- Raising a kind's maximum past its width changes the layout: don't; add a kind instead.
- The worst-case test in `predictStats.test.ts` checks the full text of a match with every value at its most.

# Guidance for agents

- Never change the order or width of an existing kind; append new kinds.
- Re-run the worst-case size test after adding a kind.
