---
id: D-0136
title: "Prediction brackets live in a new `games` field on the server, and on the device until that field exists"
description: "The extras entry is full (Q-004), so the darts prediction brackets (T-0170) are saved on the device always and in a new `games` JSON field (64 kB) under `predict` once Sander's migration is live; the newer copy (by `at`) wins. Resolves Q-004 with option 1, which Sander agreed to on issue #335."
status: Accepted
date: 2026-12-06
decided_by: engineer
overrules: []
replaces: []
replaced_by: []
resolves: [Q-004]
tags: [games, storage, darts, needs-sander]
---

# Context

Q-004 asked whether the games may get their own saved field on the server, because the extras
entry (D-0107: 5 kB inside the 20 kB `challenges` field) is full. Sander answered on issue #335
(5 Dec 2026): "Yeah, sure.", read as the recommended option 1 (a `games` JSON field). Hanna said
to build it later; on 6 Dec 2026 her darts prediction brackets (T-0170) need room (a 128-player
draw alone is about 2 kB), so the field is built now, with the brackets as its first key.

# Decision

1. A migration adds a `games` JSONField to `libraries` (maxSize 64 kB), add-only and
   idempotent, like the favourites field. It is a change to the live database: a separate
   draft PR labelled `needs-sander` + `waits-for-engineer`, merged by Sander (D-0005, D-0077).
2. The app reads it with `fields=id,games`; a server without the field leaves it out of the
   answer and the app keeps the brackets on the device only (the favourites pattern). A save
   PATCHes only `games`, keeping the keys it doesn't know.
3. The brackets are always also kept on the device, so they work before the field is live.
   Each value carries `at` (ms); the newer of device and server wins, and a newer device copy
   is sent up.
4. The other game keys (`garden`, `pack`, `attic`, `bind`, `post`) move to `games` in a later
   task; until then they stay in the extras entry.

# Guidance for agents

- New game data that doesn't fit the extras entry goes under its own key in `games`, with a
  cleaner, a cap and a worst-case size test; never in the extras entry.
- Never write to `games` when the read said `kept: false`.
