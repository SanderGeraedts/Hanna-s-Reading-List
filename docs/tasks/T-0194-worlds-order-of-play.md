---
id: T-0194
title: "Show the official order of play on each World Championship match in the bracket"
description: "Each Worlds match in the prediction bracket shows its session, its place in it and the session's start time, from the official order of play."
status: Done
size: small
depends_on: [T-0170]
decisions: [D-0136]
raised_on: 2026-12-11
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/355", "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/356"]
---

# Goal

Hanna (feature-chat, 11 December 2026) wants to see when each World Championship match is played,
not just the day: "Evening · match 3 of 4 · from 20:00", under the match's day, on every match of
the official 2026/27 Worlds bracket.

- Session + place + session start, on the device's clock (the PDC gives UK times).
- On each match only; no Tonight list, no dashboard line.
- Built into the app like the official draw (`worldsDraw.ts`); nothing saved, no outside service.
- Later rounds: their sessions are listed without matches. When the PDC publishes them, Hanna asks
  Claude to "update the order of play" and the matches are added to `ORDER_OF_PLAY_2027`.
- A match without a published order of play, or whose players aren't known yet, shows only its day.
  A played match shows no time.

# Done when

`src/lib/darts/orderOfPlay.test.ts` passes (every first-round match once, on the draw's day; Littler v
Kist "Evening · match 3 of 4 · from 20:00" in Amsterdam) and Hanna sees the lines on her bracket in
the local app.

# Notes

`src/lib/darts/orderOfPlay.ts` (data + `matchTime`), the line in `BracketPage.tsx`, `.bracket-match-time`
in styles.css. Round 1 source: dartrankings.co.uk (same as Wikipedia and the PDC's order of play).

# Design

A small cream line under "Match N · day", on phone and computer alike.

# Test

`vitest run src/lib/darts/orderOfPlay.test.ts src/components/darts`: 8 files, 56 tests passed (lead).

# Log

- 2026-12-11 lead: grilled with Hanna (session + order, on each match, she asks for updates); built.
- 2026-12-11 lead: live as #355 (Hanna chose to check it live).
- 2026-12-11 lead: Hanna asked for today's games in playing order: the list sorts by the order of play and shows "Evening · 20:00" by the round; tests 58 passed, tsc clean.
- 2026-12-11 lead: Remaining: Hanna checks the bracket lines and today's games on the site; later rounds added on her ask.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
