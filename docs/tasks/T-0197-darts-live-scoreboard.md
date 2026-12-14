---
id: T-0197
title: "Show her running tournament match as a big live scoreboard on the Darts tab"
description: "During a darts tournament her match of the day shows as a TV-style scoreboard: both scores big, the round's day and how far she leads or trails."
status: Done
size: small
depends_on: []
decisions: [D-0118]
raised_on: 2026-12-11
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/357"]
---

# Goal

Hanna (11 Dec 2026): "show the score of a game during a tournament better" (her own reading
tournaments, not the real Worlds). Her match today used to be one small line. Now a plum TV score
bug at the top of the tournament card: LIVE · round · day 2 of 3 · ends Sat, her score and her
opponent's big (the leader's in mint), and a line under it: "You lead by 30 pages", "Level! A tie
goes your way" or "35 pages behind: read 35 pages to draw level". Premier League nights get it too
("League night · tonight", pages of the last 7 days).

# Done when

`src/lib/darts/scoreboard.test.ts` passes, the darts tests pass, and Hanna sees the scoreboard in
the local app with `?demo=1&preview=world-cup`.

# Notes

- `src/lib/darts/scoreboard.ts`, `LiveScore` in `src/components/darts/TournamentCard.tsx`,
  `.darts-live*` in `src/styles.css`. Nothing saved, nothing for Sander.

# Design

See Goal. The pink LIVE dot blinks slowly only without reduced motion.

# Test

# Log

- 2026-12-11 lead: grilled with Hanna (big live scoreboard); built directly; darts tests 54 passed, tsc clean.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
