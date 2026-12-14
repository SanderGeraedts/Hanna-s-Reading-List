---
id: T-0202
title: "Add nine flights to earn and cheerful caller lines about her books"
description: "New earnable flights (best night, tournament progress, checkout %, matches won) and TV-caller lines naming the books she reads."
status: Done
size: small
depends_on: [T-0200]
decisions: [D-0116, D-0117, D-0119]
raised_on: 2026-12-12
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (12 December 2026):

1. **Nine new flights** in `rewards.ts` (earned only, ids ≤ 12 chars `[a-z0-9-]`, D-0117), each its
   own pastel design and name, using existing patterns:
   - best darts night 200+ and 400+ (game score, T-0200);
   - reach a semi-final, reach a final, win any tournament (any of the tournaments);
   - checkout % 50% or more after at least 10 legs on a finish (T-0200);
   - win 5, 10 and 25 matches against the Bookworm.
   Extend `DartsRecord` with what they need and fill it where `dartsRecord` is built.
2. **Caller lines about her books** (`caller.ts`), cheerful TV-caller tone, a bit over the top:
   "What a throw! 40 pages of <title>!", "Three books on the go, she's throwing from everywhere!"
   About a dozen lines, picked by a day seed like the existing ones, naming the book she read most
   today / her current books.

# Done when

Tests for each new flight's rule and that the caller lines name a real book; full vitest + build
+ `harness check` green.

# Design

Flights follow the existing flight cards; nothing else visible changes.

# Test

- `src/lib/darts/rewards.test.ts` (7 tests): the nine flights exist with valid ids and their own designs, none earned on an empty record; best night 200+/400+; semi-final, final, any title; checkout 50% only after 10 legs on a finish; 5/10/25 matches; `dartsRecord` carries the checkout record; `seasonRecord` (best night on darts nights only, furthest stage, a title is 5).
- `src/lib/darts/caller.test.ts` (6 tests): about a dozen lines; every line names a real book she reads (the one she read most today, with its pages) or counts her books, never a wish or a sleep read, no placeholder left; the same all day; null when she reads nothing; today's darts news and "you require a finished book" still come first.
- `pnpm exec vitest run src/lib/darts/caller.test.ts src/lib/darts/rewards.test.ts`: Tests 13 passed (13).
- Full `pnpm exec vitest run --exclude ".claude/**"`: Test Files 554 passed | 2 skipped (556), Tests 6717 passed | 23 skipped (6740). `pnpm run build`: built.

# Log

- 2026-12-12 lead: grilled with Hanna; she asked to build, push when all is finished.
- 2026-12-12 developer: nine flights in `rewards.ts` (night-200 "Big night", night-400 "Huge night", semi-final "Semi-finalist", finalist "Finalist", title-win "Title winner", checkout-50 "Cool finisher", matches-5 "Five up", matches-10 "Ten up", matches-25 "Bookworm tamer"), each an existing pattern in its own pastel colours; `DartsRecord` gets bestNight, bestStage and checkout, filled by `dartsRecord` (checkout) and the new `seasonRecord` (both places the record is built). Caller: `bookCallerLine` (12 lines) and `callerOfTheDay` on the scoreboard: today's darts news first, else a line about her books, else the older news. Choices: "any tournament" counts every tournament (Premier League final night too); the book lines name the book she read most today (5+ pages) or one of the books she is reading, sleep reads left out. Check: Tests 13 passed (13); full suite, build green. Remaining: Hanna looks at the new flights and caller lines in the local app.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
