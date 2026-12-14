---
id: T-0221
title: "Count the last two years in the Order of Merit, with a made-up head start for the creatures"
description: "From 14 December 2026 the darts Order of Merit counts every tournament of the last two years (no reset on 1 January), and the creatures carry a made-up two-year history by strength, so Hanna starts near the bottom and has to climb to get seeded."
status: Done
size: small
depends_on: [T-0205]
decisions: [D-0118]
raised_on: 2026-12-14
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/365"]
---

# Goal

Hanna (14 December 2026): give the creatures points from the last two years, so she has to win
a few tournaments to get seeded and climb. Her choices:

- **Made-up history:** each creature starts with a pretend two-year total by its season strength
  (`strengthOf`), the strongest highest. It shrinks evenly to 0 over the two years after the start,
  as real results take its place.
- **Right away:** the table changes today; the next tournament that hasn't started is seeded by it.
  Brackets already drawn (the Worlds included), and every table before today, stay exactly as they
  were.
- **Very tough:** she starts around place 55–64; being seeded takes months, the top 10 is a
  two-year goal. Head start 2000 for the strongest down to 250 for the weakest (quadratic by rank).
- Her own real tournaments of the last two years count; nothing resets on 1 January; points older
  than two years (730 days) drop off. Her saved best-ever place stays.

# Done when

Tests: before 14 December nothing changes; from then the last two years count and older ones drop
off; head start by strength, 2000 to 250, halved after a year and gone after two; four tournament
wins still leave her 64th; ~20 wins in a year put her in the top 16. Darts tests + tsc + build +
`harness check` green, and Hanna checks the table in the local app.

# Notes

`src/lib/darts/orderOfMerit.ts` (`TWO_YEARS_FROM`, `headStart`, `meritPoints`), `season.ts`
(`meritOf`), `components/darts/OrderOfMerit.tsx` (text: "Points from the last two years of
tournaments", How points work without the old 501 leg/match points).

# Design

No new layout: one line of text on the Order of Merit card and an updated "How points work".

# Test

Full vitest: 574 files passed, 2 skipped; 6872 tests passed, 22 skipped. pnpm run build: exit 0. tsc clean. harness check: decisions, engineers, generated files all green. Hanna tried the Order of Merit card in the local app (?demo=1) and said push.

# Log

- 2026-12-14 lead: asked by Hanna; feature-chat: made-up history, right away, very tough.
- 2026-12-14 lead: built; src/lib/darts + src/components/darts + museum: 68 files, 561 tests passed.
- 2026-12-14 lead: Hanna tried it locally and said push; full vitest + build + harness check green.
- Remaining: Hanna checks the Order of Merit on the live site.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
