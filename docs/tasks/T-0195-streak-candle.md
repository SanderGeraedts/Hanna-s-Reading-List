---
id: T-0195
title: "Put a streak candle on the weather window's sill: lit while her reading streak runs, a tap says the number"
description: "A small candle on the window sill burns while her reading streak runs and is out after a missed day; a tap shows '12 days in a row'."
status: Done
size: small
depends_on: []
decisions: [D-0111]
raised_on: 2026-12-11
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/357"]
---

# Goal

Hanna (11 Dec 2026, grilled): a calm streak candle. One candle on the weather window's sill in the
book room, lit while her reading streak runs (the streak the app already counts: kept days,
repaired skip days, holiday sleep reads), out after a missed day, never scolding. A tap (or the
keyboard's hidden "Streak candle" button) shows a note with the number: "🕯️ 12 days in a row",
"· your best ever!" when it is, "Still burning: a page today keeps it lit." before today's
reading, and "Your candle is waiting. A page today lights it again. (Your best: N days)" when out.

# Done when

`src/lib/streakCandle.test.ts` passes, and Hanna sees the candle on the sill in the local app and
its note on a tap.

# Notes

- `src/lib/streakCandle.ts` (label), `StreakCandle` in `src/components/CosyExtras.tsx` (one merged
  geometry + flame + glow; flicker only when not still), wired through `BookshelfScene.tsx` and
  `src/routes/index.tsx` (the lemon tree's notice pattern).
- Only with the weather window on. Nothing saved, nothing for Sander.

# Design

The candle stands at the sill's right end: brass dish, cream candle, a warm flame and a soft glow.

# Test

# Log

- 2026-12-11 lead: grilled with Hanna (candle + number on tap); built directly, 5 tests pass, tsc clean.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
