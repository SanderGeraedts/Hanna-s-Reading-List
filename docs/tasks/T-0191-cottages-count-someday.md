---
id: T-0191
title: "Let finished Someday books build cottage pieces too, now the pile is capped at 15"
description: "Cottages keep 20 pieces, but a finished Someday book now adds a piece like a pile book does (from 10 December 2026, so built cottages and their residents don't shift); sleep reads still don't count. Also: the dashboard pile block trimmed to the count, the meter and the height/pace lines."
status: Done
size: small
depends_on: [T-0186, T-0187]
decisions: [D-0138]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

- **Cottages**: with the pile capped at 15 (D-0138), more books wait on Someday. A finished
  **Someday** book now builds a cottage piece too, just like a pile book (src/lib/cottage.ts uses
  `pileFinishDays`). Still **20 pieces** a cottage. Sleep reads still don't count.
- Default (lead): Someday finishes count from **2026-12-10** on, so cottages already built, their
  order and who moved in don't change.
- The material stack next to the plot stays one per pile book (so at most 15).
- **Pile block on the dashboard** (Hanna, same evening, from a screenshot): keep only the
  "N books waiting" number, the "Pile N / 15" meter, the stack-height line and the pace line; the
  Someday line, pages/listening line, the balance scale, the month numbers, the 6-month line and the
  token lines go. Done in 7c3618b.

# Done when

Cottage tests: a Someday finish from 10 Dec builds a piece, one before doesn't, sleep reads don't;
the pile block tests pass; full vitest, build and `harness check` pass.

# Log

- 2026-12-10 lead: grilled with Hanna; pile block trimmed (7c3618b, PileCard tests 28 passed).
- 2026-12-10 lead: cottages: `somedayFinishDays` + `COTTAGE_SOMEDAY_FROM = '2026-12-10'` in
  `src/lib/cottage.ts`, `buildSteps` takes pile and Someday finishes. New test in
  `src/lib/cottage.test.ts` (a Someday finish from 10 Dec builds, one before or in the future doesn't,
  a sleep read never). `pnpm exec vitest run --exclude ".claude/**" src/lib/cottage src/lib/village
  src/components/Village` → `Test Files  5 passed (5)`, `Tests  75 passed (75)`. Full run at the
  combined check before the push.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
