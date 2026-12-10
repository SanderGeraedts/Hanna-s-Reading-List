---
id: T-0155
title: "Her dog part 2: reading walks along real routes, the map, postcards, toys found on walks, route badges and one dashboard line"
description: "She picks her first route on the first day (Dutch coast, Camino de Santiago, West Highland Way or past her books' countries); a usual reading day walks about 8 km at her friendship pace, sleep reads never count, Storytel by estimate; the walk is drawn on the world map; towns send app-drawn postcards into an album; finished routes give their badge, a trick and a scarf; one small line in Reading today."
status: Done
size: full
depends_on: [T-0154]
decisions: [D-0123, D-0120, D-0122, D-0121, D-0116, D-0110, D-0093, D-0109, D-0112, D-0002, G-0019, G-0026, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Part 2 of 2 of "Your dog and reading walks" (Hanna, 28-29 November 2026), on top of T-0154's
dog, panel, friendship and `dog` key. **Never write the dog's real name anywhere**; tests use
made-up names, and the app shows the name she typed.

1. **Routes** (D-0123 §1): one data module with the four routes (Dutch coast about 500 km,
   Camino Francés about 800 km, West Highland Way about 150 km, past her books' countries), each
   with a letter, real towns in order with kilometres from the start, and its own badge. The UX
   designer may add at most two more real routes.
2. **First day** (D-0123 §2): no default; her panel asks her to pick a route the first time;
   after a finish, "Where next?"; the book-countries route's countries are fixed when picked
   (`b`).
3. **Kilometres** (D-0123 §3): 8 km × clamp(pages that day ÷ her usual reading day, 0.5, 1.5) ×
   the friendship pace from T-0154; darts pages and the usual reading day of
   `src/lib/darts/pages.ts` (no sleep reads, Storytel and listen-only by estimate, kept days
   give nothing); past days settled into `w` through `s`, today live.
4. **The map** (D-0123 §4): the route as a lilac line on the existing world map, a small dog
   marker where she is, walked part solid and the rest dotted, in her panel.
5. **Postcards and toys** (D-0123 §5): an app-drawn postcard per town reached, shown once and
   kept in an album in her panel (worked out, not saved one by one); a toy now and then (at most
   one a week), kept in `y` and lying in the book room.
6. **Finishing a route** (D-0123 §6): a small party in her panel, the route's badge in
   `src/lib/badges.ts`, a new trick (D-0122 §5), a pastel scarf in the room that day.
7. **One dashboard line** (D-0123 §7) inside Reading today: "🐾 <name>: 312 of 800 km · next:
   <town>", or "🐾 Pick your first walk"; tapping opens her panel. Nothing else new on the
   dashboard.

# Done when

1. `pnpm test` passes, with new tests next to the code proving at least:
   - every route's towns run in order with growing kilometres and the route's total is within
     10 % of its stated length (500, 800, 150 km); the book-countries route has at most 16 stops,
     starts from the Netherlands and does not change when a book is added after it was picked;
   - kilometres: a usual reading day at level 1 walks 8.0 km; half or less of her usual day walks
     4.0 km, one and a half times or more 12.0 km; Best friend multiplies by 1.45; a day of only
     sleep reads or only kept days walks 0; a Storytel day counts by its estimate;
   - settling: days after `s` up to yesterday are added to `w` once (running it twice changes
     nothing), today is never settled, and changing a past book's pages after settling doesn't
     change `w`;
   - no route walks before she picks one; a route starts on the day it is picked; the finish
     moves its letter into `f`, gives its badge once (walking it again gives no second badge)
     and one trick per finished route;
   - postcards: one per town reached, in order, the same on two runs, none for towns not yet
     reached; toys: at most one a week, the same on two runs, at most 16 kept;
   - the dashboard line: the "pick" text before a route, else kilometres and the next town, and
     the next town is the finish town on the last stretch.
2. `pnpm run build` passes and `pnpm exec harness check` passes.
3. `git grep -n -i` for the dog's real name (the lead has it; it is not written here) finds
   nothing in the branch.
4. The UX designer's review after the build confirms, on the local app with demo data at 375 px
   and 1280 px: the route picker on the first visit (no route chosen for her); the map with the
   lilac line and the dog marker; a postcard shown once and then in the album; the finish party
   with badge, trick and scarf; exactly one new line in Reading today that opens her panel, and
   nothing else new on the dashboard; a 20-character name never makes the dashboard scroll
   sideways at 320 px; pastel text passes the contrast test.
5. Hanna confirms on her local test that she has picked her first route and the walk feels right
   (this keeps the task Doing with a `Remaining:` line until she does).
6. (UX designer) Before a pick, Walks is at the top of her panel with "Where shall we walk?", four
   cards, none selected, and Start this walk inactive until she taps one; nothing is saved by a
   tap alone; the books' countries card is muted when no book is set outside the Netherlands.
7. (UX designer) The dashboard line has the four texts of *Design* §5 in their states, opens her
   panel (or *Meet your dog*), and wraps between whole bits at 320 px.
8. (UX designer) With the country shapes blocked, the walk shows as the straight line with town
   dots and the marker, and nothing else breaks.
9. (UX designer) A postcard shows once with "A postcard from <town>!", the envelope by the basket
   goes away once seen, and the album groups cards by route in the order reached.

# Notes

- Builds on T-0154 (the dog, her panel, friendship, the pace factor and the `dog` key with every
  walk key already cleaned). Nothing new is saved beyond D-0120's keys; no change to
  `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, the save parts of `src/lib/library.ts` or
  `deploy/nas/`.
- Code to read: `src/lib/darts/pages.ts` (`dartsPagesByDay`, `usualReadingDay`),
  `src/lib/worldPath.ts` and `BooksWorldMap` in `src/components/PictureBlocks.tsx` (the map and her books'
  countries), `src/lib/setIn.ts` / `src/lib/places.ts` (where a book is set),
  `src/lib/badges.ts`, `src/components/ReadingTodayCard.tsx` (the dashboard line, like darts'
  line from T-0150), `src/lib/keptDays.ts` (kept days give no kilometres).
- Earlier tasks: T-0154 (part 1), T-0150 (darts pages and the one-line pattern in Reading
  today), T-0141 (the calmer dashboard).
- Town lists and distances are public geography; no outside service is called (the map and
  postcards are drawn by the app).
- Hanna's standing rules: work stays local until she says; keep usage low (no Fable in this
  part); phone budget rules.
- No question for the Engineer.

# Design

Written 2026-11-29 by the UX designer, before the build, on top of T-0154's *Design* (her panel
*<name> and you*, the portrait drawing, the trick names, the care tiles). Looked at: the books'
world map (`BooksWorldMapCard` in `PictureBlocks.tsx`, which loads its country shapes and can
fail), Reading today and darts' one line (`ReadingTodayCard.tsx`, `DartsLine.tsx`, including
T-0151's fix that the line wraps between whole bits at 360 px), the pastel tokens (D-0112). The
dog's name is `<name>`; words in English; nothing asks in a pop-up (D-0013).

**Routes:** the four of D-0123, no extra ones. Four fit on a phone without scrolling; more can come
in a later task once she has finished one.

## 1. Walks in her panel

A new section **Walks** in *<name> and you*, between *Tricks* and *Her look*. As long as no route is
picked, Walks moves to the top of the panel, right under the head, so it is the first thing she
sees.

### Picking a route (no default)

- Heading **"Where shall we walk?"**, then four cards in one column (two columns on a computer).
  Each card: a tiny lilac sketch of the route's line, the name in bold, the length, one line:
  - **Dutch coast** · 500 km · "Cadzand to Den Helder and the Wadden, along the sea"
  - **Camino de Santiago** · 800 km · "Saint-Jean to Santiago, over the mountains"
  - **West Highland Way** · 150 km · "Milngavie to Fort William, lochs and hills"
  - **Past your books' countries** · about N km · "From home through the N countries your books
    are set in" (N worked out now; at most 16). With no country besides the Netherlands yet the
    card is muted: "Add where a book is set to walk this one."
- A tap selects a card (lilac outline, `aria-pressed`); nothing is saved yet. Under the cards
  **Start this walk** (gold), active once a card is selected.
- After Start: the section shows the walk (below) with one line on top for that day: **"Off we go!
  First stop: <town>, <n> km."** She trots once round her basket in the room.
- A route can't be changed half-way (that would lose the kilometres); the picker comes back only
  after a finish.
- The book-countries route shows its stops in the card's sketch as country codes in order once
  picked; adding books later changes nothing (`b`).

### The walk

1. **The map** (the existing world map, zoomed to the route with some margin), about 200 px high on
   a phone, 260 px on a computer, the card's full width:
   - the route as a **lilac line** (`--pastel-lilac`, darkened for contrast on the light map): the
     walked part solid (3 px), the rest dotted (2 px);
   - each town a small dot: reached towns filled lilac, the rest cream with a lilac ring; the start,
     the finish and the next town carry their names;
   - **the dog marker**: a small round badge (about 24 px) with her portrait's head (white-gold,
     lilac collar) where she is now, kilometres included today;
   - a tap on a town dot shows a small label: "<town> · km 285", and for a reached town "Postcard ›"
     (opens it in the album).
2. Under the map, in this order:
   - **"312 of 800 km"** (bold) and a soft lilac bar;
   - **"Next: <town> in 12 km"**; on the last stretch the next town is the finish town;
   - today, muted: **"Today: +6.4 km so far"** on a reading day; **"Today's walk starts with your
     first pages"** otherwise (also on a day of only sleep reads or kept days); on a rainy reading
     day **"Today: +6.4 km in the rain. Muddy paws!"** (the Bath tile of T-0154 then shows).
   Kilometres on the line and bar are whole numbers; today's are in tenths.
3. **A new postcard** (§2) shows here, above the map, the first time she opens the panel after
   reaching a town.

## 2. Postcards

- **What one looks like:** a landscape card (3:2) drawn by the app: a pastel scene for the route
  (Dutch coast: dunes, sea and a lighthouse in baby blue and butter; Camino: golden hills, a yellow
  arrow and a scallop shell in peach and butter; West Highland Way: a loch and heather hills in
  mint and lilac; past her books' countries: the country's outline in a pastel with a small open
  book), the **town's name** large in the app's heading font, **her dog** sitting in front (the
  portrait drawing, her colours), a stamp in the corner with the route's emblem and a postmark
  with the day she reached it.
- **Shown once:** "**A postcard from <town>!**" with the card and a small **Put in album** button;
  after that it lives in the album. On the device where she has seen it, it doesn't show again
  (kept on the device, like the room settings; nothing saved in her shelf). Reached several towns
  at once (days without opening the app): the newest shows, with "+2 more in your album".
- **In the room:** while a postcard waits unseen, a small lilac envelope lies by her basket; a tap
  on it opens her panel at the postcard.
- **The album:** a section **Postcards** under Walks: cards 2 across on a phone, 3 on a computer,
  grouped by route (route name as a small heading, its badge beside it once finished), in the order
  reached. A tap opens the card large, with ← → to go through them and × to close. Empty: "Every
  town you reach sends a postcard."

## 3. Toys found on walks

- At most one a week, on a reading day: a new toy lies by her basket with a small sparkle, and the
  Today part of her panel says **"She found a <toy> on the walk!"** that day.
- Toys (the app's list, pastel): squeaky duck (butter), rope toy (lilac and pink), plush bunny
  (pink), frisbee (baby blue), bone toy (peach), plush carrot (peach), knotted sock (mint), plush
  star (butter), squeaky hedgehog (peach), soft ball (lilac), plush fish (baby blue), little
  dragon (mint). The two starters (mint tennis ball, lilac rope) are always there.
- In the room the newest five found toys lie around (T-0154 §1; three on an upright phone), within
  the 8 draws; her panel's *Her look* gets a row **"Her toys"** with all of them as small icons.
  A tap on a toy in the room is fetch (T-0154).

## 4. Finishing a route

The first time she opens the panel after the finish (shown once, kept on the device):
- confetti (the app's own) in the panel, and in the room she dances on her hind legs;
- **"You walked the whole <route> together! 🎉"**;
- the badge chip with its name; **"She learned <trick>."** (T-0154 §5: Play dead, Peekaboo,
  Dance, Head tilt, in the order of finishing);
- **"She wears her new scarf today."**: a pastel scarf round her neck in the room that day only
  (Dutch coast baby blue, Camino butter, West Highland Way mint, books' countries pink);
- then the picker, **"Where next?"**, with the finished route marked "Walked ✓" and still
  pickable (its badge only once).
- **Badges** (in the badges collection): *Coast walker* (Dutch coast), *Pilgrim of Santiago*
  (Camino), *Highlander* (West Highland Way), *World walker* (past her books' countries). Each
  badge's line: "Walked the <route> with <name>."

## 5. The one dashboard line (inside Reading today)

- One button line, styled like the darts line, under the darts line (or under the streak line
  when there is no darts line). Nothing else new on the dashboard.
  - before she has met her dog: **"🐾 Meet your dog"**;
  - before a route: **"🐾 Pick your first walk"**;
  - after a finish, before the next pick: **"🐾 <name>: where next?"**;
  - walking: **"🐾 <name>: 312 of 800 km · next: Burgos"** (whole km, today included).
- A tap opens *<name> and you* (or *Meet your dog*) over the dashboard, in the same panel style.
- Screen reader: "<name> has walked 312 of 800 kilometres, next stop Burgos. Open <name> and you."
- **Narrow screens:** at 320 px the line wraps between whole bits ("🐾 <name>: 312 of 800 km" then
  "· next: Burgos"); a 20-character name or a long town ("Santiago de Compostela") wraps inside its
  bit only as a last resort; never cut, never sideways scrolling.

## 6. Other states

- **Map can't load** (the country shapes fail): in place of the map, a straight lilac line with the
  town dots in order and the dog marker on it, start and finish named; everything else as usual.
- **Loading:** the Walks section and the dashboard line wait until the shelf has loaded; no "Pick
  your first walk" flashes for a route already picked.
- **Offline:** nothing new; kilometres are worked out from her books, and a pick waits for the
  shelf's next save like any other change.
- **Reduce motion:** no confetti movement, the dance is a wag, the marker doesn't slide; postcards
  appear without a slide-in.
- **Keyboard:** route cards, Start this walk, town dots (Tab in route order, label as read above),
  Put in album, the album's cards and ← → all work with Tab and Enter; the postcard large view is a
  dialog with focus inside and Esc to close.
- **Contrast:** the line text and labels use the pastel pairs in `colours.test.ts`; the lilac on
  the map is the darker lilac where it carries meaning (walked part, reached towns).

## Review after the build (2026-11-29, UX designer)

Looked at on the local dev server (port 3351, no account server, demo books, a made-up name) at
1280×800, 390×844 and 320×700. For the later states I moved the saved walk on in the browser's own
storage (20 km and 140 km walked, settled through yesterday).

**Matches**
- First visit: Walks at the top of her panel, "Where shall we walk?", four cards, none chosen,
  **Start this walk** inactive until a tap; the books' countries card muted with "Add where a book
  is set to walk this one." (the demo books have no country).
- After Start: "Off we go! First stop: Drymen, 19 km.", "12 of 150 km", "Next: Drymen in 7 km",
  "Today: +12.0 km so far"; at Good pals today reads +14.4 km (the pace).
- Postcard: "A postcard from Balmaha!" with "+1 more in your album" and **Put in album**; the album
  groups by route; the cards are pastel, with the town's name, her portrait and a stamp.
- Finish: "You walked the whole West Highland Way together! 🎉", the 🏔️ Highlander chip, "She
  learned Play dead.", "She wears her new scarf today.", **Where next?**; in the room she dances.
- Dashboard: exactly one new line in Reading today: "🐾 Pick your first walk", "🐾 <name>: 12 of
  150 km · next: Drymen" (wraps between the two bits), "🐾 <name>: where next?"; it opens her panel
  over the dashboard. 320 px: no sideways scroll.

**Differences**
1. **Must fix: the map can't be read.** Zoomed to the West Highland Way the land shows as large dark
   wedges in nearly the card's own colour, with no recognisable Scotland or sea (the world shapes are
   too coarse for 150 km), and the dog marker covers the start town's name. Fix: never zoom closer
   than about 900 km across (Great Britain, the Low Countries or northern Spain in view), land in a
   light fill clearly apart from the sea (the books' world map's colours), and town labels placed
   so the marker never covers one (the label moves to the other side).
2. **Should fix: after Start this walk** the Walks section moves below Tricks, out of view; scroll the
   panel so "Off we go!" and the map are in view.
3. **To confirm:** the lilac envelope by the basket while a postcard waits was not visible in my 1280
   screenshot (only the level heart was); it must be visible in front of the basket.

**Accepted differences**
- The postmark shows the stop number ("2. stop"), not the day: the day isn't kept after settling.
- The scarf is her collar band in the route's pastel for the day, not a separate scarf (no Fable
  today); a real scarf can come with a later model change.
- **Where next?** is a button that opens the picker, instead of the picker shown at once.
- The found toys lie beside T-0154's three toys.

**Verdict:** back to the developer for 1 and 2 (and 3 if the envelope is hidden); then I look again.

## Second review after the build (2026-11-30, UX designer)

Looked at fresh on the local dev server (port 3010, no account server, 40 made-up books, a made-up
name) at e21433c, at 1280×800 and 390×844. I picked West Highland Way. For the postcard I moved
the saved walk on to 30 km in the browser's own storage.

**Matches (the send-back of 840ed44)**
- **Walks scrolls into view.** After **Start this walk** the panel scrolls so that "Walks", "Off we
  go! First stop: Drymen, 19 km." and the map are in view (1280).
- **The map can be read.** It now shows at least about 900 km across. Great Britain is a light grey
  land on a darker blue-grey sea (in the dark panel), clearly apart. "Fort William", "Milngavie" and
  the next town ("Drymen" / "Rowardennan") are placed so that the dog marker covers none of them.
  The lilac line runs from the start. About 200 px high on the phone, full card width. Under it:
  "0 of 150 km" / "30 of 150 km", "Next: Drymen in 19 km", and "Today's walk starts with your first
  pages".
- **The envelope lies in front of the basket.** With a postcard waiting, a lilac envelope lies in
  front of the basket's front rim, at 1280 and at 390. On the phone the 🐾 button gets its dot.

**Differences**
1. **Must fix: at 1280×800 the envelope is cut in half by the bottom of the screen** (it lies at
   y ≈ 785-800, only its upper half shows, about 35 px wide). It is the room's only sign of a
   postcard on a computer, so it must be seen whole. Move it up next to the basket, in front of the
   rim between the basket and the bowl (or leaning against the front rim). It must not go further
   back under her chin. Check: at 1280×800 and at 390 (at the floor) the whole envelope is in view
   and a tap on it opens her panel at the postcard.
2. **The basket next to the music corner:** see T-0154's second review. The music corner (T-0156) is
   not on this branch, and by its numbers its instrument stand would stand in the basket. That is
   fixed where the two branches meet.

**Verdict:** SEND BACK for 1 (small). Everything else from the first review is fixed.

## Third review after the build (2026-11-30, UX designer)

A quick look at the developer's screenshots of 2a0bc46 at 1280×800, 1280×900 and 390×844.

**Matches**
- **The envelope can be seen.** It is bigger and stands upright between the basket and the bowl,
  right of her nose, with its lilac flap clearly visible. At 1280×900 and on the phone (at the
  floor, beside the bowl) it shows whole. The developer checked that a tap opens her panel at the
  postcard.

**Differences (none blocking)**
- Follow-up, not a send-back: at 1280×800 the envelope's foot touches the bottom of the screen
  (the camera framing with the demo reading stack, see T-0154's third review). It is still clearly
  an envelope there, so it can go to Hanna now.

**Verdict:** PASS. To the tester.

# Test

Tested 2026-11-30 by the tester on the local branch T-0155-dog-walks at 2f6d38f. The full suite,
`tsc`, `harness check` and the three repeated runs of the new and affected tests are written in
T-0154's *Test* (the same branch):
- vitest: 326 files passed, 2 skipped (4,109 tests passed, 22 skipped);
- `tsc --noEmit`: no output, exit 0;
- `harness check`: all four lines ✓;
- the dog tests (routes, walks, DogWalks, envelope, dogPhone and the rest): 26 files, 227 tests,
  three runs, no flaky test.

For Done when 3, see T-0154: no hard-coded name in `src` or `docs`; checking the history is for the
lead.

**Tried to break it** (with a throwaway test file, deleted afterwards):
- Sleep reads: a day with a sleep read (half of 400 pages) and an ordinary book (a tenth of 400)
  counts 40 darts pages, from the ordinary book only. A day of only sleep reads walks 0. Passed.
- A long walk: a year away at 40 pages a day settles once and finishes the Camino (`f: "c"`, `r`
  gone, toys found `"hfli"`). A second settle changes nothing, and a new pick starts from 0 and
  passes `cleanDog` unchanged. Away since 2020: only the last 400 days count, and the West Highland
  Way finishes. Passed.
- The longest books' route (16 far countries): 16 stops and 1,800 km, well under the `w` cap. Passed.
- Empty shelf and no dog: see T-0154. Passed.

**On the local dev server** (`?demo=1`, no account server, a made-up name, a walk set to 30 km of the
West Highland Way through yesterday, so a postcard waits). The panel was opened with
`openPanel(null)`, the same call the envelope's tap makes (`onToy` in `DogInRoom.tsx`):

```
390 line 🐾 Pip: 42 of 150 km · next: Inversnaid
390 postcard box {"top":948.5,"bottom":965.5,"sheetTop":337.6,"sheetBottom":844,"inView":false}
390 scrollWidth 390
1280 postcard box {"top":511.8,"bottom":528.8,"sheetTop":32,"sheetBottom":592,"inView":true}
1280 scrollWidth 1280
```

**Failed: on a 390 px phone, tapping the envelope doesn't open her panel at the postcard.**
- Design §2 says "a tap on it opens her panel at the postcard". The second UX review's check asks for
  this at 1280×800 *and* at 390.
- At 1280 the side card is tall enough that "A postcard from …" is in view.
- On the phone the sheet (60 %, top at y 338) opens at its head. The mood, the heart, six care tiles
  and the trick chips fill it, and "A postcard from …" sits at y 949, about 105 px below the bottom
  of the screen. She has to scroll the sheet down to find it.
- The developer checked the tap only at 1280.

How to see it: run the dev server with `?demo=1`, put a met dog with `r: "h", w: 300, s: <yesterday>`
in the extras entry, set the window to 390×844, and tap the envelope (or the dashboard line, which
makes the same call). The postcard is not in view.

Cause: `onToy` calls `dog.openPanel(null)`, with nothing that says "go to the postcard", and
`WalksSection` scrolls itself into view only after Start this walk. A fix needs a test that opening
the panel from the envelope brings the new postcard into view.

**Verdict: SEND BACK** to the developer for the one point above. Everything else checked passes.

## Re-check after the send-back (2026-11-30, tester)

Re-checked on the local branch T-0155-dog-walks at c16b644 (the fix: `WalksSection` scrolls the new
postcard card into view with `block: 'nearest'` when the panel opens; new test in DogWalks.test.tsx).

```
$ pnpm exec vitest run src/components/dog
 Test Files  9 passed (9)
      Tests  36 passed (36)
$ pnpm exec vitest run src/components/dog/DogWalks.test.tsx --sequence.shuffle
      Tests  12 passed (12)
$ pnpm exec vitest run            (exit 0)
 Test Files  326 passed | 2 skipped (328)
      Tests  4110 passed | 22 skipped (4132)
$ pnpm exec tsc --noEmit -p .     (exit 0, no output)
$ pnpm exec harness check
✓ decisions: 117 records, index complete, 4 overrules valid
✓ engineers: 2 listed
✓ generated files: current
```

On the dev server (`pnpm run dev --port 3010`, `/?demo=1&view=dashboard`, a made-up met dog with
`r: "h", w: 300, s: <yesterday>`, no account server), a tap on the "Pip: 42 of 150 km" line in
Reading today (the same `openPanel(null)` call as the envelope), measured 1.5 s after the tap:

- 390×844: "A postcard from Rowardennan!" at y 543-561, inside the sheet (y 338-844); the sheet
  scrolled itself 405 px, the page did not move (scrollY 0). The whole card and "Put in album" show.
  Page width 390, no sideways scroll.
- 1280×800: the heading at y 231-248 inside the side card (y 32-592); the card scrolled inside itself
  (281 px) and the page stayed put (scrollY 0). The whole postcard and "Put in album" show; nothing
  else on the dashboard moved. Page width 1280.

Server stopped afterwards. The developer added no Log line for the fix; noted here.

**Verdict: PASS.** The task stays *Doing*: Hanna's local try (Done when 5) remains.

# Log

- 2026-11-29 architect: wrote the task (part 2 of the dog, split from T-0154 so the dog can be delivered and tried on her own first) and recorded D-0123 (routes, kilometres, postcards, badges, one dashboard line); size full; waits for T-0154, then to the UX designer.
- 2026-11-29 ux-designer: designed (route picker without a default, the walk on the map with a fallback, postcards and the album, found toys, the route finish with badges and scarves, the one dashboard line and its narrow-screen wrap; no extra routes); added Done when 6-9; to the developer after T-0154.
- 2026-11-29 developer: built locally on T-0155-dog-walks (on T-0154-dog, merged again after its basket fix): routes data (`src/lib/dog/routes.ts`: Dutch coast 500 km, Camino 800 km, West Highland Way 150 km, books' countries from `b`, nearest-next from the Netherlands, at most 16 stops, about 65 countries known), walks logic (`src/lib/dog/walks.ts`: km from darts pages × clamp × pace, settling into `w`/`s`, finish into `f`, toys into `y` at most one a week, postcards worked out, the dashboard line), Walks/map/postcard/album/finish party in her panel (`DogWalks.tsx`), the one line in Reading today (`DogLine.tsx`; her panel now also opens over the dashboard), four route badges, found toys and the postcard envelope in the toys mesh (budget 7 draw calls, 5,500 triangles with five toys and the envelope), the scarf as her collar band in the route's pastel for the day. Checks: `pnpm test` 283 files passed (3,640 tests, 22 skipped), new: routes.test.ts, walks.test.ts (20), DogWalks.test.tsx (8); `pnpm run build` passed (routeTree.gen.ts restored); `pnpm exec harness check` passed (117 tasks, 111 decisions). Done when 3 (git grep for her dog's real name) is for the lead, who has the name; no name is written in the code or tests (made-up Pip and Biscuit). Notes for the architect: the postmark shows the stop number, not the date (the day reached isn't kept after settling); muddy follows the garden weather because T-0144's real weather isn't on this base (hook: `rainyOn`'s `townWeather` in friendship.ts); "trots round her basket" plays the Spin trick; found toys lie beside T-0154's three toys (not Design §3's two starters). No change to deploy/nas, shelfMerge.ts or server/shelf.ts.
- Remaining: the UX designer's review after the build (Done when 4, 6-9) and Hanna's local try (Done when 5).
- 2026-11-29 ux-designer: reviewed: back to the developer (must fix: the map can't be read at route zoom; should fix: keep Walks in view after Start; confirm the postcard envelope shows).
- 2026-11-29 developer: UX send-back fixed. Map: never closer than about 900 km across (`minDegreesAcross`), land a light fill on a blue-grey sea, town names placed above or below their dot so none covers the marker or another name (`placeLabels`; the next town's name gives way when there is no room); after Start this walk the Walks section scrolls into view; the postcard envelope is bigger and lies in front of the basket's front rim. Checked on the dev server at 390×844 (Scotland recognisable, "Off we go!" and the map in view after Start). Tests: DogWalks.test.tsx 11 passed (900 km floor, labels, scroll after Start), `pnpm test` 284 files passed, build passed, `harness check` passed. Back to the UX designer.
- 2026-11-30 ux-designer: reviewed: SEND BACK (readable map and Walks scrolling into view pass; must fix: at 1280×800 the postcard envelope is cut in half by the bottom of the screen, move it up beside the basket; the music corner overlap is in T-0154).
- 2026-11-30 developer: second UX send-back fixed. The postcard envelope is bigger (0.16 × 0.11, was 0.11 × 0.075) and stands up between the basket and the bowl, just behind the bowl and in front of the case, square to the room, instead of lying in front of the front rim; a tap on it still opens her panel at the postcard (`onEnvelope`). Checked on the dev server (port 3010, `?demo=1`, no account server, made-up name, a walk moved on to 30 km): at 1280×800 the whole envelope with its lilac flap shows right of her nose (about 55 px wide, was 35), and its foot is right at the bottom edge, because with the demo shelf's Now-reading stack the camera puts the case's foot there (noted in T-0154 for the architect); at 390×844 after 🐾 it shows whole beside the bowl; a tap at 1280 opened "A postcard from Rowardennan!". New `envelope.test.ts` (size, place between basket and bowl and clear of the case, tap told apart from the toys); the draw-call budget is unchanged (7). Tests: full `pnpm exec vitest run` 326 files passed, 2 skipped (4,109 tests passed, 22 skipped); `tsc --noEmit` clean; `harness check` passed. Back to the UX designer.
- 2026-11-30 ux-designer: reviewed: PASS (envelope seen between basket and bowl; follow-up: its foot touches the screen's bottom at 1280×800, the same camera framing note as T-0154).
- 2026-11-30 tester: sent back: on a 390 px phone, tapping the envelope opens her panel at its head, and "A postcard from …" is about 105 px below the bottom of the screen (Design §2 says "opens her panel at the postcard"; it was checked only at 1280). Everything else passes (vitest, tsc, harness check, dog tests stable over 3 runs, sleep reads, a long walk, an empty shelf, dog and practice both kept when saved).
- 2026-11-30 tester: passed (re-check of the send-back at c16b644: at 390×844 the dashboard line opens her panel with "A postcard from …" in view; at 1280 only the side card scrolls; vitest 326 files passed, tsc clean, harness check passed).
- Remaining: Hanna's local try (Done when 5).
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
