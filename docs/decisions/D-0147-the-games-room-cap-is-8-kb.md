---
id: D-0147
title: "The games room's own cap is 8 kB, for the year guesses, the sleep reads of the month, the nook and the trading cards"
description: "ROOM_BUDGET in src/lib/gamesRoom.ts goes from 6 kB to 8 kB so the new 24 Dec keys fit (guess, sm, nook, tc), each with its own small budget and a fullest-room test; the server's games field still holds 64 kB (D-0136)."
status: Accepted
date: 2026-12-24
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [games, storage]
---

# Context

D-0136 gave the games a `games` JSON field of 64 kB on the account server; the app caps its own
"room" (src/lib/gamesRoom.ts) lower so saves stay small. On 24 December 2026 four new keys were
added in one night: `guess` (T-0253), `sm` (T-0258), `nook` (T-0254) and `tc` (T-0261). With
6 kB the fullest room no longer fit.

# Decision

`ROOM_BUDGET` is 8 kB. Each new key has its own budget and trimming rule (guesses 7 years, sleep
picks 12 months with shortened ids, nook ≤ 400 bytes, cards per season), and a test checks that
the fullest possible room fits. Nothing changes on the server.

# Rationale

It is only the app's own limit, far under the field's 64 kB, and reversible in one line.

# Consequences

The next new games key must check the fullest-room test again; above 8 kB, ask first.
