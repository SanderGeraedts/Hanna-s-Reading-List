---
id: T-0144
title: "Make the bookshelf a cosy book room: a weather window, a lilac mug, favourite covers in frames and a fireplace"
description: "Four more cosy extras in 🎨 (D-0111): a window with the real weather in the town she types (Open-Meteo, keyless, falls back to the app's day/night), a steaming lilac mug by her current book, up to three top-rated covers framed on the wall, and a fireplace lit on autumn/winter evenings or when it's cold; a still glow with no light on a phone."
status: Done
size: full
depends_on: []
decisions: [D-0111, D-0045, D-0022, D-0035, D-0002, D-0003, D-0077, G-0019, G-0026, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna's brief of 28–29 November 2026: make the 3D bookshelf room feel like a cosy book room.
Four new cosy extras, each with its own switch among the cosy extras in the 🎨 room panel, kept
on this device like the other room settings. The rules are in D-0111; the pattern and the phone
budget come from D-0045.

1. **Weather window** above the bookcase with the real weather in her town: rain on the glass,
   snow, sun, clouds, stars at night. She types her town once in 🎨 (never the phone's
   location). Until she does, or when the weather can't be fetched, it shows the app's own
   day/night. Weather from Open-Meteo (free, no key), through a server function. On at the
   start, showing day/night until she types a town (Hanna's correction, 29 November).
2. **Steaming mug** next to her current book, all day: pastel lilac with a small white heart,
   colour changeable in 🎨. Tea by day, hot chocolate on winter evenings, steam in the evening.
   On at the start.
3. **Favourite covers in frames** on the wall: up to three of her top-rated books, changing once
   a day. On at the start.
4. **Fireplace** lit on September–February evenings, or when the weather window says it's below
   8 °C. A still glow and no extra light on a phone. On at the start.

The town is saved per device, like the other room settings: on a second device she types it
once more. Say so in 🎨 next to the field.

# Done when

1. `pnpm exec vitest run src/lib src/server` passes, with tests a reader can find by name for:
   - **room:** a saved room without the new fields loads with weather window, mug, frames and
     fireplace on, no town, mug colour lilac; *Reset* gives the same.
   - **weather codes:** Open-Meteo weather codes map to clear / cloudy / rain / snow / fog
     (thunderstorm → rain; drizzle → rain; snow showers → snow), with day or night.
   - **window fallback:** no town → the app's own day/night; weather older than 3 hours →
     day/night; a failed fetch → day/night.
   - **fireplace:** 20 November 20:00 → lit; 20 July 20:00 → unlit; 20 July 14:00 with window
     on, a town and 5 °C → lit; the same with the window off → unlit; 20 January 10:00, 12 °C →
     unlit; 07:00 counts as day.
   - **mug:** 15 January 20:00 → hot chocolate, steaming; 15 January 10:00 → tea, no steam;
     15 July 20:00 → tea, steaming; the current book is the most recently started book she is
     reading (a sleep read only when nothing else is open); no current book → the fallback spot.
   - **frames:** five books rated 5, 4½, 4½, 4, 3 → three frames from the 4½–5 books; two books
     rated 4½ and 4 → two frames; no rated books → none; the same date gives the same picks and
     different dates over a month give more than one set.
   - **weather server function** (with `fetch` mocked): the geocoding URL is on
     `geocoding-api.open-meteo.com` and the forecast on `api.open-meteo.com`, neither carries a
     key; several matches come back as a list to pick from; a timeout, a 500 or odd JSON returns
     `null` without throwing.
2. A component test shows the 🎨 panel with the four new switches among the cosy extras, the town
   field (typing a town, picking a match, it is saved in the room in `localStorage`), and the mug
   colours with lilac chosen at the start.
3. `git grep -n geolocation -- src` prints nothing.
4. `pnpm run measure:shelf` at 390 × 844 with 150 and 400 books, the four new extras on against
   off (night, a town, rain): at most +6 draw calls, +0.3 MB geometry, covers at most 3 and
   200 KB together, no new light on a phone, 0 draw calls behind the Dashboard. Both numbers in
   *Test*.
5. `pnpm test` and `pnpm run build` pass; `pnpm exec harness check` passes.
6. **Hanna confirms** on her local run (and her phone): the window shows her town's weather after
   she types it, the lilac mug steams in the evening next to her current book, her favourite
   covers hang in frames, and the fire burns in the evening; each switch turns its extra off.
7. **The design holds** (UX, checked on screenshots with the clock and the weather pinned, demo
   data only):
   - at 390 × 844 with a fresh room, the weather window shows above the case on first load,
     uncovered by the header, with a clear sky at 13:00 and stars at 21:00 and no town; with
     T-0138's stack on (combined version), window and stack don't overlap and both show without
     scrolling;
   - with a town and rain at 21:00 on a computer-sized screen: rain on the glass, three framed
     covers above the chair, the lilac mug with its white heart steaming next to the current
     book, the fire lit and the room warmer on the right; on a phone-sized screen the same as
     still pictures (one frame, the fire as the amber glow at the lower right);
   - in 🎨 the four switches read *Weather window*, *Mug*, *Framed favourites*, *Fireplace*; each
     town-field state shows the words in *Design*; *Only on this device.* stands next to the
     field; the swatches have names; everything is reachable with Tab;
   - each switch off removes its piece and nothing else; turning the window off keeps the town.
   - (UX review) with *Mug* on there is one mug in the room, not also the old *Mug of tea*
     decoration; the mug is never hidden behind a decoration (koala, creature, cat); its steam
     can be seen at 21:00 on a 1280 × 800 screen; by day the curtains read lilac and the window
     frame cream.

# Notes

- Decisions: D-0111 (this feature), D-0045 (cosy extras pattern, the clock in one place, the
  phone budget, nothing animates on a phone), D-0022 (the room is kept on the device), D-0035
  (the shelf's measured budget), D-0002 (no change to `Book`), G-0019 (local runs use demo data;
  the weather call is not the real backend and is fine locally).
- **Outside service, guardrails group 1:** Open-Meteo, keyless. The pull request names it
  (forecast `api.open-meteo.com`, geocoding `geocoding-api.open-meteo.com`). Server function in
  `src/server/weather.ts` like `src/server/openLibrary.ts`. No question for Sander: no key, no
  cost, nothing on his server, nothing in `deploy/nas/` or `shelf.ts`.
- Code to read: `src/lib/room.ts` (`Room`, `ROOM_EXTRAS`, `cleanRoom`, `DEFAULT_ROOM`),
  `src/components/BookshelfScene.tsx` (the floor group of the cosy extras), the 🎨 panel,
  `scripts/measure-shelf.mjs`, the cover route `src/routes/api/cover.$kind.$value.ts`.
- **Other room work on local branches**, not on `main` yet: **T-0140**
  (`T-0140-readable-evening-shelf`: brighter evening light, a night-only amber glow layer, deeper
  amber fairy lights) and **T-0138** (`T-0138-shelf-nudges`: a reading stack on top of the
  bookcase, a glow, see-through gaps). This task branches from `main` without them. The combined
  version merges all branches: the mug must then stand by the current book wherever T-0138 puts
  it, the fire's glow must sit with T-0140's amber layer, and the measurement is repeated with
  all three together.
- Standing rule for this round: everything local (commit locally, no push, no pull request).

# Design

Written 2026-11-29 by the UX designer, before the build. Looked at: the shelf on an upright phone
(390 × 844) in T-0138's spot sketch (`T-0138-screens/spot-proposal-390.jpg`, on that branch), the
reading corner and plant in `RoomExtras.tsx` (the corner left of the case and hidden on an upright
phone since T-0120; the plant and seasonal pieces right of it), the 🎨 panel's *Your room* group,
and T-0140's night glow layer (its *Design* reviews).

**Correction from Hanna, through the lead (29 November 2026):** "on, except the weather until I
type my town". So the **weather window is on from the start** and shows the app's own day/night
until she types a town, then her town's real weather. D-0111 is fixed in place to say so, and
*Goal* 1 and *Done when* 1 (room) follow it.

**Colours:** the 3D pieces use her pastels, lilac first. The 🎨 panel keeps the app's own look
(white pills, gold for what is chosen, dark text): no pastel text anywhere, so everything reads.

## Where things stand

| | Computer, tablet, phone held sideways | Upright phone |
|---|---|---|
| Weather window | On the wall **above the bookcase, right of the middle**, its sill a hand above the crown | The same place |
| Now-reading stack (T-0138, once combined) | On top of the case, in the middle | The same |
| Framed favourites | Up to **three** in a row on the wall **left of the case, above the reading chair** | **One** frame (the first of the day's picks) on the wall **above the case, left of the middle**, the window's twin in size |
| Mug | Next to her current book (below) | The same |
| Fireplace | On the floor against the wall **right of the case**, away from the reading corner; the plant keeps its place in front of the fireplace's outer side and never covers the opening | Not in frame (like the reading corner); when lit, its warmth shows as a **still amber glow** at the lower right of the room |

- **Seeing the window on an upright phone.** Today the crown sits right under the header with no
  wall above it in view. While the window or the single frame shows, the camera leaves room above
  the case for them, **the same way and within the same limit as T-0138's stack**: an upward
  offset of at most the window's height, nothing else about the camera changes. Combined with
  T-0138 it is one offset for all of them, not added up. Window, frame and stack never overlap
  (frame left, stack middle, window right). With all three off, the top of the room is as today.
  *This extends T-0138's camera rule (D-0106 §6, on that branch) from "the stack" to "the stack,
  the window or the frame"; for the architect to record when the branches are combined.*
- Nothing covers a book, the header or the round buttons on the right.

## Weather window

A small upright window, about as tall as T-0138's four-book stack and two-thirds as wide: a
**cream-white wooden frame** (`#f5efe6`) with a cross bar, a narrow sill, and **lilac curtains**
(`#c9b1ea`) tied back at both sides. The glass shows the weather:

| Weather | By day | At night |
|---|---|---|
| Clear (also the fallback) | Soft sky blue, paler at the bottom (`#bfe0f5` → `#e8f4fb`), a pale butter-yellow sun (`#ffe9a8`) in the top corner | Deep lilac-navy (`#2b2550`), a few small white stars and a thin crescent moon |
| Cloudy | Pale grey-lilac sky (`#d9d4e3`) with two soft white clouds | Dark (`#3a3550`) with grey clouds, no stars |
| Rain (also drizzle, storms) | Grey-blue sky (`#a9b4c6`), drops and **streaks running down the glass** | Dark sky, the streaks catching a little light |
| Snow | Pale (`#e6e9f0`), white flakes, a little snow on the outer sill | Dark sky, white flakes |
| Fog | Milky pale glass (`#e9e6ee`) | The same, greyer |

- **Movement:** on a computer the rain runs and the snow falls, slowly. On a phone, and on any
  screen that asks for reduced motion, the glass is a **still picture** of the same weather.
- **Night:** the glass stays cool (blue, navy) while T-0140's amber glow warms the room around it;
  that contrast is the cosy look. The window adds no light.
- **No town yet, loading, offline, weather older than 3 hours, any failure:** the app's clock,
  clear by day, stars at night. No spinner, no error on the shelf.

## Mug

- A round mug, about a quarter of a book's height, with a handle and a **small white heart** on
  the side facing her. Default **lilac** (`#c9b1ea`); others in 🎨: **pink** (`#f6c1d1`), **mint**
  (`#bfe8d4`), **sky** (`#bcd9f2`), **peach** (`#ffd3b0`), **cream** (`#f5ecd9`).
- **Inside:** tea (warm amber-brown) by day; **hot chocolate** (dark brown, one tiny pink
  marshmallow) on winter evenings (December–February, 19:00–07:00).
- **Steam:** two or three soft white wisps in the evening (19:00–07:00), none by day; moving on a
  computer, still on a phone.
- **Where:** on her current book's shelf, in the free space at the end of that row closest to the
  book. If the row has no free space, at the front edge of the board just beside the book, low
  enough to cover only the bottom of a spine, never a title. Combined with T-0138, when her current
  book is in the stack, the mug stands **on top of the case beside the stack**, on the side away
  from the window. No current book: by the reading chair, or without it at the end of the top
  shelf's free space.
- Scenery: tapping it does nothing; tapping the book behind it still opens the book.

## Framed favourites

- Small upright frames in **soft gold** (near the app's accent) with a cream mount, each showing one
  cover, hanging a degree or two crooked, like pictures at home.
- Three on a wide screen, one on an upright phone. Fewer favourites, fewer frames; none, no frames.
- A cover that can't load shows the cream mount only, never a broken picture. Tapping does nothing.

## Fireplace

- A small fireplace of **pale cream stone** (`#efe6dc`) with a wooden mantel in her chosen wood,
  logs inside, nothing on the mantel.
- **Lit:** orange-gold flames; on a computer they flicker and may add one small warm light; **on a
  phone a still glowing fire, no light**. **Unlit:** the logs and a dark opening.
- **With T-0140's night glow:** when the fire is lit, a soft amber warmth (around `#ffb070`) is
  added at the lower right of the room, in the same glow layer over the 3D room that T-0140 adds at
  night (no light, no draw call, spines keep their colours). At night it joins T-0140's corner glow,
  so the right side is a little warmer; on a cold day it is the only glow, and weaker. On an upright
  phone this glow is how she sees the fire is lit. Until T-0140 is combined, the developer adds only
  the fire's part of that layer.

## In 🎨, *Your room*

Four new switches after the existing four, in this order and with these words. A setting under a
switch shows only while it is on, so the panel stays short and *Decorations* stays reachable.

```
Your room
[x] Reading corner
[x] Day & night
[x] Growing plant
[x] Seasonal decorations
[x] Weather window
      Your town  [ e.g. Utrecht        ] [Find]
      Only on this device.
[x] Mug
      Mug colour  (o)(o)(o)(o)(o)(o)     round swatches, lilac chosen
[x] Framed favourites
[x] Fireplace
```

**Town field, state by state** (the status line is a polite live region):

| State | What she sees |
|---|---|
| No town yet | Field labelled *Your town*, placeholder *e.g. Utrecht*, button *Find*, and *Only on this device.* |
| Looking | *Find* disabled; the line reads *Looking…* |
| One match | Chosen at once (see *Town chosen*) |
| Several matches | Up to 5 buttons under the field, each *Town, Region, Country*; focus moves to the first; choosing one saves it |
| No match | *No town found. Check the spelling?* Her text stays in the field |
| Can't reach the service | *Can't get the weather now. Showing day and night.* Her town is kept |
| Town chosen | *Utrecht, Netherlands · Rain, 6 °C* and a small *Change* button, then *Only on this device.* Without fresh weather: *Utrecht, Netherlands · Showing day and night*. *Change* brings the field back with the town in it |
| Long town name | Cut with "…" on one line; the full name is in the accessible name |

Weather words: *Clear*, *Cloudy*, *Rain*, *Snow*, *Fog*; whole °C. Turning the window off keeps the
town.

**Mug colour:** six round swatches, 32 px with a 44 px tap area, the chosen one with the app's gold
ring; each a button with `aria-pressed` and a name (*Lilac*, *Pink*, *Mint*, *Sky*, *Peach*,
*Cream*), in a group labelled *Mug colour*.

**Keyboard and screen reader:** everything in reading order with Tab; the switches are checkboxes
like the others; Enter in the town field is *Find*; Escape in the results returns to the field. The
3D pieces are scenery without names; the town line tells in words what the window shows.

**Reset** turns all four on, forgets the town and sets the mug to lilac.

## Review after the build

Reviewed 2026-11-29 by the UX designer on demo data only, clock pinned: the developer's four shots
(390 × 844 and 1280 × 800, 13:00 without a town and 21:00 with a demo town and rain) and five of my
own from a local run on demo books (no `POCKETBASE_URL`; server stopped afterwards): upright phone at
21:00 without a town, computer at 13:00 with snow at −2 °C, computer at 21:00 with *Mug* off, and the
🎨 panel on a phone (town chosen, long name) and on a computer (no town).

**Matches the design**

- **Window, upright phone:** on first load above the case, right of the middle, uncovered by the
  header; clear sky with a pale sun at 13:00, a crescent moon and stars at 21:00 without a town;
  dark clouds and rain streaks at 21:00 with the demo town. The camera lift shows window and frame
  without scrolling; nothing covers a book or the round buttons.
- **Window, computer:** right of the middle on the crown; sun by day, rain streaks at night, pale
  snowy glass at −2 °C. Cool glass against the warm room at night, as designed.
- **Frames:** three soft-gold frames with a cream mount above the reading chair on a computer, each a
  little crooked; one frame left of the middle on a phone, the window's twin.
- **Fireplace:** cream stone, logs; unlit at 13:00, lit at 21:00 and lit at 13:00 when it is −2 °C;
  the right of the room warmer when lit. On the phone the glow is there (lower right measured warmer
  than lower left at 21:00: 172,130,102 against 133,94,76); faint, but enough for now.
- **🎨 panel:** the four switches read *Weather window*, *Mug*, *Framed favourites*, *Fireplace*, in
  that order after the existing four; *Your town* with *e.g. Utrecht* and *Find*; *Only on this
  device.* under it; a chosen town shows the line and *Change*; a long name is cut with "…" on one
  line (full line in its accessible name); six named swatches with the gold ring on lilac. The words
  for *Looking…*, *No town found. Check the spelling?*, *Can't get the weather now. Showing day and
  night.* and *Showing day and night* are in the code and the component test. The panel keeps its
  existing dark look (my design wrongly called it white pills; the build is right to follow it).
- **Switches:** *Mug* off removes only the mug.

**Differs, must be fixed before the task passes**

1. **Two mugs.** The old *Mug of tea* decoration stands at the end of the bottom row next to the new
   mug, and it steams at 13:00, against "steam only in the evening". Decision (developer's question):
   **while *Mug* is on, the old *Mug of tea* is not drawn**, and in *Decorations* its line reads
   *Mug of tea (hidden while Mug is on)*. Turning *Mug* off brings it back. Her decoration choice is
   kept, nothing is deleted.
2. **The mug gets hidden or pushed off its spot by decorations.** With no current book it stands at
   the end of the top shelf right behind the koala (phone and computer: invisible). With a current
   book in the bottom row it was put in front of a spine, because the old mug took the row's free
   space. The mug's spot must skip the space a decoration takes; when the only free space is taken,
   use the front-edge spot beside the book (computer) or the next free space.
3. **Steam can't be seen.** At 21:00 on 1280 × 800 there is no visible steam above the mug (the
   white wisps vanish against a cream spine). The steam must read at that size: larger or more
   opaque wisps, still soft and white.
4. **Lilac reads as dusty rose.** By day the curtains render about `rgb(179,140,152)` (dusty rose)
   and the window frame about `rgb(203,181,156)` (tan), not lilac `#c9b1ea` and cream `#f5efe6`; at
   night they go maroon and brown. By day on a phone they must read lilac and cream (the warm room
   light shifts them; how to correct is the developer's choice). At night, dimmer is fine until
   T-0140's brighter evening is combined; check again then.

**Differs, fine to leave**

- On a computer the window sits directly on the crown, not a hand above it; it reads well.
- On a computer the plant's leaves overlap the left edge of the fireplace opening; the flames stay
  visible. Nudge the plant right if it is cheap.
- The phone's fire glow is faint; judge it again in the combined version with T-0140's amber layer.

**Verdict:** back to the developer for 1–4.

# Test

Developer's run, 2026-11-29 (the tester runs it again independently):

- **Done when 1:** `pnpm exec vitest run src/lib src/server` → 154 files passed (2 skipped), 2016 tests
  passed. Named tests: `src/lib/room.test.ts` (*room: …*), `src/lib/weather.test.ts` (*weather
  codes*, *window fallback*), `src/lib/cosyRoom.test.ts` (*fireplace*, *mug*, *frames*),
  `src/server/weather.test.ts` (*weather server function: …*, `fetch` mocked).
- **Done when 2:** `src/components/RoomPanel.cosy.test.tsx` (four switches, town field states,
  picking a match saved in `localStorage`, mug colours with lilac chosen, Escape, Reset): passes.
- **Done when 3:** `git grep -n geolocation -- src` printed nothing (exit 1).
- **Done when 4:** `pnpm run measure:shelf --views=phone --books=150,400 --detailed=on --cosy=on,off
  --clock=21` (390 × 844, night, demo town with seeded rain, every 10th book rated 5 with a painted
  demo cover in both runs):

  | books | cosy | draws/frame | geometry MB | picture MB | behind Dashboard |
  |---|---|---|---|---|---|
  | 150 | off | 94 | 0.812 | 13.61 | 0 |
  | 150 | on | 69 | 0.680 | 9.59 | 0 |
  | 400 | off | 94 | 0.877 | 13.89 | 0 |
  | 400 | on | 69 | 0.745 | 9.98 | 0 |

  On is *lower* than off: the camera lifts by the window's height (with its sill gap) to show the
  window and the frame above the case, so fewer spines are in view at the top of the scroll. The
  new pieces themselves are 6 meshes on an upright phone (window: frame + glass; one frame: frame
  + cover; mug + steam); the fireplace is not drawn there (only the CSS glow). One cover in the
  frame on a phone, drawn at most 128 px tall (85 × 128 × 4 ≈ 44 KB; three on a computer ≈ 131 KB).
  No light is added on a phone (the fire's point light only when not `lite`); nothing animates
  with `lite` or reduced motion. 0 draws behind the Dashboard.
- **Done when 5:** `pnpm test` → 239 files passed (2 skipped), 2994 tests passed; `pnpm run build`
  passes; `pnpm exec harness check`: see the Log.

# Log

- 2026-11-29 architect: wrote the task from Hanna's agreed brief and recorded D-0111 (Open-Meteo
  keyless weather through a server function, guardrails group 1, no question for Sander; town
  per device; weather window off at the start, the other three on; own budget on top of
  D-0045). Size full; to the UX designer.
- 2026-11-29 ux-designer: designed. Weather window on from the start and above the case (seen on
  an upright phone), per Hanna's correction; D-0111 fixed in place. For the architect: the room
  above the case on an upright phone extends T-0138's stack offset (D-0106 §6) to the window and
  the single frame; record it when the branches are combined. To the developer.
- 2026-11-29 developer: built the four cosy extras. `Room` gains weatherWindow, weatherTown, mug,
  mugColour, frames, fireplace (`cleanRoom` defaults, Reset); `src/lib/weather.ts` (codes, window
  fallback), `src/lib/cosyRoom.ts` (fire, mug, current book, mug spot, daily favourites);
  `src/server/weather.ts` (Open-Meteo geocoding + forecast, keyless, 6 s timeout, `null` on any
  failure); `useWeather` (asks on open and at most every 30 min, last answer kept on the device);
  🎨 town field and mug swatches; `CosyExtras.tsx` (vertex-coloured merged pieces, covers ≤128 px);
  the phone camera lifts by the window's height for window/frame; the lit fire's glow is a CSS
  layer over the room; `measure-shelf` gains `--cosy`. Check: vitest src/lib src/server 2016
  passed; `pnpm test` 2994 passed; build passes; geolocation grep empty; measure in *Test*;
  `harness check` passes. For the architect: the existing shelf decoration "Mug of tea" still
  stands on a shelf beside the new mug; D-0106 §6's camera lift now covers window and frame too.
  Remaining: UX review on screenshots, the tester, and Hanna's check on her local run and phone.
- 2026-11-29 ux-designer: reviewed: back to the developer. Window, frames, fireplace, panel words
  and switches match; to fix: the old *Mug of tea* hides while *Mug* is on (decided, with its line
  *Mug of tea (hidden while Mug is on)*), the mug never behind a decoration, steam visible at
  21:00 on a computer, curtains lilac and frame cream by day.
- 2026-11-29 developer: fixed the review's 1–4. (1) while *Mug* is on the old *Mug of tea* is not
  drawn (`drawnDecor`); its line reads *Mug of tea (hidden while Mug is on)*, her tick kept, back
  when *Mug* is off. (2) the mug's spot skips every decoration's footprint plus 5 cm and every
  book, in the book's row else the nearest row with room; with no room on any shelf it stands on
  top of the case in the middle (on a computer with no current book: the chair's arm); tested over
  every book of 150 at phone and computer size. (3) steam: larger wisps, unlit, opacity 0.8, seen
  at 21:00 on 1280 × 800. (4) window frame and curtains drawn unlit in `#f5efe6`/`#c9b1ea` by day,
  dimmed with the room at night. Plant left as is. Check: vitest src/lib src/server + affected
  components 2055 passed; `pnpm test` 3002 passed; build passes; `harness check` passes. Lesson
  added. Back to the UX designer.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
