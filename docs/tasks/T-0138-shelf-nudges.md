---
id: T-0138
title: "Add shelf nudges: a glow on books being read, see-through series gaps and a currently-reading spot, each with its own switch"
description: "Three switches under Shelf nudges in the 🎨 room panel, per device: a warm glow on books on Reading that grows towards the end, the unread books of a series she is reading see-through, and a currently-reading spot in the book room that Hanna approves before it is built; sleep reads never count."
status: Open
size: full
depends_on: []
decisions: [D-0106, D-0045, D-0035, D-0022, D-0080, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Hanna's backlog item 7 (brief in `docs/backlog.md`, item 7 and section (e), on branch
`T-0134-finishing-a-book`): three small nudges on the 3D shelf, each with its own on/off switch,
so the shelf quietly shows what she is in the middle of.

1. **Glow.** Books on *Reading* get a soft, warm glow, stronger the closer she is to the end.
2. **Series gaps.** In a series she is reading, the books she hasn't read yet are slightly
   see-through.
3. **Currently-reading spot.** A spot in the book room that holds her current books. Hanna left
   the place to the team: the UX designer proposes where it stands and what it looks like, and
   **Hanna sees the proposal and says yes before it is built** (see *Notes*, question for Hanna).

Sleep reads never count for any of the three. The switches live in their own *Shelf nudges* part
of the 🎨 room panel, kept on the device like the other room settings, so a later *Looks* part
(a darts look that swaps bookmarks and medals and turns on by itself during darts tournaments)
can join beside them. Darts is **not** part of this task.

The three can be delivered separately: glow and series gaps don't wait on Hanna's answer about
the spot. If the spot's approval is slow, the developer may ship glow + gaps + all three switches'
data first and the spot in a second pull request under this same task.

# Done when

1. `pnpm test` passes, including new tests in `src/lib/` that show:
   - `cleanRoom` reads `readingGlow`, `seriesGaps` and `readingSpot`; an older saved room without
     them comes back with all three **on**, and a saved `false` stays off (`room.test.ts`);
   - one pure function (D-0106 guidance) that, for a shelf, returns the books that glow with
     their strength, the series-gap books and the spot's books, where:
     - a book on Reading at progress 0.9 glows more than one at 0.1, and both glow less than a
       search match (`MATCH_GLOW`);
     - a sleep read on Reading does not glow, is not in the spot, and its series shows no gaps;
     - in a series with book 2 on Reading, books 3 and 4 (never read) are gaps, book 1 (read) and
       book 2 are not; a standalone is never a gap; a series with nothing on Reading has no gaps.
2. `pnpm run measure:shelf` at 390 × 844 with 150 and 400 books, all three nudges on against all
   three off, stays within D-0106 §7 (at most +10 draw calls, +0.5 MB geometry, picture bytes
   within 5 %, no extra light on a phone, 0 draw calls behind the Dashboard). Both runs' numbers
   are written in this task.
3. On the deploy preview, on a phone-sized screen with demo data (never her real shelf, G-0019),
   the tester confirms what the user sees:
   - the 🎨 panel has a *Shelf nudges* heading with three switches (Glow on books I'm reading,
     Series gaps, Currently-reading spot or the designer's wording), all on;
   - the books on Reading glow warm, the one nearest its end the most; switching *Glow* off
     removes it at once, and it stays off after a reload on that device;
   - the unread books of a series being read are see-through, the rest of the shelf is not;
     switching *Series gaps* off makes them solid;
   - the currently-reading spot stands where the approved design puts it, shows the books on
     Reading (no sleep reads), and tapping a book there opens that book's panel; switching it off
     removes it;
   - a search still makes its matches glow and the rest dim, with the nudges on.
4. **Hanna confirms** on her phone that the spot is where she wanted it and the glow and gaps
   feel right (recorded in *Log*; until then the task stays Doing with a `Remaining:` line).

# Notes

- **Decisions:** D-0106 (this feature: Room switches per device, *Shelf nudges* part of the
  panel, sleep reads never count, glow via existing emissive, gaps only on affected books, spot
  is scenery, shared phone budget); D-0045 (cosy extras: same way of saving, scenery rules,
  budget, `measure:shelf`); D-0035 (Detailed books, merged book pieces, the `!== false` rule);
  D-0022 (the 🎨 panel, room kept per device); D-0080 (phone picture sizes; nothing new to load
  on first paint); D-0002 (no new `Book` field is needed; if one turns out to be, it is optional).
- **Nothing needs Sander.** Everything is in `localStorage` with the room
  (`src/components/RoomPanel.tsx`, key `hannas-reading-list:room`). If any part turns out to need
  `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or `deploy/nas/`, **stop and report to the
  architect**: that is Sander's.
- **Question for Hanna (after design, before the spot is built):** the UX designer writes the
  spot's proposal in *Design* with a picture (screenshot or sketch) and the orchestrator shows it
  to Hanna in plain words. Her answer goes in *Log*. Only the spot waits on it.
- **Code to read:** `src/lib/room.ts` (Room, `cleanRoom`, `ROOM_EXTRAS`),
  `src/components/RoomPanel.tsx`, `src/components/BookshelfScene.tsx`,
  `src/components/BookMesh.tsx` (`bookLight`, `MATCH_GLOW`, the paperclip `Bookmark`, the merged
  shelf materials), `src/components/textures.ts`, `src/lib/shelfLayout.ts`,
  `src/components/RoomExtras.tsx` and `src/lib/roomExtras.ts` (floor group beside the case; the
  reading corner is hidden on an upright phone since T-0120, so a spot placed there would not
  show on her phone), `src/lib/series.ts` (`seriesGroups`), `src/lib/sleepSeries.ts`
  (`isSleepRead`, `sleepReadIds`), `src/lib/library.ts` (`timesRead`, `Book.progress`).
- **Phone performance:** see-through materials need care with draw order and with the merged
  hardcover pieces (D-0035); keep transparency to the gap books only. The spot reuses existing
  book geometry and room materials, no new textures, no light on a phone, still on a phone.
- **Room looks later:** don't build darts, but don't hard-wire the panel so a *Looks* part can't
  sit next to *Shelf nudges*. "Looks" here is not the book panel's *Looks* tab (poses, D-0044).
- **Earlier work this builds on:** T-0034 (shelf budget, `measure:shelf`), the cosy extras task
  of D-0045, T-0120 (reading corner hidden on an upright phone), T-0132 (series page, how a
  series' read/unread books are worked out).

# Design

Written by the UX designer before it is built.

# Test

Written by the tester.

# Log

- 2026-11-28 architect: task written from backlog item 7; D-0106 recorded (switches as Room fields per device under a *Shelf nudges* heading, sleep reads never count, shared D-0045 phone budget, room looks join later); nothing needs Sander; the spot waits on Hanna's yes to the UX design, glow and gaps don't; size full.
