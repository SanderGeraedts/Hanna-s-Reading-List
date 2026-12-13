---
id: T-0218
title: "Add European Tour picks and stats, Players Championship stats, and a year view per series"
description: "Per European Tour event a picks bracket with the Worlds' stat blocks, per Players Championship the stats only, a year view per series with totals and a prize-money race with its qualifying line; full stats only around an event, then a short line per event; filled by Claude through the MCP."
status: Open
size: full
depends_on: [T-0209, T-0210, T-0211, T-0212, T-0214, T-0216]
decisions: [D-0136, D-0137, D-0139, D-0140]
raised_on: 2026-12-13
done_on: ""
result: []
---

# Goal

Hanna (13 December 2026), approved via feature-chat, to build as its own update after the current push (recorded only; not started):

1. **European Tour** (13 events a year, 48-player draws, the top 16 seeds enter in round 2): a picks bracket and stats. **Players Championships** (about 30 a year, 128 players): stats only, no picks.
2. Per event the same stat blocks as the Worlds: averages, checkout %, highest checkouts, 180s/big fishes/9-darters (with who, no record bars), the doubles board, legs, leaderboards with first 9, comebacks counted in legs (no sets).
3. **A year view per series**: totals over all events, and a race table by prize money with a line at the qualifying place (top 32 → European Championship, top 64 → Players Championship Finals).
4. **When**: a tab appears a few days before an event and stays a few days after. Between events a small "European Tour 2026" / "Players Championships 2026" link on the darts page opens the year view.
5. **Storage**: full stats only while the event is on and shortly after; then a short line per event (winner, final score, top numbers) plus the year totals and the race. It must fit the `games` field; no change for Sander or the NAS (Hanna chose this over extra storage).
6. **Data**: Claude fills it through the MCP. European Tour from the Sport1 GraphQL ticker (sportRadar IDs in the PDC fixtures); Players Championships from the PDC fixtures/timeline API (legs format; Sport1 has no data there); the PDC tournament list from the PDC tournaments API filtered on the 2026 season.

# Done when

A demo with a running European Tour event (picks and stats), a Players Championship event (stats only), and both year views with the race and its qualifying line; the size budget test covering a full year of short lines plus one full event; full vitest + build + `harness check` green.

# Notes

- Status Open: the coordinator asked for "Todo"; the harness knows Open, Doing, Done and Dropped, and Open means not started.
- Bracket shapes: the European Tour draw has byes for the 16 seeds in round 1 (T-0217's round-by-round draw may help).
- Recheck D-0139's 31 kB budget: a year of short lines for two series comes on top of the open brackets.

# Log

- 2026-12-13 Hanna: European Tour and Players Championship stats, a year view per series, approved via feature-chat (to build after the current push)
