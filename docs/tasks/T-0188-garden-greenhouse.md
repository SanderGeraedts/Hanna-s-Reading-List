---
id: T-0188
title: "Add a greenhouse to the garden where pile books are seedlings that are planted out when finished"
description: "A small glass greenhouse in the garden corner (flat overlay on the 3D garden): pile books as seedling pots, the current read the biggest growing with progress, Someday books as seed packets; tap twice opens the book, a daily watering can, and a planting-out moment after a finish."
status: Done
size: full
depends_on: [T-0186]
decisions: [D-0002]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

Worked out from her books; nothing new saved on Book (device-only marks for "watered today" and
"planting-out seen" are fine, like the garden's existing seen marks in `src/lib/garden/seen.ts`).

- **Seedlings**: a pot per pile book (`pileBooks()` in src/lib/someday.ts — max 15 after T-0186);
  the book(s) she's reading now are the biggest seedling, growing with `progress`. Someday books are
  **seed packets** on a shelf.
- **Seedling kind** = a young version of the plant the book will become (src/lib/garden/plants.ts,
  genre + length), so planting out is continuous.
- **Where**: a small glass greenhouse in a corner of the garden, on the phone (flat garden) and on
  the computer — the 3D garden is at its triangle cap, so there it is a **flat overlay**, not 3D
  geometry. Tap it → an inside view with pots on shelves.
- **Inside**: tap a pot/packet → title label; second tap → opens the book card (same panel the
  shelf opens). A watering can, once a day per device: seedlings perk up (fun only, nothing counts).
- **Planting out**: after a finish, on the next garden visit a short moment: the pot is carried
  out and becomes the book's plant, with "Planted out: <title>". Reduced motion: a small note
  instead.
- Empty pile: empty pots and "Your pile is empty".

# Done when

Tests for which books are pots/packets, seedling kind = plant kind, growth by progress, watering
once a day and the planting-out queue pass; full vitest, build and `harness check` pass; it shows
on the phone and computer garden on demo data.

# Test

- `pnpm exec vitest run src/lib/garden/greenhouse.test.ts`: 21 passed (pots/packets, Up next
  first, empty pots up to PILE_CAP, seedling kind = `kindOf`, growth by progress, watering once a
  day, planting-out queue and line).
- `pnpm exec vitest run src/components/garden/Greenhouse.test.tsx`: 7 passed (door and inside on
  the garden, first tap names / second opens the book, empty pile, watering, × and Escape,
  "Planted out: Dune" on the next visit, nothing on a first visit).
- Full `pnpm exec vitest run --exclude ".claude/**"`: Test Files 537 passed | 2 skipped (539),
  Tests 6522 passed | 22 skipped (6544).
- `pnpm exec tsc --noEmit -p .`: no errors. `pnpm run build`: ✓ built.
- `pnpm exec harness check`: passes after `harness tasks-index` (below).

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat), she approved the plan and said to push it
  together with T-0185..T-0187 once everything is finished.
- 2026-12-10 developer: built the greenhouse. `src/lib/garden/greenhouse.ts` works it out from her
  books (reading books = big seedlings growing with progress, a pot per pile book with Up next
  first, empty pots up to the pile cap of 15, Someday = seed packets, watering once a day,
  planting-out queue). `useGreenhouse.ts` keeps the two device-only marks in localStorage
  (`greenhouse-pots`, `greenhouse-watered`); nothing new on Book. `Greenhouse.tsx`: a small glass
  house drawn flat (SVG button) in the top-left corner of the garden stage on both the phone and
  the 3D garden (no 3D geometry; the 3D garden pauses while it is open); the inside covers the
  garden stage (glass panes, shelves, pots drawn with the garden's own `PlantShape`, always in
  summer inside); tap names, second tap opens the book card via `onShowBook`; × and Escape close
  it. Planting out: on the next visit a pot flies from the greenhouse to the book's plant with a
  bubble "Planted out: <title>", one after another, plus a line under the garden; with reduced
  motion only the line. Choices beyond the spec: empty pots fill up to the pile cap (so the pile's
  room shows); when a year has no plants drawn the greenhouse is a card of its own. For the
  designer: the greenhouse sits over the hedge in the top-left and can cover the first path stone
  there. Checks: see *Test*.
- Remaining: Hanna's check in the local app
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
