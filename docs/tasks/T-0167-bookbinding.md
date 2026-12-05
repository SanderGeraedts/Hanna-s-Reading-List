---
id: T-0167
title: "Add Bookbinding: rebind finished books as special editions"
description: "A Bookbinding card on 🎲 Games: a random finished book, cloth + finishing, a special shelf of the newest 12, unlocks every second book, colour onto her real shelf and back."
status: Done
size: full
depends_on: [T-0166]
decisions: [D-0002, D-0107]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna grilled this on 5 December 2026 (feature-chat, ~40 click questions). "Making something
pretty" is what she wants most from a game. Bookbinding is a game on the 🎲 Games page (id
`bind`, card after Packing), played **any time** with her **finished books** (`status: 'read'`
or any finish day; not wishes).

## The bindery
- A **cosy bindery**, flat pastel SVG in the style of Packing / the walled garden: a wooden
  workbench, rolls of cloth on the wall, a lamp; the book big in the middle so every choice
  shows. No animal binder.
- **Phone: one step per screen**, big buttons, *Next*. Computer: scene and choices side by side.
- The binder **suggests a totally random finished book** (any finished book, rebound or not).
  *Another one* shows a different random one. No list, no search.

## Two steps
1. **The cloth**: a colour from a **bookbinder palette of 16** (forest green, plum, navy, rose,
   mustard, …) plus **the book's own colour** (always), in a cloth look: **linen, velvet,
   leather, floral print**.
2. **Finishing**: the title in **foil** (gold, silver, copper, rose gold), a **ribbon bookmark
   colour** (always all free), **corners** (plain or metal in the foil colour), and a **small
   emblem** on the front (star, moon, heart, flower, crown, key).
- Rebinding a book again replaces its old special edition.

## Unlocks (some things unlock over time)
- Start: **8 of the 16 colours, linen, gold foil, plain corners, 2 emblems (star, heart)**.
- **Every second book she rebinds**, she **picks 1 of 3** little parcels (e.g. velvet, copper
  foil, a moon emblem); the other two come back later. 19 things in all (8 colours, 3 cloths,
  3 foils, metal corners, 4 emblems) → about 38 rebinds for everything. Count rebinds with a
  counter of their own (the shelf only keeps 12).
- **Collections** that can be complete: cloth colours, cloth looks, foils, corners, emblems.
  When one completes, **only the dashboard** shows a line, e.g. "🎉 Every foil in Bookbinding
  unlocked, time to ask for a new batch", until she taps **Got it** (saved). No pop-up in the
  game. (She wants to know so she can ask for a new batch.)

## The special shelf
- Her rebound books on a shelf in the game: **mostly spines in a row** (foil title, ribbon
  peeking out), with **the newest standing face-out** at the end.
- **The newest 12 stay**; the oldest quietly goes when a 13th is added (Hanna changed this from 30 on 5 December 2026, for room in the saved extras).
- Tap a book: **just the front** big (cloth, foil, corners, emblem).
- Each rebound book has **"Use this colour on my shelf"**: sets the book's `color` (the existing
  spine colour field, like the book panel's colour picker) to the cloth colour, and remembers the
  old colour; **"Back to old colour"** puts it back. Only the colour goes to the 3D shelf.

## Elsewhere
- The **Albums page** gets a **Special editions** album (her special shelf).
- No dot on the Games card for Bookbinding (it's always there to play); only the dashboard
  "collection complete" lines. Nowhere else (no dashboard card, no book-panel button).
- The games' pop and chime (`src/components/games/gameSound.ts`) when her sounds are on.

# Done when

- Tests for the logic in `src/lib/` (unlocks, pick 1 of 3, newest 12, colour + back, saved data
  cleaning, collection-complete lines) and a page test pass; `pnpm test` passes.
- The saved extras with Bookbinding **and** Book post (T-0168) full stay under `EXTRAS_BUDGET`
  next to the other keys at realistic sizes (test it).
- Hanna tries it in the local app and says it's right.

# Notes

- Saved in her extras (`src/lib/extras.ts`: `cleanExtras`, `extrasOf`, `extrasEntry`,
  `extrasEmpty`; `OwnChallenges.tsx` save-back/merge; `index.tsx` `gamesChange`/`games`), like
  the walled garden and Packing. Keep it **compact** (short keys, indexes into fixed lists).
- No new fields on `Book`. "Use this colour" goes through the normal `updateBook`.
- Removed games for reference of style and structure: Packing (`PackingGame.tsx`, `packing.ts`).

# Design

As above (from the grill). UX review after the build.

# Test

- `pnpm exec tsc --noEmit -p .`: no errors (exit 0).
- `pnpm exec vitest run src/components/games/BookbindingGame.test.tsx`: `Tests  7 passed (7)`.
- `pnpm exec vitest run --exclude ".claude/**"`: `Test Files  1 failed | 493 passed | 2 skipped (496)`, `Tests  1 failed | 6081 passed | 23 skipped (6105)`. The one failure is the extras budget test in `src/lib/bookbinding.test.ts`.
- Budget test output: `bind 245 B, other keys 4228 B, entry 4481 B, with Book post 5193 B of 5120 B; treats kept 3 of 3`. Bookbinding at its fullest (12 editions in their longest form, all 19 unlocked, every Got it) is 245 B. The other keys are the developer's estimate for the coming year (dog 426, listen 765, awards 535, treats 371, concerts 313, arrange 302, garden 219, darts 206, holiday 194, podcasts 175, kept days 157, pack 129, the rest smaller). With Book post at about 700 B the entry is **73 B over** the 5 kB budget.
- Not done: screenshots (skipped on request); Hanna trying it in the local app.

# Log

- 2026-12-05 architect: grilled with Hanna, all choices above are hers unless marked otherwise.
- 2026-12-05 developer: STOPPED before finishing, waiting on a decision. Built the game logic (`src/lib/bookbinding.ts`, saved as `bind` in her extras), the bindery and special shelf (`BookbindingGame.tsx`, `BindingArt.tsx`), the Games card, the dashboard "collection complete" lines with Got it, the Special editions album, and the `bb-` styles. The budget test fails: Bookbinding at its fullest is 533 B, the other keys at realistic sizes for the coming year are 4228 B (entry with Bookbinding 4769 B, fits), but with Book post's estimated 1 kB on top it is 5805 B of the 5120 B budget. Not done yet: page test, screenshots, full suite.
- 2026-12-05 developer: Hanna's decision (via the coordinator): the special shelf keeps the newest 12, not 30, and Book post's album 12 postcards. Changed the cap to 12 in the code, the shelf's texts, the album, the tests and this task. Added the page test (`BookbindingGame.test.tsx`, 7 passed). Full suite: 1 failed | 6081 passed; the failure is the budget test, 5193 B of 5120 B with Book post at about 700 B (73 B over). Screenshots skipped on request.
Remaining: the extras budget (73 B over at the estimated sizes) waits on a decision; Hanna tries it in the local app.
- 2026-12-05 developer: Hanna said push (without trying it locally); merged with T-0165..T-0169 and pushed together.
