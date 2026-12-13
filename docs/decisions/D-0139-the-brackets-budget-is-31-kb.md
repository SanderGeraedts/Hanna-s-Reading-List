---
id: D-0139
title: "The saved brackets may take up to 31 kB, under the account server's own 32 kB cap"
description: "Replaces the 24 kB budget in D-0137: PREDICT_BUDGET is 31 kB, so a full 128-player draw with every match stat (the leaderboards' points, darts, tries and quickest legs too), doubles and legs per round, 9-darters and records fits without anything trimmed; the account server's hook (32 kB) and the games field (64 kB) stay as they are."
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

D-0137 keeps the brackets (`games.predict`) under a 24 kB budget in the app (`PREDICT_BUDGET`,
`cleanPredict`), while the account server's bracket hook refuses anything over 32 kB and the
`games` field holds 64 kB. T-0209 to T-0211 (match stats, records, doubles, darts per leg,
9-darters) brought the worst case of one full 128-player Worlds bracket, with every value at its
most, to 24,222 bytes. T-0212's leaderboards need five more values per player per match (points,
darts thrown, checkout tries, quickest leg, legs in 12 darts or fewer), about 5 kB more in the worst
case. Hanna asked that nothing be trimmed and that no server or NAS change be made.

Considered: a tighter encoding (base 36, dropping trailing values) saves well under the 5 kB needed;
storing fewer values (the average instead of points) makes the tournament average inexact, which
she asked for; raising the budget within the server's own limits.

# Decision

`PREDICT_BUDGET` is **31 kB** (31 × 1024 bytes). Everything else in D-0137 stays: the app cleans and
checks every value, the server's hook keeps its 32 kB cap and the field its 64 kB.

# Rationale

31 kB of bytes is never more than the hook's 32 × 1024 characters (a character is at least one
byte), so a value the app accepts is always accepted by the server. With the rest of `games` (the
room, at most 4 kB) the field stays well under 64 kB. It is reversible: lowering the budget again
only makes `cleanPredict` trim the oldest kept brackets first, as it always has.

# Consequences

- The worst-case test (`src/lib/darts/predictStats.test.ts`) checks the full draw with every value at
  its most against 31 kB and the hook's 32 kB: 30,213 bytes after T-0212.
- `src/lib/gamesRoom.test.ts` checks the whole `games` field (brackets at 31 kB plus the room at its
  most) under 40 kB instead of 32 kB: still far under the field's 64 kB.
- Older brackets and kept brackets are unaffected; `cleanPredict` trims only above the new budget.
- About 1.5 kB is left in the worst case. A new per-match value needs that test rerun first.

# Guidance for agents

- Keep `PREDICT_BUDGET` under the hook's 32 kB (`deploy/nas/pb_hooks/bracket_mcp.pb.js`); raising it
  past that needs Sander (a server change).
- Before adding data to the brackets, extend the worst-case test and keep it under the budget.
- Never trim Hanna's open brackets to make room for stats.
