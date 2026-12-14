---
id: T-0206
title: "Make tournament opponents a rising challenge, from the next tournament"
description: "Opponents' targets compare like for like with her darts score and climb from about 85% in round 1 to about 115% in the final; tournaments that started before 13 December 2026 stay as they are."
status: Done
size: small
depends_on: [T-0201, T-0205]
decisions: [D-0118]
raised_on: 2026-12-12
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (12 December 2026): the first games of a tournament feel too easy. Cause: her round score
is her darts pages (doubled, every tournament day is a darts day; genre boost; since T-0199 sleep
reads and podcasts), but the opponent's comes from her usual *normal* calendar day, not doubled
(`usualCalendarDay(paceByDay)`), × 1.05 per round. So round 1 targets about half her usual darts
score.

Her choices:
- **Rising challenge**: the opponent's target is based on her **usual darts score**, i.e. the same
  pages as hers: 2 × her usual calendar day of normal pages plus sleep reads and podcasts as they
  are (genre boost left out). Per round the factor climbs linearly from **0.85** (first round) to
  **1.15** (final): `0.85 + 0.30 × r / (R − 1)`. Keep the small random spread (0.9–1.1) and the
  seeded toughness. Premier League: league nights about 1.0 (the existing 0.85–1.15 spread),
  play-off/final 1.15. World Cup: the same targets against the team score.
- **From the next tournament**: only windows that **start on or after 2026-12-13** use the new
  strength (a `HARDER_FROM` date like the other `*_FROM` rules). The running Worlds and everything
  before keep exactly their current games.

The round preview / pages to win of T-0201 must show the new targets for new tournaments.

# Done when

Tests: a window starting before HARDER_FROM gives exactly the same games as before; one starting on
or after it uses the new targets (round 1 ≈ 0.85 × usual darts score × days, final ≈ 1.15 ×).
Full vitest + build + `harness check` green.

# Notes

`src/lib/darts/tournaments.ts` (knockout, premierLeague), `season.ts` (paceByDay: give the new
rule a pace that includes sleep reads and podcasts), `pages.ts` (`usualCalendarDay`).

# Design

Nothing new to see.

# Test

New tests in tournaments.test.ts: a window starting 2026-12-01 gives identical results with or without the harder pace; one starting 2026-12-20 has every target within the spread of 2 × usual × hardFactor(r, R) (0.85 → 1.15) and round 1 well above the old rule. tsc clean; src/lib/darts + src/components/darts: 53 files, 431 tests passed.

# Log

- 2026-12-12 lead: asked by Hanna; she chose rising challenge, from the next tournament.
- 2026-12-13 lead: built: HARDER_FROM 2026-12-13, hardFactor, hardPace (normal + sleep + podcast) from season(); knock-out and Premier League (8 usual days a week, ×1.15 on the final night). The round targets (T-0201) follow by themselves.
- Remaining: Hanna feels the difference in her next tournament.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
