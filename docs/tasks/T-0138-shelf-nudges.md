---
id: T-0138
title: "Add shelf nudges: a glow on books being read, see-through series gaps and a currently-reading spot, each with its own switch"
description: "Three switches under Shelf nudges in the 🎨 room panel, per device: a warm glow on books on Reading that grows towards the end, the unread books of a series she is reading see-through, and a currently-reading spot in the book room that Hanna approves before it is built; sleep reads never count."
status: Doing
size: full
depends_on: []
decisions: [D-0106, D-0045, D-0035, D-0022, D-0080, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/297"]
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

Hanna approved the spot (the *Now-reading stack*, see *Design*) on 28 November 2026, so the
developer builds **all three nudges and their switches in one pull request** (to save build
minutes): no split, one push when it is ready for CI.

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
       book 2 are not; a standalone is never a gap; a series with nothing on Reading has no gaps;
     - a never-read *paused* book in a series being read is not a gap (D-0106 §5; a one-line rule
       change in `shelfNudges` plus this test);
     - the stack holds at most 4 books, nearest the end first, and no sleep reads;
   - the camera's stack offset (D-0106 §6) is 0 when the stack is off or holds no books, and when
     it shows is above 0 and at most the stack's height.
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
   - (UX) the switches read **Glow on books I'm reading**, **See-through series gaps** and
     **Now-reading stack** under **Shelf nudges**, between *Your room* and *Decorations*, and each
     is reached with Tab and flipped with Space;
   - (UX) with a search on, a book being read that doesn't match is dimmed without glow, and a
     matching gap book is solid;
   - (UX) the stack lies on top of the bookcase and shows on first load at 390 × 844 without
     scrolling, uncovered by the header; at most 4 books, nearest the end on top; with nothing
     on Reading there is no stack and the top shelf sits where it does today.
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
- **Hanna's answer on the spot:** yes to the *Now-reading stack* (28 November 2026, *Log*). The
  room it needs above the case is allowed by D-0106 §6, within its limits: only while the stack
  shows, a vertical offset of at most the stack's height, nothing else about the camera changes.
- **One pull request** for the whole task: glow, gaps, stack and the three switches.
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

Written by the UX designer before it is built. Picture of the spot:
`T-0138-screens/spot-proposal-390.jpg` (a sketch on demo books, phone 390 × 844).

## 🎨 panel: *Shelf nudges*

A new group, straight after *Your room* (the cosy extras) and before *Decorations*. Same look as
the other groups: a small muted heading, then three switches (the existing `room-toggle`
checkbox rows). All on at first; *Reset* turns them on again.

| Heading / switch | Words shown |
| --- | --- |
| heading | **Shelf nudges** |
| `readingGlow` | **Glow on books I'm reading** |
| `seriesGaps` | **See-through series gaps** |
| `readingSpot` | **Now-reading stack** |

No help text under them (T-0122). Not "Reading corner": that name is taken by the chair.
A later *Looks* group goes after this one, as its own group.

- Keyboard: Tab reaches each switch, Space flips it; the group is a `role="group"` with
  `aria-label="Shelf nudges"`, each switch read with its own label.
- A change shows on the shelf behind the panel at once, and is kept on this device.
- 360 × 800: the panel still scrolls to *Decorations* and to *Reset*/*Done*.

## Glow

- Books on *Reading* (not sleep reads) get a warm, honey-coloured glow on the whole book, from
  its own emissive: faint at the start, clearly warm near the end. Glow strength
  0.15 → 0.5 of a search match's (`MATCH_GLOW`) as `progress` goes 0 → 1; no progress counts as 0.
- Same on hardcovers and simple blocks, by day and at night. A book taken out looks as now.
- Search on: the search wins. Matches glow as now; a non-matching book being read is dimmed
  like the rest, without its glow.
- Off: gone at once.

## Series gaps

- In a series she is reading, the never-read books that aren't on *Reading* are see-through:
  about half (opacity ~0.5), their own colours, no dimming. Everything else stays solid.
- Still tappable; tapping one opens it as now, and a gap taken out is solid.
- Search on: a matching gap turns solid and glows like any match.
- Off: solid at once.

## Now-reading stack (Hanna said yes, 28 November 2026)

- **Where:** lying on top of the bookcase, on the crown, left of the middle. It is the first
  thing seen when the shelf opens, on an upright phone and on a computer.
- **Looks:** her books on *Reading* (not sleep reads) lying flat in a small stack, spines towards
  her, drawn as the shelf draws them (same book pieces, no covers loaded, no new textures, no
  light). Nearest the end on top. At most 4; with more, the 4 nearest the end. They glow like
  the shelf's when *Glow* is on. Still, no animation. The same books stay on the shelf as well.
- **Tap / click** a book in the stack: opens that book's panel, as from the shelf. A hover on a
  computer lifts it a little, as on the shelf. Not draggable.
- **Nothing on Reading** (or only sleep reads): no stack, and the view is exactly as now.
- **Long titles:** the spine shows what fits, as on the shelf.
- **Keyboard / screen reader:** no new focus stop; the same books are already reachable through
  the 📖 list and the panel.
- **Off:** the stack goes, and the view is as now.
- **Needs room above the case.** Today the header covers the space above the crown on a phone
  and on a computer, so the camera must leave one stack's height (about 4 books lying flat) above
  the crown while the stack shows: the shelf starts that much lower. D-0106 §6 allows exactly this
  (architect, 28 November 2026, Hanna's choice). The other places don't work on an upright phone: beside
  the case is off screen, and the floor in front is under the bottom bar and the 📖 button.

## Review after the build (UX designer, 28 November 2026)

Looked at the deploy preview of PR #297 (commit `3106c2e`) in headless Chrome. The demo shelf
was seeded in the browser only (never her real shelf, G-0019): 60 books, a series *Moonfall* 1–5
(1 read, 2 on Reading at 85 %, 3 and 5 to read, 4 paused at 20 % and never read), a series
*Ashwood* with nothing on Reading, four standalones on Reading (10 %, 30 % with a very long title,
50 %, 95 %) and a sleep read on Reading at 99 %. Sizes: 390 × 844, 360 × 800, 844 × 390 (phone
sideways) and 1280 × 800, with the clock set to 13:00 and to 21:00. The Netlify "Collaborate"
bar at the bottom belongs to the preview, not the app.

**Matches the design**

- **🎨 panel:** the groups go *Your room*, **Shelf nudges**, *Decorations, from the top shelf
  down*, in that order. The three switches read exactly **Glow on books I'm reading**,
  **See-through series gaps** and **Now-reading stack**, and all are on at first. The group is
  `role="group"` named "Shelf nudges". Tab moves from one switch to the next and Space flips it.
  A change shows on the shelf behind the panel at once. With *Glow* off, the setting is still off
  after a reload (`readingGlow:false` in the room kept on the device). At 360 × 800 the panel
  still scrolls past *Decorations* to *Reset*/*Done*.
- **Now-reading stack (against the proposal Hanna approved, `spot-proposal-390.jpg`):** it lies
  flat on the crown, left of the middle, spines towards her. The order is right: *The Winter
  Garden* (95 %) on top, then *Moonfall 2* (85 %), *Salt Letters* (50 %) and the long title
  (30 %). There are 4 books, so the 10 % book is left out, and so is the sleep read at 99 %. At
  390 × 844 it shows on first load without scrolling, just under the language bar, and the
  header doesn't cover it. The long title shows what fits, as on the shelf. Tapping *The Winter
  Garden* in the stack opened that book's panel. On a computer it sits on the crown in the same
  place and is smaller but clear. With nothing on Reading there is no stack, and the top shelf
  stands at exactly the same height as with the stack switched off (the two screenshots
  match). Off: it goes, and the view is as now. It looks like the proposal: four books instead
  of the sketch's three, laid a little unevenly as if by hand, which is what the design asked
  for.
- **Series gaps:** *Moonfall 3, 4 and 5* are clearly see-through on the phone, by day and in
  the evening. *Moonfall 1* (read), *Moonfall 2* (on Reading), *Ashwood* (nothing on Reading)
  and every standalone stay solid. With *See-through series gaps* off they turn solid at once.
  When you search for "Moonfall", all five turn solid and glow like matches, and the books that
  don't match are dimmed.
- **Glow:** only books on Reading glow, and the sleep read doesn't (its colour is the same with
  the switch on and off). Measured on the spine, glow on against off. By day (13:00) the near-end
  books are about 10 % brighter (*Winter Garden* 98,111,86 → 111,125,93), while a read book
  doesn't change at all (120,55,40 both ways). In the evening (21:00) the near-end books are
  30–40 % brighter and warmer (*Winter Garden* 67,62,38 → 89,87,50), so the glow is easy to see
  on the darker evening shelf. A search match is much brighter than the reading glow, as
  designed. A book on Reading that doesn't match the search is dimmed without its glow.

**Differences**

1. **Glow by day is faint.** It is built at the strength the design asked for (at most half of a
   search match's glow). In the evening it shows clearly, but by day, at 95 %, you see it
   mostly when you compare it with the switch off. *Doesn't block:* it matches the design, and
   whether it "feels right" is Hanna's phone check (Done when 4). If she finds it too faint by
   day, the fix is one number (`READING_GLOW_TO` in `src/lib/shelfNudges.ts`, for example
   0.5 → 0.7, still under a match), in a new small task.
2. **Phone sideways (844 × 390) can't be judged in emulation.** The header fills the screen and
   the shelf sits below it, with the nudges **on or off alike**. That was so before this task,
   so it isn't caused by this task and *doesn't block*. Hanna's own phone check covers the stack
   sideways.

**The developer's question: should a paused book be a gap?** Yes, it should stay solid. The app
already treats a paused book as one she is in the middle of: it carries the paperclip on its
page, just like a book on Reading (`hasClip`). A see-through gap says "still to come in this
series", so a paused *Moonfall 4* gives two opposite signals at once: the paperclip says "I'm
in it", the see-through body says "not started" (seen on the preview). My recommendation: a
book with status *paused* is never a gap, whatever its read count, and every other book follows
D-0106 §5 as written. D-0106 §5 says otherwise, so this goes to the **architect** to record (a
rule change in a decision, not a build fix). If the architect agrees, it is a one-line change
in `shelfNudges` plus one test ("a never-read paused book in a series being read is not a
gap"), and fits in this PR before the tester. If the architect keeps §5 as it is, the build
already matches and nothing changes.

**Verdict:** matches the design. Nothing must be fixed before the tester. Open for the
architect: the paused-book rule above. Open for Hanna: the phone check (Done when 4), including
how strong the glow feels by day.

# Test

Written by the tester (2026-11-28, commit `ef58c1a`). **Verdict: sent back** — the Now-reading
stack's top book is covered by the header on a phone (Done when 3, UX bullet 3).

**CI (read, not repeated):** run 46185614357, attempt 1 (no retry), `checks / checks` pass:
`Test Files 232 passed | 2 skipped (234)`, `Tests 2912 passed | 22 skipped (2934)`. `e2e` and
`shards` are skipped by the reusable workflow's settings (no e2e shards in this project).
Deploy preview: pass.

**Locally, clean install** (`CI=true pnpm install --frozen-lockfile`, worktree on `ef58c1a`):

- `pnpm exec harness check`: `✓ tasks: 99 tasks, index in step` / `✓ decisions: 94 records,
  index complete, 4 overrules valid` / `✓ engineers: 2 listed` / `✓ generated files: current`.
- `pnpm test` (Done when 1): green on a quiet run, `Test Files 232 passed | 2 skipped (234)`,
  `Tests 2912 passed | 22 skipped (2934)`. Two earlier runs on this machine had failures
  in code this PR doesn't touch, while other sessions held about 48 node processes (one run
  took 310 s against CI's 105 s): the wall-clock check `shelfLayout.test.ts > is quick enough
  to run on every change` (< 250 ms) and some timeouts. That timing test passed 5 out of 5 runs
  on its own. It is not caused by this PR.
- New and affected tests, 5 times shuffled, 4 workers (`shelfNudges`, `room`, `RoomPanel`,
  `RoomExtras`, `shelfLayout`): `Tests 67 passed (67)` every time. Every Done when 1 item has its
  own test (glow 0.9 > 0.1 < `MATCH_GLOW`; sleep read; series 2-on-Reading gaps 3 and 4;
  standalone; no Reading in the series; paused not a gap; stack ≤ 4, nearest end first, no sleep;
  camera offset 0 when off/empty, > 0 and ≤ the stack's height when it shows; `cleanRoom` old room all on, saved
  `false` stays off).
- `pnpm run measure:shelf --views=phone --books=150,400 --detailed=on --nudges=on,off` (Done
  when 2; `pnpm run build` + `pnpm run preview --port 3140`, no `POCKETBASE_URL`, `.netlify`
  not linked, demo books): 150 books on 84 draws, 10.49 MB picture, 0.753 MB geometry / off 95,
  13.61 MB, 0.98 MB; 400 books on 84, 10.84 MB, 0.819 MB / off 95, 13.89 MB, 1.045 MB;
  0 draws behind the Dashboard and 0 contexts lost in all four. Within D-0106 §7 (on costs
  less than off because the shelf starts lower). `ReadingStack` adds no light and no texture.
  These are the same numbers as the developer's.

**On the deploy preview** (headless Chrome, 390 × 844 at 1.5×, 360 × 800, 1280 × 800, clock
21:00, demo shelf seeded in the browser only, never her real shelf): Moonfall 1–5 (1 read,
2 Reading 85 %, 3/5 to read, 4 paused never read), Ashwood 1–2, standalones on Reading at 10 /
30 (very long title) / 50 / 95 %, a sleep read on Reading at 99 %, 40 fillers.

- 🎨 panel: groups in order `Your room`, `Shelf nudges`, `Decorations, from the top shelf down`.
  Labels `Glow on books I'm reading`, `See-through series gaps`, `Now-reading stack`, all
  `[true, true, true]`, `role="group"` "Shelf nudges". Tab moved from the first switch to
  *See-through series gaps*, and Space flipped it (`seriesGaps:false` kept in the room). Pass.
- All three off → kept `[false, false, false]` → after a reload still `[false, false, false]`.
  Pass. An old room `{wood, wallpaper, detailedBooks}` → `[true, true, true]`. A broken room
  string → `[true, true, true]`, no crash. Pass.
- Stack: 4 books, nearest the end on top (*Winter Garden* 95 %, *Moonfall 2*, *Salt Letters*,
  long title), no 10 % book and no sleep read. Tapping *Salt Letters* in the stack opened its
  panel. Pass. With nothing on Reading, with only a sleep read on Reading, or with the switch off:
  no stack, and the crown stands at the same place in all three. Pass.
- Search "Moonfall" with the nudges on: all five turn solid and glow, the Reading books that don't
  match are dimmed without glow. Pass.
- **FAIL — the stack is covered by the header on a phone.** At 390 × 844 the top book of the
  stack (the one nearest the end, *The Winter Garden*) sits behind the header's Language bar
  on first load, and the view can't scroll higher. It depends on how thick the books are.
  With 120-page books the stack just fits. With 300-page books the top book is hidden, only
  "The W…" shows through the bar. With 600-page books about half of it is covered. On a
  computer (1280 × 800) the whole stack is clear with 600-page books. Most real books have
  300 pages or more, so on her phone the most important book of the stack would usually be
  hidden. To see it: open the preview at 390 × 844 with books of 300+ pages and 4 on Reading.
  The header's bottom edge is at 228 CSS px, and the stack starts above it. The camera's offset
  (`stackCameraOffset`, the stack's height) is not enough to clear it. The fix is the
  developer's; if it needs more than D-0106 §6 allows ("at most the stack's height"), it goes to
  the architect.

Not checked here: phone sideways (as in the UX review, the emulator can't judge it) and how it
feels (Hanna, Done when 4).

**Conflicts:** #294 merged into main while this was being tested. This PR now conflicts with
main in `docs/decisions/index.md` and `docs/tasks/index.md`, both generated files. The tester
didn't resolve them.

## Re-test after the send-back (tester, 2026-11-28, local commits `09cb12e` + `403d322`)

**Verdict: passed (locally).** Hanna asked for everything to stay local, so these commits are
not pushed, and **no CI has run on them**. The PR stays a draft. Before it is marked ready,
CI must run green on these commits without a retry.

- Clean install (`CI=true pnpm install --frozen-lockfile`), then `pnpm exec harness check`:
  `✓ tasks: 100 tasks, index in step` / `✓ decisions: 95 records, index complete, 4 overrules
  valid` / `✓ engineers: 2 listed` / `✓ generated files: current`. The merge of main
  (`403d322`, after #294) leaves the generated indexes in step.
- Affected tests 5 times, shuffled, 4 workers (`shelfNudges`, `room`, `RoomPanel`,
  `RoomExtras`, `shelfLayout`): `Tests 73 passed (73)` every time. The new ones cover
  120/300/600-page stacks below a 228 px header, the view following a header that grows while
  the stack shows, a view she scrolled down being kept, and nothing changing without the stack.
- `pnpm test`: `Test Files 236 passed | 2 skipped (238)`, `Tests 2970 passed | 22 skipped (2992)`.
- `pnpm run build`: `✓ built in 4.41s` / `✓ built in 5.23s`. `src/routeTree.gen.ts` was not
  rewritten (working tree clean).
- Local dev server on a free port (`pnpm run dev --port 3157 --strictPort`, no
  `POCKETBASE_URL`), 390 × 844 at 1.5×, demo shelf seeded in the browser only. The header's
  bottom edge is at 228 CSS px:
  - 120, 300 and 600 pages: the whole stack, *The Winter Garden* on top, stands clear below the
    Language bar on first load. Before the fix, 300 and 600 pages covered it.
  - Fonts held back 20 s: the header stayed at 228 px and the stack stayed clear, before and
    after the fonts arrived.
  - The header grows after load (40 px of content added to the header, 228 → 268 px): the view
    follows, and the whole stack stays clear (300 and 600 pages).
  - Regression: with nothing on Reading, or with the stack switched off, there is no stack and
    the crown stands in exactly the same place in both (same as the first test).

Remaining: CI on these commits (green, no retry) once they are pushed. Hanna's phone check
(Done when 4).

# Log

- 2026-11-28 architect: task written from backlog item 7; D-0106 recorded (switches as Room fields per device under a *Shelf nudges* heading, sleep reads never count, shared D-0045 phone budget, room looks join later); nothing needs Sander; the spot waits on Hanna's yes to the UX design, glow and gaps don't; size full.
- 2026-11-28 ux-designer: designed (panel words, glow, gaps, now-reading stack on top of the bookcase with picture); the stack needs the architect to allow a little room above the case (D-0106 §6) and Hanna's yes.
- 2026-11-28 architect: Hanna said YES (28 Nov 2026) to the Now-reading stack: up to 4 books on Reading on top of the bookcase, nearest the end on top, its own switch. D-0106 §6 updated (still unmerged) to let the camera leave room above the crown only while the stack shows, at most the stack's height, nothing else about the camera changing; Hanna's choice. All three nudges are built in one pull request; size stays full.
- 2026-11-28 developer: built all three nudges and their switches in one PR. `src/lib/shelfNudges.ts` works out the glow (0.15 to 0.5 of `MATCH_GLOW` by progress, Reading only), the series gaps and the stack (at most 4, nearest the end first) in one pure function, with sleep reads left out, plus `stackCameraOffset` (the one place for D-0106 §6's offset). `Room` has `readingGlow`, `seriesGaps` and `readingSpot`, read with `!== false`. The 🎨 panel has a *Shelf nudges* group (`role="group"`) between *Your room* and *Decorations*. `BookMesh` mixes a honey share into the book's own emissive (a search wins) and makes only gap books' materials transparent (opacity 0.5, solid when they match or are taken out). `ReadingStack` lies on the crown, left of the middle, and reuses the shelf's merged book piece and that book's own materials (no new textures, no light, still). Tapping a book there opens its panel. The camera's top moves up by the stack's height only while the stack shows. Check: `pnpm test` gives 2911 passed, 22 skipped (new: `shelfNudges.test.ts` 15, `room.test.ts` +3, `RoomPanel.test.tsx` +3). `tsc --noEmit` is clean and `pnpm run build` passes. `pnpm run measure:shelf --views=phone --books=150,400 --detailed=on --nudges=on,off` (new `--nudges` option) at 390 × 844: **before (main)**: 150 books 95 draws/frame, picture 13.61 MB, geometry 0.98 MB; 400 books 95, 13.89 MB, 1.045 MB. **Nudges off**: 150 books 95, 13.61 MB, 0.98 MB; 400 books 95, 13.89 MB, 1.045 MB (the same as before). **Nudges on**: 150 books 84, 10.49 MB, 0.753 MB; 400 books 84, 10.84 MB, 0.819 MB. Behind the Dashboard: 0 draws in every run, no light added, no context lost. With the stack on, the shelf starts a stack's height lower, so fewer books are in the first view: draws and bytes go down, not up (−11 draws, −23 % picture bytes). The stack itself costs 8 draws (4 books × 2). For the architect: D-0106 §5 makes a never-read *paused* book in a series being read a gap; that is built as written.
- 2026-11-28 ux-designer: reviewed: matches the design (panel words and order, Tab/Space, kept after reload; stack on the crown as approved, nearest the end on top, 4 at most, no sleep reads, tap opens the book, no stack and unchanged view with nothing on Reading; gaps see-through and solid under a matching search; glow only on Reading, strong in the evening, faint by day as designed). Nothing blocks the tester. For the architect: recommend that a *paused* book is never a gap (it already carries the paperclip), which changes D-0106 §5.
- 2026-11-28 architect: agreed with the UX review: a paused book (it carries the paperclip) is never a see-through series gap, whatever its read count. D-0106 §5 updated in place (still unmerged); Done when 1 gains the test. Back to the developer for the one-line rule change and its test in this same pull request.
- 2026-11-28 developer: send-back fixed: a paused book is never a series gap (D-0106 §5, architect). This is one rule in `shelfNudges`, with a new test, "a never-read paused book in a series being read is not a gap", which fails without the change (1 failed, 15 passed) and passes with it (16 passed). `pnpm test` gives 2912 passed, 22 skipped. `tsc --noEmit` is clean, `pnpm run build` passes and `harness check` passes.
- 2026-11-28 tester: sent back: at 390 × 844 the Now-reading stack's top book (the one nearest the end) is covered by the header's Language bar when the books have 300 pages or more. The camera offset of one stack height doesn't clear it (Done when 3, UX). Everything else passed, including measure:shelf within D-0106 §7 and CI green with no retry. The PR also now conflicts with main in the two generated index files after #294; left unresolved. Not marked ready: Netlify is out of build minutes (Hanna).
- 2026-11-28 developer: send-back fixed: the stack's top book was under the header on a phone. The offset already used the real thicknesses, so the stack's real height was not the problem. The cause was a race on first load: the header is measured as about 191 px and then grows to 228 px once its fonts and filter row are in. The top of the scroll range then moved up, but the view stayed at the old top, 0.065 m too low. With 300- and 600-page books that is the top book. Fix: `stackScrollY` in `shelfNudges.ts` keeps a view that is at the top at the top while the stack shows, and when it comes or goes. It is part of the same D-0106 §6 exception (vertical only, only while the stack shows, offset still exactly the stack's height). Without the stack the camera behaves as before. New tests: the real thickness of 120-, 300- and 600-page books with the whole stack below a 228 px header; the view follows the top when the header grows from 191 to 228 px while the stack shows; it moves to the new top when the stack comes or goes and keeps a view she scrolled down; nothing changes without the stack. Checked on a local preview at 390 × 844 at 1.5× with the tester's demo shelf and a header that grows 3 s after load: the whole stack sits below the header's edge with 120, 300 and 600 pages. Before the fix, the same seed once showed *The Winter Garden* behind the Language bar. For the architect: the same race leaves the crown up to about 37 px under a late-growing header without the stack too. That is outside this task, and I did not change it.
- 2026-11-28 tester: passed (re-test of the send-back, locally): the stack stays clear of the header at 390 × 844 with 120-, 300- and 600-page books, with fonts held back and with a header that grows after load. pnpm test, build, harness check and the affected tests (5× shuffled) are green. Not pushed, not marked ready and not merged (Hanna: everything stays local). Remaining: CI on these commits green with no retry once they are pushed; Hanna confirms on her phone that the spot is where she wanted it and that the glow and gaps feel right (Done when 4).
