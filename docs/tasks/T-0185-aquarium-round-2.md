---
id: T-0185
title: "Make the aquarium's fish felt toys that swim, can be fed and open their book, with four new finds per tank"
description: "Aquarium round 2: felt fish, calm swimming across the tank, food flakes on a water tap, second tap opens the book, golden 5-star fish, shells, diver and starfish."
status: Done
size: full
depends_on: [T-0177]
decisions: [D-0002]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

Builds on T-0177 (`src/lib/aquarium.ts`, `src/components/AquariumPage.tsx`). Nothing new is
saved; everything is worked out from her books. No server, no new package.

- **Felt fish**: every kind (seahorse, angelfish, pufferfish, clownfish, goldfish, jellyfish,
  turtle, minnow) redrawn as a felt toy, like Luna and the felt creatures: stitched (dashed)
  edges, soft felt texture, cute eyes. Colours still from the cover (pastel); the kinds stay
  clearly distinct.
- **Calm swimming**: fish swim slowly back and forth across the whole tank and turn around at
  the glass (flip to face the way they swim); same-kind fish now and then swim together; soft
  light rays and more bubbles. Only tanks on screen animate (IntersectionObserver or the like),
  so the phone stays quick. Sleepy fish stay near the sand, slower.
- **Feed**: a tap on empty water sprinkles food flakes there; nearby fish swim to them and the
  flakes disappear as they're eaten.
- **Tap a fish**: first tap wiggles + bubbles + title label (as now); a second tap on the same fish
  opens that book's card (the same book panel the shelf opens).
- **Golden fish**: a book rated 5 stars gets a shimmering golden version of its fish.
- **Shells**: one seashell on the sand per author with 3+ books finished in that tank's year.
- **Diver**: a little diver when she read 14+ days in a row within that year (reading days as the
  streak / personal records count them).
- **Starfish**: one starfish on the glass per series completed that year (its last missing book
  finished that year; series as the Series page counts them).
- The tank's line lists the new finds ("2 shells · 1 starfish · diver").
- Reduced motion: still tank, taps still work (food appears, no swimming to it).

Not doing: darting/chasing, big schools, anything saved.

# Done when

Tests for golden / shells / diver / starfish and the tank line in `src/lib/aquarium.test.ts`, and for
feeding and the second-tap-opens-book in `AquariumPage.test.tsx`, pass; full vitest, build and
`harness check` pass; Hanna tries it on demo data at phone and computer width and says it's right.

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat), she approved the plan.
- 2026-12-10 developer: built in four commits (c6f3450 finds: golden fish, shells, diver, starfish,
  tank line; 0f405f9 + c435930 swimming and feeding as a tested simulation in
  `src/lib/aquariumSwim.ts`; 08b90cd felt fish, food on a water tap, second tap opens the book).
  The session was interrupted before the log; the lead ran the checks below.
- Remaining: Hanna's check in the local app (`?demo=1&view=aquarium`, computer and phone width).

# Test

- `pnpm exec vitest run --exclude ".claude/**"`: `Test Files  534 passed | 2 skipped (536)`,
  `Tests  6486 passed | 22 skipped (6508)`.
- `pnpm exec tsc --noEmit -p .`: clean.
- `pnpm run build`: `✓ built in 1.71s`.
- `pnpm exec harness check`: decisions, engineers, generated files all ✓.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
