---
id: T-0222
title: "Grow a snow globe for every season from her reading, with a globe page, a small globe on the shelf and a globe room"
description: "Seasonal snow globes worked out from her reading days, finished books and finished series: a pinnable globe page to shake, a small globe on the 3D bookshelf and a separate 3D globe room with one shelf per year."
status: Doing
size: full
depends_on: []
decisions: [D-0141, D-0113, D-0110, D-0127, D-0045, D-0051, D-0112, D-0087, D-0002, D-0003, D-0077, G-0019, G-0031]
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna's approved plan (14 December 2026, feature-chat): a snow globe for every season that grows
as she reads, following D-0141.

- **One globe per season**, switching with the garden's seasons (`lookSeason`,
  `src/lib/seasonLook.ts`; see `seasonOf` in `src/lib/roomExtras.ts`). Winter: snow over a
  cottage and a skater. Spring: blossom petals over a lambs' meadow. Summer: fireflies over a
  beach hut. Autumn: falling leaves over a pumpkin patch. Bookish pieces join as it grows
  (reading bench, book stack, library window, ...).
- **Growth:** each reading day (sleep reads and kept days count) adds fill and a small piece; a
  finished book a medium piece; a finished series a big piece. Worked out from her books, nothing
  saved, the same on every device.
- **From this winter on:** Winter 2026–27 counts from winter's first day, backfilled from her
  history. No globes for seasons before.
- **Globe page** under More, pinnable like the Games page (`src/lib/games.ts`): this season's
  globe, shake only (tap, drag or tilt swirls the fill; reduced motion: no swirl, the globe still
  shows).
- **Small globe on the 3D bookshelf** (`src/components/BookshelfScene.tsx`): at most 3 draw calls
  and 1,500 triangles, no light (D-0141 §5, D-0045).
- **Globe room:** a new, separate 3D scene reached from the globe page. A light-wood wall display
  shelf with long narrow shelves (reference photo:
  `docs/tasks/snow-globes/globe-shelf-reference.jpg`), one shelf per globe year (winter to
  autumn) holding its four globes, cosy things between them (candle, little book stack, mug,
  fairy lights), a small label per globe ("Winter 2026–27", "Spring 2027"); a new globe year
  takes the next shelf; tap a globe to zoom in and shake it. Phone budget 60 draw calls and
  20,000 triangles.

Not doing (Hanna said no): tapping a piece to see what earned it, music, globes for seasons
before this winter.

# Done when

1. `pnpm test` passes, including new unit tests for the globe derivation that show, on a fixed
   made-up shelf: a reading day adds fill and one small piece; a sleep-read day and a kept day
   count as reading days; a finished book adds a medium piece and a finished sleep read does not;
   a finished series adds a big piece; days before Winter 2026–27 add nothing; fill and pieces
   stop at full; a day's season comes from `lookSeason`; labels read "Winter 2026–27" and
   "Spring 2027".
2. `pnpm run build` and `pnpm exec harness check` pass.
3. In the local app on seeded demo data (G-0019; never the production backend), the tester
   confirms, at 390 px phone width and at 1280 px, with screenshots in the task:
   - the globe page is under More, can be pinned, and shows this winter's globe with the fill and
     pieces the demo's winter reading earned; tapping or dragging swirls the snow; with reduced
     motion on, nothing swirls;
   - a small globe stands on the 3D bookshelf, and the shelf's draw calls and triangles stay
     within D-0141 §5 (measured with `renderer.info`, numbers in the task);
   - the globe room opens from the globe page, shows the demo's made-up past globe years on
     separate shelves with labels and cosy things, a tapped globe zooms in and shakes, and its
     draw calls and triangles on a phone stay within 60 and 20,000;
   - every text passes the readability check (D-0087);
   - the words on the page and in the room are the ones in *Design* (count line, hint, empty
     line, **Open the globe room**, **← Back**, **Back to the shelf**, labels in two lines);
   - by keyboard alone: Tab reaches the globe, Enter shakes it; in the room Tab walks the globes
     in shelf order, Enter zooms, Escape goes back to the shelf and then out of the room, with
     focus landing back on the button that opened it;
   - the small shelf globe overlaps nothing on top of the case at 390 px and 1280 px, and a tap
     on it opens the globe page;
   - with reduced motion on, the room's camera jumps to a globe instead of gliding.
4. Hanna confirms on her own device, after the merge, that her winter globe shows her own winter
   reading.

# Notes

- Follow D-0141 (recorded with this task). The reading-day rule and "nothing saved" pattern are
  the Advent calendar's (D-0113; code in `src/components/AdventCard.tsx` and its lib); kept days
  D-0110; finished series the D-0127 lantern rule; the separate seasonal room pattern in
  `src/components/ChristmasRoom.tsx` and `src/components/CelebrationRoom.tsx`; a wall shelf
  model to learn from in `src/components/AlbumWallShelf.tsx`.
- Nothing for Sander: no change to `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or
  `deploy/nas/`, and no new field on `Book`.
- The dev demo needs made-up past globe years (demo data only) so the globe room has more than
  one shelf to show.
- Piece lists per season are versioned constants that only grow; enough small pieces that a
  season of daily reading fills the globe nicely without crowding it (the designer sets the
  counts).
- Local first: Hanna tries it in the local app before the pull request goes up; no Netlify
  preview (D-0129).

# Design

Follows D-0141 and Hanna's approved plan; nothing here reopens her choices. Look: the felt,
pastel pages (Aquarium, Village: `.aq-page` / `.aq-card`, `FeltFilter`), and the 3D room's warm
wood and wall colours. All words below are exact, in English.

## Pieces and fill (counts the designer sets)

- Each season has its **main scene** from day one (winter: cottage and skater; spring: lambs'
  meadow; summer: beach hut; autumn: pumpkin patch) on a round wooden base.
- **Fill** is full at **60 reading days**. Winter: snow lying on the ground and flakes in the
  water; spring: petals; summer: fireflies (they glow and wander instead of falling); autumn:
  leaves. With 0 reading days the water is clear and the ground bare.
- **Small pieces: 40** per season, one per reading day (tiny: a lantern, a robin, a mushroom, a
  bookmark flag, ...), placed around the base's rim first, then inwards. **Medium: 10** per
  season (reading bench, book stack, sled, ...). **Big: 4** per season (library window, reading
  nook, ...), placed behind the main scene. Lists only grow (versioned constants).

## Globe page (under More, pinnable like Games)

Name in More and the pin list: **❄️ Snow globes**.

- **Phone, 390 px:** the usual page header `❄️ Snow globes`; under it one `.aq-card`-style card,
  full width. In the card: heading **Winter 2026–27** (the current season's label); the globe,
  felt-drawn like the aquarium (glass ball about 280 px wide on a wooden base, scene and pieces
  inside, fill as soft particles over it); under the globe one line: **23 of 60 days of snow**
  (spring: *days of petals*, summer: *days of fireflies*, autumn: *days of leaves*); then the
  hint, muted: **Tap, drag or tilt your phone to shake it.** Below the card: the button
  **Open the globe room**. Nothing else; no list of what earned which piece.
- **Computer, 1280 px:** the same, centred within the page width; globe about 420 px; hint
  reads **Click or drag to shake it.**
- **Full:** the count line becomes **Your globe is full!** (pieces and fill stop growing).
- **New season / nothing yet (0 reading days this season):** the bare scene, clear water;
  line: **A new globe for spring! Read today and the first petals fall.** (season word and
  fill word follow the season; winter: *the first snow falls*, summer: *the first fireflies
  come out*, autumn: *the first leaves fall*).
- **Tilt on iPhone** needs permission: show a small button **Shake by tilting** under the hint
  only where the browser asks for it; once allowed it hides. Elsewhere tilt just works.
- **Offline:** works the same (worked out from the shelf, nothing saved).

### How shaking feels

- **Tap / click:** the globe gives a small hop (2–3 px, 200 ms) and the fill lifts in a puff
  from the tapped spot, swirls up and drifts back down over about 5 s.
- **Drag:** the globe rocks with the finger (at most 8°), the fill flies the way and as fast as
  the drag; on letting go the globe springs back with one small wobble and the fill settles over
  5–6 s. Fill already lying on the ground lifts too and lies down again.
- **Tilt / shake the phone:** a firm shake acts like a strong drag in the shake's direction.
- **Resting:** a few particles drift slowly (fireflies blink softly). Pieces never move.
- Animation runs only while the globe is on screen (as the aquarium).

### Reduced motion

No hop, rock, swirl or drift: the fill rests still (on the ground and a still scatter in the
water) and taps change nothing. The shake hint and the tilt button are hidden. The globe and
the count line still show. In the globe room the camera jumps instead of gliding.

### Keyboard and screen reader

- The globe is one button, name **Shake the snow globe**, with a description:
  *"Winter 2026–27 snow globe: a cottage and a skater, a reading bench, a book stack and 12
  small pieces. 23 of 60 days of snow."* (medium and big pieces by name, small pieces as a count).
  Enter or Space shakes it. Visible focus ring as on other buttons.
- **Open the globe room** is a normal button.

## Small globe on the 3D bookshelf

- Stands **on top of the case**, toward the end away from the mug, using the same keep-clear
  rule as the Christmas pieces (clear of the Now-reading stack, the flower vase and, in December
  on an upright phone, the lemon tree). If there is no free spot on a view, it is left out on
  that view rather than overlapping anything.
- Size: about half a book's height (ball on a short wooden base). Shows this season's globe: the
  scene in its colours and the fill lying still; nothing moves.
- At most **3 draw calls, 1,500 triangles, no light** (D-0141 §5): e.g. one vertex-coloured base
  and scene, one glass ball, one fill.
- **Tap** opens the globe page. No label on the shelf.

## Globe room (its own 3D scene)

- **Opens** full screen from **Open the globe room**. Top left a round button **← Back**
  (aria-label *Back to the snow globes*) and the title **Globe room**. Escape also goes back;
  focus returns to **Open the globe room**.
- **Loading:** muted line **Setting out the globes…** centred. **3D can't start:** **The globe
  room can't open on this device. Your globe is still on the Snow globes page.** with ← Back.
- **Scene:** the warm wall of the bookshelf room; on it the light-wood wall display shelf of the
  reference photo: open box frame, pale wood back panel, long narrow shelves. **One shelf per
  globe year, first year at the top**, a new year on the next shelf down; always at least 3
  shelves showing (empty ones bare, as in the photo), and one more appears with each new year.
- **On each shelf**, left to right: Winter, Spring, Summer, Autumn globes evenly spaced; between
  them the cosy things: a candle (flame glows by colour, no light), a little book stack, a mug;
  a string of fairy lights draped along the shelf's front edge (glowing beads, no light). The
  mix varies a little per shelf so the shelves don't look copied.
- **Labels:** a small cream card on the shelf edge under each globe, two lines: **Winter** /
  **2026–27**, **Spring** / **2027**. The current season's label has a small dot before it.
  A season not reached yet shows a bare wooden stand, its label muted. Labels are readable text
  (D-0087), at least 12 px on a phone.
- **Camera:** straight on, a little above the middle shelf, tilted down slightly. Phone: the
  case's width fills about 92 % of the screen; computer: the case is centred and fills about
  70 % of the height. With more shelves than fit, dragging up and down pans; it opens on the
  current year's shelf.
- **Globes on the shelves rest still** (fill lying, nothing swirls).
- **Tap a globe:** the camera glides (about 600 ms) to that globe until it fills about 70 % of
  the screen's width; then it shakes exactly as on the page (tap, drag, tilt), and its label
  shows larger under it. Button **Back to the shelf** at the bottom; Escape or a tap beside the
  globe does the same. Tapping a bare stand does nothing.
- **Budget:** 60 draw calls and 20,000 triangles on a phone, however many years stand there
  (merge what rests still).
- **Keyboard and screen reader:** the canvas has a list of buttons over it, one per globe, in
  shelf order (top shelf, left to right), named like *Winter 2026–27 snow globe, 23 of 60 days of
  snow. Zoom in*. Enter zooms; when zoomed, Enter or Space shakes, Escape goes back to the
  shelf and focus returns to that globe's button. Bare stands are not in the list.

# Test

# Log

- 2026-12-14 architect: wrote the task from Hanna's approved plan and recorded D-0141 (globes worked out from reading days, finishes and finished series with nothing saved; budgets for the shelf globe and a separate globe room); reference photo copied to docs/tasks/snow-globes/; no question for the Engineer; size full, to the UX designer.
- 2026-12-14 ux-designer: designed (globe page phone and computer, shaking, reduced motion, shelf globe on top of the case, globe room with one light-wood shelf per year, labels, tap-to-zoom, keyboard and screen reader; 60 days to full, 40 small, 10 medium, 4 big pieces); to the developer.
- 2026-12-14 developer: built locally on branch globes-2026-12-14 (no pull request yet: Hanna tries it in the local app first). Globes worked out in `src/lib/snowGlobes.ts` (reading days incl. sleep reads and kept days via `christmasDays`, finishes without sleep reads, finished series via `seriesFinishes`; season and year from `lookSeason`; nothing after the day a globe fills; piece lists v1: 40 small, 10 medium, 4 big per season); shared layout and shake simulation in `src/lib/globeArt.ts`; felt globe page `src/components/globes/GlobesPage.tsx` + `GlobeArt.tsx` (❄️ Snow globes under More, pinnable; tap, drag, phone shake; Enter/Space; reduced motion still; "Shake by tilting" only on touch screens that ask); shelf globe `ShelfGlobe.tsx` (3 meshes, keep-clear spot, tap opens the page); globe room `GlobeRoom.tsx` + `globeRoomModel.ts` (merged lit/glass/glow meshes plus wall, the zoomed globe drawn separately: 8 draw calls at most; detail per shelf to stay within 20,000 triangles). Dev demo: `?demo=1&view=globes&globes=demo` adds two made-up past globe years (`src/lib/snowGlobesDemo.ts`, dev server only; `?globes=off` removes them). Checks: `pnpm exec vitest run --exclude ".claude/**"`: Test Files 580 passed | 2 skipped (582), Tests 6910 passed | 23 skipped (6933); new: snowGlobes.test.ts 11, globeModel.test.ts 4 (shelf globe ≤ 3 draw calls and ≤ 1,500 triangles full in every season; room ≤ 20,000 triangles for 1, 3, 8 and 15 years), GlobesPage.test.tsx 2. `pnpm run build`: built, exit 0, no demo code in dist. `pnpm exec harness check`: ✓ tasks 187, index in step; ✓ decisions 131, 5 overrules valid; ✓ engineers 2; ✓ generated files current. Local smoke (Playwright, dev server on demo data, 390 px and 1280 px): page shows "14 of 60 days of snow", room shows 3 years on separate shelves with labels, zoom and Escape return focus to the globe's button and then to **Open the globe room**. Note for the designer: in December on an upright phone with the mug on top of the case, the top is full (wreath, little tree, mug, vase, lemon tree), so the shelf globe is left out there as the design allows.
- Remaining: UX review and tester (screenshots, renderer.info numbers, readability); Hanna tries it locally; pull request after her yes; Hanna confirms her own winter globe after the merge.
