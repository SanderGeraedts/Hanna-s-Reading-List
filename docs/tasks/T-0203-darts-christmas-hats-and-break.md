---
id: T-0203
title: "Put Christmas hats on the darts players and show a Christmas break sign"
description: "20–26 December: Christmas hats on the creature players and the Bookworm, and a 'Christmas break 🎄' sign in the bracket on 24–26 December."
status: Doing
size: small
depends_on: []
decisions: [D-0118]
raised_on: 2026-12-12
done_on: ""
result: []
---

# Goal

Hanna (12 December 2026):

1. **Christmas hats**: 20–26 December (every year), the creature players and the Bookworm wear a
   small drawn Christmas hat wherever they are drawn in the darts room and the bracket.
2. **Christmas break sign**: on 24–26 December a "Christmas break 🎄" sign in the bracket /
   tournament card. **Only a sign**: the games are not changed (Hanna chose this; the running
   Worlds must not shift).

A dev preview to see it on another day (e.g. `?preview=christmas-darts`).

# Done when

Tests for the date rules; seen on the dev server with the preview; full vitest + build +
`harness check` green.

# Design

A tiny red-and-white hat, pastel-friendly; the sign in the card's style.

# Test

- `pnpm exec vitest run src/lib/darts/christmasDarts.test.ts src/components/darts/christmasDarts.test.tsx src/lib/devPreview.celebrations.test.ts`:
  3 files, 11 tests passed (hats 20–26 Dec every year, the sign only 24–26 Dec, the preview, the
  card's sign and hats, and the knock-out identical on 24 December).
- Dev server (`?demo=1`, `?preview=world-cup`, then `?preview=christmas-darts`, Darts tab, phone
  size): "Christmas break 🎄" on the World Cup card, hats by the creature names on the live score
  and her path, a hat on the rival card's face and on the Bookworm's head in the scoreboard.
- Full run: `pnpm exec vitest run --exclude ".claude/**"`: 557 files passed (2 skipped), 6726
  tests passed (22 skipped); `pnpm run build` OK; `pnpm exec harness check` all ✓.

# Log

- 2026-12-12 lead: grilled with Hanna; she asked to build, push when all is finished.
- 2026-12-13 developer: built on branch `rounds-holidays-2026-12-12` (local, not pushed). New
  `src/lib/darts/christmasDarts.ts` (the dates) and `src/components/darts/ChristmasHat.tsx` (a
  tiny pink-red and cream hat): on the Bookworm (everywhere it is drawn), on the creatures' emoji
  faces (rival card, the Worlds final's walk-on) and next to creature names on the tournament card
  (live score, path, bracket, preview, recap, Premier League table). The sign sits under the
  tournament card's heading on 24–26 December; no game, day or score changes. Dev preview:
  `?preview=christmas-darts` (today, until `?preview=off`). Choice: in the bracket the players are
  names, not drawings, so the hat sits next to the name. Checks: see *Test*.
