---
id: T-0204
title: "Count down to the New Year and set off fireworks over the shelf"
description: "On 31 December a countdown card on the dashboard; at midnight (or the first visit on 1 January) pastel fireworks over the 3D shelf and a card with the year's pages and books."
status: Doing
size: full
depends_on: []
decisions: []
raised_on: 2026-12-12
done_on: ""
result: []
---

# Goal

Hanna (12 December 2026):

1. **31 December**: a countdown card on the dashboard all day ("4 h 12 min to 2027"), cosy.
2. **At midnight** (or, if she isn't there, the first time she opens the site on 1 January, once
   per device, `localStorage`): pastel fireworks over the 3D bookshelf and a "2027!" card with
   her year's total pages and books finished (the year that just ended).
3. Fireworks must be light on a phone (a 2D canvas/CSS overlay over the shelf is fine, no heavy 3D),
   respect reduced motion (then just the card), and never block the shelf: tap to close.

Dev preview: `?preview=nye` (countdown) and `?preview=new-year` (fireworks + card).

# Done when

Tests for the date logic (countdown, once-per-device, the year's totals); seen on the dev server
with both previews; full vitest + build + `harness check` green.

# Notes

There is already a New Year goal card (T-0174) and a year story: link the "2027!" card to the
year story if that is easy, don't duplicate it.

# Design

Pastel fireworks in the app's palette, short (a few seconds).

# Test

- `pnpm exec vitest run src/lib/newYear.test.ts src/components/NewYearFireworks.test.tsx src/lib/celebrationExtras.test.ts src/components/CelebrationCard*`:
  4 files, 40 tests passed (the countdown text, once per device, blocked storage, the year's
  totals, fireworks then the card, tap to end, reduced motion only the card, waiting for the
  shelf, and going off at midnight while she is on the site).
- Dev server: `?preview=nye` shows "🕛 2 h 12 min to 2028" in the New Year's Eve card;
  `?preview=new-year` sets off the fireworks over the shelf (a gentle dusk and pastel bursts,
  gone after about 5 s) and the "2028!" card with "Your 2027: … books finished and … pages" and
  "Play your 2027 story".
- Full run: `pnpm exec vitest run --exclude ".claude/**"`: 557 files passed (2 skipped), 6726
  tests passed (22 skipped); `pnpm run build` OK; `pnpm exec harness check` all ✓.

# Log

- 2026-12-12 lead: grilled with Hanna; she asked to build, push when all is finished.
- 2026-12-13 developer: built on branch `rounds-holidays-2026-12-12` (local, not pushed). New
  `src/lib/newYear.ts` (countdown, once-per-device note `hannas-reading-list:new-year-fireworks`
  in `localStorage`, the year's totals, shared with the New Year's Eve card's one line) and
  `src/components/NewYearFireworks.tsx` (a 2D canvas, about 4.5 s, by the clock so a slow phone
  shows the same; a tap ends it; reduced motion shows only the card; the card closes with ✕ and
  opens the year story). Mounted over the shelf in `src/routes/index.tsx`; it waits until the
  shelf is on screen, and on 31 December it checks again at midnight. Choice: the countdown sits
  in the existing New Year's Eve celebration card (a box of its own), not a new dashboard block,
  so her saved block order doesn't change; if she turned New Year's Eve off in the celebration
  settings, the countdown is off too. Dev previews: `?preview=nye` (new) and `?preview=new-year`
  (existing, now with the fireworks every visit). Checks: see *Test*.
