---
id: T-0199
title: "Count sleep reads and podcasts in tournament games"
description: "Sleep reads and podcast listening add to her score in every darts tournament game, as they are (never doubled), for the whole season."
status: Done
size: small
depends_on: []
decisions: [D-0116, D-0118]
raised_on: 2026-12-12
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/359", "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (12 December 2026): sleep reads and podcasts already count in the 501, but tournament
games (knock-outs, Premier League, Players Championship, World Cup) counted only her normal
reading. Make them count there too.

Her choices: they count **as they are**: never doubled on a darts night, never boosted by the
genre of the night (she first chose doubled, then changed it to "do not make them count
double"). **For the whole season**: every tournament game is worked out again, so past results,
trophies, winner flights and Order of Merit points may change. Opponents stay as they are (their
score still comes from her usual normal reading).

# Done when

`pnpm exec vitest run src/lib/darts/pages.test.ts` passes the new "tournament pages" tests, and
Hanna sees her sleep reads and podcasts in her tournament round scores on the live site.

# Notes

- `withSleepAndPodcast` in `src/lib/darts/pages.ts` adds the sleep and podcast pages (undoubled)
  to the tournament day totals; `season()` uses it and takes her podcast pages as a new last
  argument, threaded from `useDarts` (`state.podcast`), the badges options, the year and season
  stories.
- Podcast pages: 5 per 15 minutes (`podcastPagesByDay`), as in the 501.

# Design

Nothing new to see: the same scores, now larger on days with sleep reads or podcasts.

# Test

# Log

- 2026-12-12 lead: talked through with Hanna (feature-chat), built and tested locally; Hanna said to push once finished.
- 2026-12-12 lead: merged as #359 (CI green; full vitest 6694 passed, build + harness check green). Its squash kept the skip tag, so this deploy PR carries a comment-only src change.
- 2026-12-12 lead: Hanna found her 3-dart average (75) too low; the 3-dart and year averages now count sleep reads and podcasts too, as they are (her choice).
- Remaining: Hanna checks her tournament scores and averages on the live site.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
