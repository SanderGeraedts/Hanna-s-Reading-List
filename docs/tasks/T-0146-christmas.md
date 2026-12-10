---
id: T-0146
title: "Christmas: an Advent calendar, an Advent wreath and a Christmas room"
description: "December's Advent calendar (24 doors opened by reading days, each with a room decoration, a Christmas book fact and 5 cookies; door 24 a Christmas outfit and the tree fully lit), an Advent wreath that lights a candle each Advent Sunday, and a Christmas room (pastel-lit tree, stockings, garlands, snow at the window, candles), all worked out with nothing new saved (D-0113)."
status: Done
size: full
depends_on: [T-0144]
decisions: [D-0113, D-0111, D-0045, D-0033, D-0081, D-0079, D-0022, D-0020, D-0002, D-0003, D-0077, G-0019, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna's brief of 29 November 2026 (the first Sunday of Advent). The rules are in D-0113.

1. **Advent calendar**, 24 doors, 1 to 24 December. Reading on a day opens that day's door and
   any missed doors before it. A door never opens early and is never lost. Everything is worked
   out from her reading days (sleep reads count), so nothing new is saved. Behind every door:
   a Christmas decoration that joins the book room (the room fills up towards Christmas), a
   short Christmas or winter book fact, and 5 cookies for her creatures. Door 24 also gives a
   Christmas outfit to keep for her pets (her shelf pet now, a pet for her dog or any later pet too) and
   lights the tree fully.
2. **Christmas room** in December (under the existing seasonal-decorations switch). A proper
   Christmas tree with pastel lights replaces the little winter tree, with stockings on the
   fireplace, garlands on the bookcase, snow outside the window and candles.
3. **Advent wreath** on the bookcase with four candles. One more is lit each Advent Sunday,
   worked out for any year (2026: 29 November, 6, 13 and 20 December).
4. **A Christmas collection** (Hanna, 29 November). Door decorations are kept through the years.
   Each year's batch has its own, and one unlocked in December 2026 stays hers forever. This is
   worked out from that year's reading days and batch, so nothing is saved. In December the
   room shows this year's opened decorations plus a daily pick of up to 6 older ones. A small
   "Christmas collection" view shows every decoration by year. Each new batch adds new
   decorations and never replaces old ones.
5. **A new-batch reminder** (Hanna, 29 November), a short line like the facts' "seen every"
   lines. In the calendar card once door 24 is open: "You've opened every door! Ask for a new
   Christmas batch for next year." From 1 November of a later year while the content is still
   this batch: "Time to ask for a new Christmas batch!"

Pastel lilac where it fits (D-0020, and D-0112's pastel accents once T-0145 is in), with all
text readable. Where the calendar lives is the UX designer's call (likely a dashboard card in
December). Where the November line shows is the designer's call too.

# Done when

1. `pnpm exec vitest run src/lib` passes, with tests a reader can find by name for:
   - **doors:** no reading in December → all closed. Reading on 1, 2 and 5 December, checked on
     5 December → doors 1, 2, 3, 4, 5 open. The same books checked on 4 December → 1 and 2 open.
     A sleep-read-only day opens its door. Reading on 26 December after missing 20 to 25 opens
     20 to 24. Reading on 30 November opens nothing. A later year starts closed again. Changing
     nothing but the date never closes an open door within the same December.
   - **door cookies:** each opened door adds 5 to `earned` on the day it opened, and the
     creature balance includes them. No new event kind is created (the events written in the
     test are only existing kinds).
   - **outfit:** door 24 open → the Christmas outfit is owned at price 0 and can be worn with
     the existing `wear` event; door 24 closed → not owned.
   - **Advent Sundays:** 2026 → 29 Nov, 6, 13, 20 Dec; 2027 → 28 Nov, 5, 12, 19 Dec; 2022
     (24 Dec a Saturday) → 27 Nov, 4, 11, 18 Dec; 2028 (24 Dec a Sunday) → 3, 10, 17, 24 Dec.
     Lit candles on 28 Nov 2026 → wreath not shown; 29 Nov → 1; 13 Dec → 3; 20 to 31 Dec → 4;
     1 Jan → not shown.
   - **Christmas room:** 29 November 2026 (first Advent Sunday), 30 November 2026, 1 and 31
     December → Christmas room; 28 November 2026, and 30 November in a year whose first Advent
     is on or after 1 December, and 1 January → the D-0045 seasons as before. The tree's lights grow with the doors opened and are full only
     with door 24 open.
   - **batch line:** batch 2026, door 24 open on 24 Dec 2026 → "You've opened every door!…";
     on 23 Dec 2026 with door 24 closed → no line; 31 Oct 2027 → no line; 1 Nov 2027 → "Time
     to ask for a new Christmas batch!"; a batch with year 2027 on 1 Nov 2027 → no line.
   - **content:** 24 different decorations, 24 different facts, every fact at most 160
     characters, and no decoration id shared between batches.
   - **collection:** with a test batch 2026 and a test batch 2027, reading on 1 to 3 Dec 2026
     and 1 Dec 2027 → the collection holds 2026's decorations 1 to 3 and 2027's decoration 1,
     and checked in July 2028 it still holds them. A year with no new batch (2028 reusing 2027)
     adds nothing new. In December the room draws this year's opened ones plus at most 6 older
     ones, the same pick all day and a different pick on some other day; at most 30 in all.
2. A component test shows the calendar with the right doors open for pinned books and a pinned
   date. Opening a door shows its decoration, fact and cookies, and the batch line shows when
   due. The Christmas collection view lists the decorations by year, unlocked and still to
   find.
3. `git diff main --stat -- src/lib/shelfMerge.ts src/server/shelf.ts deploy/nas` prints
   nothing, and no new event `kind` appears in `src/lib/creatures/`.
4. `pnpm run measure:shelf` at 390 × 844 with 150 and 400 books, on 24 December 21:00 with all
   doors open against the same room on 24 November: at most +8 draw calls, +0.4 MB geometry, no
   new light on a phone, no pictures, 0 draw calls behind the Dashboard. Both numbers go in
   *Test*.
5. `pnpm test` and `pnpm run build` pass, and `pnpm exec harness check` passes.
6. **The design holds** (UX, on screenshots with the clock pinned, demo data only): the
   calendar, the Christmas collection, the room on 10 and 24 December (computer and phone size), the wreath on
   29 November and 20 December, and the batch line, all matching *Design*.
   On those screenshots, a reader can check that:
   - the **Advent calendar** card shows from the season start (first Advent Sunday when before 1 December, else 1 December) to 31 December ("Door 1 opens on 1 December." before the 1st), under *Waiting for you*, 6 doors
     across with door 24 gold-edged, and opens-later, waiting (dotted gold ring) and open doors
     look different; all numbers and words are dark on pastel or white;
   - the status line uses the words in *Design* (for example "Read today to open doors 3 to 5."
     and "Doors 3 to 5 are open! +15 🍪"), and the newest open door shows its emoji and name,
     "Now in your book room.", its fact and "+5 🍪 for your creatures"; door 24 adds the outfit
     line with **Dress up ›** and "The tree is fully lit.";
   - nothing opens on its own; the November line is a *Waiting for you* row with **Not now**;
   - the **Christmas collection** opens from the card and from 🎨, groups by year newest first
     ("2026 · 12 of 24"), with found, "Door 13" and "Not found" tiles, and closes with × and Esc;
   - on 10 December the tree has 10 lit bulbs and no lit star; on 24 December with door 24 open,
     24 bulbs and the gold star; stockings on the mantel (computer), garland along the crown
     only, snow on the sill, two candles; no decoration covers a book's title;
   - the wreath lies on top of the case left of the middle, candles lilac, lilac, pink, lilac:
     one lit on 29 November, four on 20 December;
   - with the keyboard alone she can reach every open door and the collection link, and a
     screen reader reads "Door 5, open: Gingerbread house" and "Door 6, opens on 6 December".
7. **Hanna confirms** on her local run and phone: today's door opens when she reads, the room
   fills with decorations, the wreath shows the right candles, and the tree, stockings,
   garlands, snow and candles are there.

# Notes

- **Base:** the local `T-0144-cosy-room` branch (fireplace and weather window, D-0111).
  T-0144 is still being built there. **The developer must merge T-0144 into this branch once it
  is done** and before the 3D work on the stockings and the window snow. The pure functions
  (doors, Sundays, batch line, cookies) can start now.
- **Kept days (T-0143, D-0110):** not on this base. Write the door function to take an
  optional kept-day set like T-0143's `readingDayList(books, kept)`. Once T-0143 is merged, pass
  `useKeptDays()` in. Until then, books' reading days only.
- **Cookies:** `src/lib/creatures/cookies.ts` (`readingDays`, `earnedThrough`) and
  `cookieMark.ts` (D-0081). The door treat is added in the derived earned total, like
  `FINISH_TREAT`. The server drops unknown event kinds, so never add one.
- **Outfit:** the shop's catalogue and `wearEvent` in `src/lib/creatures/shop.ts`. Ownership of
  the Christmas outfit is derived from door 24, not from a `buy` event.
- **Room:** `seasonOf` in `src/lib/roomExtras.ts` and `SeasonDecor` in
  `src/components/RoomExtras.tsx`. D-0045 sets the base phone budget, and
  `scripts/measure-shelf.mjs` measures it.
- **Collection:** batches are a list keyed by batch year that only grows. Pick the older
  decorations from the date (as T-0144's frames pick covers once a day), not from a saved
  choice.
- **Facts:** keep the Christmas facts in the batch, separate from `src/lib/facts.ts` and its
  seen count (D-0079).
- **Sleep reads:** `sleepReadIds` in `src/lib/sleepSeries.ts`, already in `readingDays`.
- **Her dog:** no creature or pet for her dog exists in the code yet. The outfit is a normal wearable item, so any pet can wear it.
- No `deploy/nas/`, `shelfMerge.ts` or `server/shelf.ts` changes. Everything stays local:
  commit locally, no push and no pull request until Hanna says so.

# Design

Written 2026-11-29 by the UX designer, before the build. Looked at: the dashboard's *Today*
section and its cards (*Fact of the day*, *Waiting for you* and its wrap-up row), the 🎨 panel's
*Your room* switches (*Seasonal decorations*), the little winter tree in `RoomExtras.tsx`, and
T-0144's *Design* (window above the case on the right, stack in the middle, frame on the left,
fireplace on the floor right of the case).

**Colours:** her pastels, lilac first: lilac `#c9b1ea`, pink `#f6c1d1`, mint `#bfe8d4`, sky
`#bcd9f2`, peach `#ffd3b0`, cream `#f5ecd9`, butter `#ffe9a8`; gold `#d9b45a` for door 24 and the
star. **All text is dark** (`#3a2e4f`) on a pastel or white ground, never pastel text, so
everything reads. No pictures: decorations in the app's screens are shown by an emoji and a
name; in the room they are small 3D shapes.

**No pop-ups that ask (D-0013):** nothing opens on its own. Everything is inside a card, a
row in *Waiting for you*, or a view she opens herself.

## Where the calendar lives

A new dashboard card, **Advent calendar**, in *Today*, right under *Waiting for you*. It shows
from **1 to 31 December** and is gone the rest of the year (it is in the block list, so she
can hide or move it like any card). Signed out with the demo shelf it works the same. It
works offline: everything comes from her books and the date.

## The card

```
Advent calendar                          
Read today to open door 5.               <- the status line
[ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ]
[ 7 ][ 8 ][ 9 ][10 ][11 ][12 ]
[13 ][14 ][15 ][16 ][17 ][18 ]
[19 ][20 ][21 ][22 ][23 ][★24]
--- the open door (below the grid) ---
Christmas collection (4) ›
```

- **The grid:** 6 doors across, 4 rows, in number order, on every screen (on a 390-wide phone a
  door is about 50 px square; a tap target of at least 44 px). Rounded squares, the numbers
  large and bold in dark text.
- **Door colours:** every other door lilac (1, 3, 5, ...), the rest turning through pink, mint,
  sky, peach and cream. Door 24 is cream with a **gold border and a small gold star**.
- **Three kinds of door:**
  - **Opens later** (its date has not come): pastel, number only, a little paler. Not a button.
  - **Waiting for you** (its date has come, not open yet, so today's and missed ones): pastel
    with a **dotted gold ring**. Not a button; the status line says how to open it.
  - **Open:** white, the door drawn **ajar** (a pastel strip down the left side, its colour),
    with the decoration's emoji in the middle and the number small in the top corner. A button.
- **The status line** (one line, under the title):

  | When | Words |
  |---|---|
  | 1 December, not read yet | Read today to open your first door. |
  | Today's door closed, no missed ones | Read today to open door 5. |
  | Missed doors too | Read today to open doors 3 to 5. |
  | Read today, one door opened today | Door 5 is open! +5 🍪 |
  | Read today, several opened today | Doors 3 to 5 are open! +15 🍪 |
  | Read today, today's door was already open | Door 5 is open. A new door tomorrow. |
  | 25 to 31 December, all open | You've opened every door! |
  | 25 to 31 December, some still closed | Read today to open doors 20 to 24. |

- **The open door, below the grid:** by default the newest open door. Tapping another open door
  shows that one instead. It shows, in this order:
  - **🎁 Door 5 · Gingerbread house** (emoji, door number, name), and under it, small:
    **Now in your book room.** (With *Seasonal decorations* off: **In your Christmas
    collection.**)
  - The **fact**, in the same type as *Fact of the day* (at most 160 characters, wraps freely).
  - **+5 🍪 for your creatures**.
  - Nothing behind any door yet: this part is not shown.
- **Door 24, open:** the panel also has, after the cookies:
  - **🎅 A Christmas outfit for your creatures** and a small button **Dress up ›**, which opens
    the creatures page at the shop's outfits.
  - **The tree is fully lit.**
  - On the day door 24 opens, the card shows the app's existing **confetti** once when it
    first appears (none with reduced motion).
- **The batch line** (D-0113 §6), in small type at the bottom of the card, above the
  collection link, once door 24 is open in the batch's year: **You've opened every door! Ask for
  a new Christmas batch for next year.** In a later December still on the old batch: **Time to
  ask for a new Christmas batch!** It is just a line, no button.
- **Christmas collection (n) ›** at the bottom, a link, opens the collection view (below). *n* is
  how many decorations she has in all years.
- **Opening a door has no button of its own:** reading opens it. On a computer the door the
  status line names swings open once, softly (about 0.3 s), when the card first shows after it
  opened; still with reduced motion and on a phone.
- **Before her books have loaded:** all doors closed, no status line, no spinner.
- **Seasonal decorations off:** the card works the same; one small line under the grid:
  **Seasonal decorations are off in 🎨, so your room stays plain.**

## The Christmas outfit

A **lilac Santa hat with a white pom-pom and a mint knitted scarf**. In the shop's outfits it is
called **Christmas hat & scarf**. Once door 24 has been opened, in any year, it shows **Yours ·
door 24** instead of a price and can be worn on any pet with the usual *Wear*. In December
before door 24, it shows greyed with **Behind door 24**. Outside December and not won: not
listed.

## The November line

From 1 November of a later year still on the old batch, a row in **Waiting for you**:
**🎄 Time to ask for a new Christmas batch!** with one button, **Not now**, which hides it
until next November on this device (like the wrap-up row). On 1 December it moves into the
calendar card (above) and stays there all December.

## The Christmas collection

**Reached from:** the calendar card's **Christmas collection (n) ›** in December, and all year
from the 🎨 panel, a link **Christmas collection ›** right under the *Seasonal decorations*
switch. It opens over the page like *Add book* (a view she opens herself), with a close button
**×** (label "Close") at the top right and Esc to close. On a phone it is a full-height sheet.

```
Christmas collection                         ×
In December your room shows this year's
decorations and 6 older ones, a new pick each day.

2027 · 3 of 24
[🔔 Silver bell][⭐ Star][🍭 Candy cane][  ? Door 4 ] ...
2026 · 24 of 24
[🎁 Gingerbread house][🕯 Candle] ...
```

- **One group per batch year, newest first**, the heading **2026 · 12 of 24**. A year that reused
  an older batch gets no group of its own.
- **Tiles**, 3 across on a phone, 6 on a computer: pastel tile, the emoji large, the name under
  it (at most 2 lines, wraps, never cut off).
  - **Found:** as above. Tapping a found tile shows its door's fact under the grid, with **Door
    5 · 2026** above it; tapping it again hides it.
  - **Still to find** (this December, door not open yet): a dashed outline, **?** and
    **Door 13**.
  - **Not found** (a past year's door she never opened): the same dashed outline, **?** and
    **Not found**, a little paler. Not a button.
- **Empty** (before her first December door): **Your first decoration is behind door 1, from 1
  December.**

## The Christmas room (1 to 31 December, *Seasonal decorations* on)

Everything glows by colour only: no new light on a phone (D-0113 §5). On a phone, and with
reduced motion, nothing moves.

- **The tree** replaces the little winter tree: a proper, fuller fir in a cream pot, standing on
  the floor at the **right front corner of the case** (between the case and the fireplace when
  T-0144's fireplace is on), about as tall as the bottom two shelves. It never covers a
  book's title or the fireplace opening. On an upright phone it is smaller and fully in view at
  the lower right. **Lights:** 24 small round bulbs wound round it in lilac, pink, mint, sky and
  butter, **one bulb lit per open door** (unlit bulbs are pale grey-white). The **gold star on
  top** glows only once door 24 is open: then the tree is fully lit.
- **Decorations:** each open door's decoration is in the room. Hanging ones (baubles, bells,
  candy canes, little stars) hang on the tree; standing ones (gingerbread house, nutcracker,
  snow globe) stand in the free space at the ends of shelf rows and on top of the case, never in
  front of a spine's title. They fill in door order, so the room visibly fills towards
  Christmas. Older years' daily pick (up to 6) is placed the same way, after this year's.
- **Stockings:** two knitted stockings, lilac and mint with white cuffs, hanging from the
  fireplace mantel. With the fireplace off, from two small pegs on the wall right of the case.
  On an upright phone, where the fireplace is out of frame, not shown.
- **Garlands:** a soft green garland with small pastel baubles along the front edge of the
  case's **crown**, dipping gently in two or three swags. Only along the crown, never over a
  shelf row.
- **Window snow:** a layer of snow on the window's outer sill always; falling flakes when the
  weather is cloudy, rain or snow, or there is no town (D-0113 §3). Still on a phone.
- **Candles:** two short cream candles on the window's inner sill, with small butter-yellow
  flames that glow by colour.
- **Night (T-0140):** the bulbs, star and flames keep their colour in the warm glow layer; they
  add no light.
- **From 1 January:** the little winter tree comes back; the decorations wait in the collection.

## The Advent wreath

From the first Sunday of Advent to 31 December, *Seasonal decorations* on. It **lies on top of
the case, left of the middle** (the stack is in the middle and the window above on the right),
small, never covering the frame or the stack. A green ring with a few pastel berries and **four
candles: lilac, lilac, pink, lilac** (the third one pink, as on a real Advent wreath). They are
lit in order, front left first, one more on each Advent Sunday; a lit candle has a small
butter-yellow flame glowing by colour, an unlit one a short dark wick. On 29 November 2026: one
lit; on 20 December and after: all four. Same on every screen size.

## Keyboard and screen reader

- The card is a `section` named **Advent calendar**; the doors are a list named **Advent doors**.
  Each door's name says its state: **Door 5, open: Gingerbread house**, **Door 6, opens on 6
  December**, **Door 3, waiting: read to open it**. Only open doors are buttons and in the Tab
  order; Enter or Space shows that door below the grid, and the button is marked as pressed.
- The status line is a polite live region, so "Door 5 is open! +5 🍪" is read out.
- The collection view takes the focus to its heading when it opens and gives it back to the link
  when it closes; Tab stays inside while it is open. Found tiles are buttons named by the
  decoration and year ("Gingerbread house, 2026"), with the pressed state while the fact shows;
  the others are plain text ("Door 13, still to find", "Not found").
- The room pieces are scenery: not focusable, no names, tapping does nothing (a book behind
  still opens).

## Long text and small screens

- Facts are at most 160 characters and wrap; decoration names at most 22 characters and wrap to
  two lines. Nothing is cut off with "...".
- At 320 px wide the grid stays 6 across (doors about 42 px; numbers still at least 16 px).
- At 200% text size the doors grow and the card gets taller; the grid does not scroll sideways.

## Review after the build (2026-11-29)

Looked at the local dev server (its own port, no `POCKETBASE_URL`, demo books only), with the
clock set in the browser, at 390 × 844 and 1280 × 800. The views: 29 November 2026 (first
Advent Sunday), 10 December (read on the 1st, 3rd and 10th), 12 December (read on the 1st, 2nd,
5th and 9th, not today), 20 and 24 December (read every day), 1 November 2027 and 3 December
2027 (same batch). Hanna's change (card and room from the first Advent Sunday) is judged as
built.

**Matches**

- **Card:** it sits under *Waiting for you*, 6 across on phone and computer, lilac on every
  other door and door 24 gold-edged with a star. The three door kinds look different: a later
  door is plain, a waiting door has a dotted gold ring, an open door is white and ajar with
  the emoji and a pastel strip. Numbers and words are dark and readable.
- **Status lines, word for word:** "Door 1 opens on 1 December." (29 Nov, Hanna's change).
  "Read today to open doors 10 to 12." "Doors 4 to 10 are open! +35 🍪" "Door 24 is open!
  +5 🍪"
- **The open door's panel:** emoji, "Door 9 · Pink bauble", "Now in your book room.", the fact,
  "+5 🍪 for your creatures". Tapping another open door shows that one, and it is marked.
- **Door 24:** the outfit line, "The tree is fully lit.", confetti, and the batch line "You've
  opened every door! Ask for a new Christmas batch for next year."
- **Later years:** 3 December 2027 shows "Time to ask for a new Christmas batch!" in the card.
  1 November 2027 shows the row "🎄 Time to ask for a new Christmas batch!" with **Not now**
  in *Waiting for you*.
- **Nothing opens on its own.**
- **Collection:** it opens from the card and closes with × and Esc. It shows "2026 · 24 of
  24", and 2027, which reuses the batch, gets no group of its own. On a phone the tiles are 3
  across and the names wrap whole words.
- **Room on the computer:**
  - The tree has 24 pastel bulbs and the gold star on 24 December.
  - The garland runs along the crown only.
  - Two candles stand on the window sill, and snow falls in cloudy weather.
  - The wreath sits on top of the case, left of the middle.
  - No decoration covers a book title.

**Developer's notes, judged**

- **Tree in front of the fireplace's left side and the plant:** accepted. The gap is too small,
  and the fire stays clearly visible. The tree only overlaps the left edge of the opening.
- **Standing decorations only on top of the case:** accepted, because it keeps every spine free.
  On the phone they are out of view, which is part of fix 4.
- **Outfit tile 🎅 without a picture:** accepted until there is a still picture.

**Differences that must be fixed before the task can pass**

1. **"Dress up ›" can't be read.** It is cream text on the cream panel (24 December, phone
   and computer). It needs dark text or a gold filled button, like **Hatch**.
2. **The collection on a computer cuts words in the middle.** Examples: "Snowfla ke", "Snowm
   an", "Ginger bread", "Christm as storybo ok". The view is a narrow box at the bottom left.
   Names must wrap only between words. Make it wider (centred, like *Add book*) or use fewer
   tiles across.
3. **The wreath's candles can't be counted.** Seen from the room's camera, the back two
   candles hide behind the front two. On 29 November no flame shows at all, though one candle
   should be lit. On 20 December only two flames show. Turn or place the wreath so all four
   candles and their flames can be seen on phone and computer. Light the front-left candle
   first. The candles should read as lilac, lilac, pink, lilac; now they all look the same
   pale pink.
4. **On an upright phone there is no tree.** The view shows the top of the case and the
   window, but not the floor. So the tree, its growing bulbs, the star and the standing
   decorations are all out of view, and on her main device the room never visibly fills
   towards Christmas. Something must stay in the first view on a phone: the design asked for
   the tree "fully in view at the lower right". A small tabletop tree on top of the case at
   the right, below the window, with the same bulbs and star, would do. Some decorations
   should show too.
5. **No snow on the window sill.** I couldn't see it on the computer or the phone (cloudy and
   clear weather). D-0113 §3 asks for snow on the sill always.
6. **The lilac stocking is hidden behind the tree** on the computer, so only the mint one
   shows. Move both stockings right of the tree, on the mantel.

**Differences that are fine as they are**

- Doors that open later are a little darker rather than paler. On the dark card this still
  reads clearly as "not yet".
- The garland is faint, a thin green line with three baubles. Making it fuller is nice to
  have, not needed.
- The collection on a phone is a sheet from the bottom, not full height. The bottom bar
  covers its last row until she scrolls. Check that the last row scrolls fully into view.

**Not seen yet:** night with the warm glow. My demo weather said "day", so the window looked
like day at 21:00. I will look at night and the shop's outfit tile when the fixes are
re-reviewed.

**Verdict:** not yet. Back to the developer with fixes 1 to 6.

## Second review after the fixes (2026-11-29, ba2f0d3)

What I looked at:
- the developer's room shots (24 November and 24 December at 21:00, phone and computer, 150
  and 400 books);
- my own crops of those shots;
- the card, the collection and *Dress up ›* on the local dev server (its own port, no
  `POCKETBASE_URL`, demo books, clock on 24 December 2026 21:00, computer size).

**The six fixes:**

1. **Dress up ›:** passes. It is now a gold filled button with dark text, easy to read.
2. **Collection on a computer:** passes. The view is wider, with 4 tiles across, and every name
   wraps between whole words ("Gingerbread house", "Christmas storybook"). It opens to the left
   rather than in the centre, which is fine at this width.
3. **Wreath:** passes. All four candles stand side by side and can be counted on phone and
   computer, coloured lilac, lilac, pink, lilac, with four flames on 24 December.
4. **Tree on the phone:** passes. A small tree stands on top of the case at the far right, with
   pastel bulbs and the gold star, and decorations at its foot. It overlaps the right curtain a
   little, but no book, the window glass or the round buttons. **That overlap is acceptable.**
5. **Sill snow:** passes. A white layer of snow lies on the outer sill on phone and computer,
   in front of the two sill candles.
6. **Stockings:** passes. Both the pink-lilac and the mint stocking hang on the mantel, right
   of the tree. With 150 books at 1280 wide, the mint one sits partly behind the round + button
   at the edge of the screen. That is the screen edge, not a fault.

**Not seen in the first review:**

- **Night:** passes. At 21:00 the room has T-0140's warm glow; the window is navy with stars
  (clear) or snow (cloudy). The bulbs, star and candle flames keep their colours, and nothing
  looks like an added light.
- **The shop's outfit tile:** I could not see it. The demo shelf has only the welcome egg, and
  the shop shows once a pet has hatched. *Dress up ›* opens the creatures page as it should.
  The tile's words ("Yours · door 24" / "Behind door 24") are in the code but no test checks
  them. Hanna has a pet, so she checks the tile in Done when 7. The tester may add a test for
  the words. This doesn't hold the task.

**Still fine, for Hanna to judge:** at 1280 wide with 150 or 400 books, the tree covers the left
part of the fireplace opening. The fire still shows to its right (the developer's 0.1 m gap,
accepted in the first review). With fewer books, more of the fire shows.

**Verdict:** matches the design. To the tester.

# Test

The developer's run, 2026-11-29. The tester repeats it on their own.

- **Done when 1:** `pnpm exec vitest run src/lib` → Test Files 153 passed (153), Tests 2038 passed (2038). The rules are in `src/lib/christmas.test.ts`, in describe blocks *doors*, *door cookies*, *outfit*, *Advent Sundays*, *Christmas room*, *the Christmas season*, *batch line*, *content*, *collection* and *window snow*.
- **Done when 2:** `src/components/AdventCard.test.tsx` (the card and the collection) and `src/components/ChristmasRoom.test.ts` (10 lit bulbs and no star on 10 December, 24 bulbs and the star with door 24, one wreath flame per lit candle) → 3 files, 44 tests passed.
- **Done when 3:** `git diff main --stat -- src/lib/shelfMerge.ts src/server/shelf.ts deploy/nas` printed nothing. No new `kind:` appears in `src/lib/creatures/`: the door cookies are inside `earnedThrough`, and the outfit is a gift worked out from door 24.
- **Done when 4:** `pnpm run measure:shelf --views=phone,desktop --books=150,400 --detailed=on --cosy=on --clock=21 --date=<day>`. The new `--date` option makes the first demo book read on 1 to 24 December, so every door is open on the 24th.

  | Phone 390 × 844 | 24 Nov 21:00 | 24 Dec 21:00 | Difference |
  |---|---|---|---|
  | 150 books: draw calls / geometry | 69 / 0.680 MB | 71 / 0.984 MB | +2 / +0.304 MB |
  | 400 books: draw calls / geometry | 69 / 0.745 MB | 71 / 1.049 MB | +2 / +0.304 MB |

  Pictures are unchanged (9.59 / 9.98 MB) and the Dashboard has 0 draw calls behind it. No light is added: the bulbs, star and flames are an unlit mesh painted with vertex colours. Computer: 969 → 968 draw calls (150 books) and 2260 → 2260 (400 books).
- **Done when 5:** `pnpm test` → 242 files passed (2 skipped), 3038 tests passed. `pnpm run build` passed. `pnpm exec harness check` passed.

## Tester's run (2026-11-29, local worktree at 0b223ee, no CI: everything stays local)

There is no pull request and so no CI run to read; everything below was run locally after
`CI=true pnpm install --frozen-lockfile` (done, lockfile unchanged). No retry is configured in
the vitest config, so no test passed on a retry.

- **Done when 1:** `pnpm exec vitest run src/lib` → `Test Files 153 passed (153)`, `Tests 2043 passed (2043)`. The named describe blocks are in `src/lib/christmas.test.ts`. **One item doesn't hold as written:** Done when 1 says "30 November … → the D-0045 seasons as before". The build follows Hanna's change (the season starts on the first Advent Sunday, 29 November 2026), so `christmasRoom(30 Nov 2026)` is `true`, and the developer's test asserts that and moved the "before" case to 28 November. Done when 6 ("the card shows only 1 to 31 December") and D-0113 §3 ("1 to 31 December") also still say December. No decision records Hanna's change; only this task's Log does.
- **Done when 2:** `AdventCard.test.tsx`, `ChristmasRoom.test.ts` pass (in the runs below).
- **Done when 3:** `git diff main --stat -- src/lib/shelfMerge.ts src/server/shelf.ts deploy/nas` → printed nothing. `git diff main -- src/lib/creatures/ | grep '^+' | grep -i kind` → printed nothing. The events in the door-cookie test are `hatch` only, which `KINDS` already lists.
- **Done when 4:** `pnpm run build`, then `pnpm run preview --port 3157 --strictPort` (no `POCKETBASE_URL` in the environment, `.netlify` holds no site link, `environmentVariables: { enabled: false }` in `vite.config.ts`). Then `pnpm run measure:shelf --url=http://localhost:3157 --views=phone --books=150,400 --detailed=on --cosy=on --clock=21 --date=<day>`. The server was stopped afterwards.

  | Phone 390 × 844, 21:00 | 24 Nov 2026 | 24 Dec 2026 (all doors open) | Difference | Budget |
  |---|---|---|---|---|
  | 150 books: draw calls / geometry | 67 / 0.608 MB | 69 / 0.915 MB | +2 / +0.307 MB | +8 / +0.4 MB |
  | 400 books: draw calls / geometry | 67 / 0.674 MB | 69 / 0.981 MB | +2 / +0.307 MB | +8 / +0.4 MB |

  Pictures are unchanged: 9.59 MB and 9.98 MB on both days, with 24 live textures each time. 0 draw calls behind the Dashboard, and 0 lost contexts. `ChristmasRoom.tsx` has no light; the only `pointLight` in the diff is T-0144's fireplace, and that one is for a computer only.
- **Done when 5:** `pnpm test` → `Test Files 245 passed | 2 skipped (247)`, `Tests 3081 passed | 22 skipped (3103)`. `pnpm run build` → `✓ built`, and `src/routeTree.gen.ts` is unchanged. `pnpm exec harness check` → tasks, decisions, engineers and generated files all `✓`.
- **New and affected tests, repeated:** with `--maxWorkers=4`, the Christmas, creatures, roomExtras, RoomExtras, RoomPanel, CosyExtras and cosyRoom tests ran twice → `26 files, 373 tests passed` both times. The five Christmas files ran three more times → `79 passed` each time. Nothing was flaky.

**Tried to break it** (new tests: `src/lib/christmas.tester.test.ts` with 28 tests and `src/components/creatures/ShopGift.test.tsx` with 4 tests, all passing):
- **Doors:**
  - A whole November of reading opens nothing.
  - A reading day dated after today doesn't open early.
  - Reading only on 31 December opens all 24.
  - Reading on 1 January doesn't open last year's missed doors, and last December doesn't count for this one.
  - An open door stays open through 31 December and afterwards.
  - A share of 0 or below is not a reading day.
  - A sleep-read-only December opens its doors and earns their cookies.
- **Cookies:**
  - Two Decembers add up (24 + 2 doors = 130 🍪), and January adds nothing.
  - Removing the book after the `c:earned` mark keeps the balance at 15 (D-0081).
- **Outfit:**
  - Door 24 makes it owned with spent 0 and no `buy`. `wear` is accepted for pets `pet-1`, `pet-dog` and one whose id holds colons.
  - Catch-up on 26 December gives it.
  - Reading on 23 December, checked on the 31st, doesn't give it, and neither does the day before door 24.
- **Season:**
  - 2023, 2024, 2025 and 2027 each start on their first Advent Sunday when it comes before 1 December, else on 1 December.
  - The Christmas room shows at 23:59:59 on 31 December and is gone at 00:00 on 1 January, when the D-0045 winter tree is back (and still there in February).
- **Advent Sundays:**
  - 2023, 2024, 2025, 2029, 2030, 2031 and 2032 are each correct and each a Sunday.
  - In 2026, 2027, 2028 and 2030 one more candle lights on each Sunday, never on the Saturday before. 31 December has 4, and 1 January shows no wreath.
- **Batch line:**
  - The done line shows on 31 December 2026.
  - No line from January to October 2027.
  - The time line shows on 1 November 2027 and 2028, and in December 2027 on the old batch.
  - A 2027 batch shows no line until its door 24 opens, then the done line.
- **Collection:**
  - With batches 2026 to 2029, checked in 2035, the earlier years are all still there (24 + 5 + 1 = 30).
  - With three full older years, every December day of 2029 draws exactly min(day, 24) + 6 decorations, never more than 30, with no duplicates.
  - A year that reuses the old batch never shows a decoration twice.
- **Outfit tile words** (the gap named in the second UX review):
  - December before door 24 → "Behind door 24", greyed, no button.
  - Door 24 open → "Yours · door 24" with "Put on …".
  - Won last year → listed in July.
  - Not won, outside December → not listed.

**Record:** status Doing with a `Remaining:` line, both UX reviews are there, the lessons line is there, and D-0113 exists. **Missing:** Hanna's 29 November change of the season start contradicts D-0113 §3 and Done when 1 and 6 as written, and it isn't in a decision record.

**Verdict:** sent back, for the record only. The code, every check that could be run, and every rule I probed hold. Before this can pass:
- the architect records Hanna's season start (the first Advent Sunday when it comes before 1 December, else 1 December, to 31 December; the doors still open 1 to 24 December) as a decision that updates D-0113 §3 and §4;
- the architect brings Done when 1 ("30 November") and Done when 6 ("1 to 31 December") in line with it.

No code change is asked for. After that, the tester re-checks only the record and reruns `pnpm exec harness check`.

# Log

- 2026-11-29 architect: task written from Hanna's brief, with D-0113 (doors from reading days with catch-up, nothing saved; 5 cookies a door in the derived total; the outfit derived from door 24; the Christmas room and wreath under the seasonal switch; a versioned batch with the new-batch line). Depends on T-0144, which must be merged in when it is done; kept-days hook noted for T-0143. Then, per Hanna: the decorations are a collection kept through the years (each batch adds new ones; the room draws this year's plus a daily pick of 6 older ones; a Christmas collection view). Size full; to the UX designer.
- 2026-11-29 ux-designer: designed (an *Advent calendar* card in *Today* under *Waiting for you*, 1 to 31 December: 6 × 4 pastel doors, lilac every other, door 24 gold; the open door's decoration, fact and cookies under the grid; status line words; door 24's Christmas hat & scarf and fully lit tree; batch line in the card, the November line as a *Waiting for you* row; a *Christmas collection* view by year from the card and from 🎨; the Christmas room's tree with one bulb per door, stockings, crown garland, sill snow, candles; the wreath on top of the case, left of the middle). Added design checks to *Done when* 6. To the developer.
- 2026-11-29 developer: merged the finished local T-0144-cosy-room first (845fe2b), so the stockings and window snow were built on the real fireplace and window. Built: `src/lib/christmas.ts` and `christmasBatches.ts` (batch 2026: 24 decorations, 24 facts and the Christmas hat & scarf). The doors come from her reading days and take an optional kept-day set for T-0143. Each door adds 5 🍪 inside `earnedThrough`. Door 24's outfit is a gift that is never sold, added in `deriveShop` and worn with `wear` (the hat on the head, the mint scarf on the neck). Also built: the *Advent calendar* block under *Waiting for you*; the *Christmas collection* view, opened from the card and from under *Seasonal decorations* in 🎨; the November row in *Waiting for you*; the outfit in the shop ("Yours · door 24" / "Behind door 24", shown as an emoji tile because it has no still picture yet); and `ChristmasRoom.tsx`, drawn in 2 draw calls (the tree with one bulb per door and the star at 24, decorations on the tree and on top of the case, the crown garland, stockings on the mantel or on wall pegs, two sill candles and the wreath), plus snow on the window sill and falling flakes. **Hanna's change (29 November, through the coordinator):** the Christmas room and the calendar card start on the first Advent Sunday when that comes before 1 December (29 November 2026), otherwise on 1 December, and run to 31 December. The doors stay 1 to 24 December, and before 1 December the card says "Door 1 opens on 1 December." (`christmasSeason`). This replaces Done when 1's "30 November → D-0045 seasons", which is now tested on 28 November. Check: `vitest run src/lib` 2038 passed; phone +2 draw calls and +0.304 MB (see *Test*). Notes for the architect: (1) standing decorations stand only on top of the case, not at the ends of shelf rows, and any that don't fit stand under the tree; (2) on an upright phone the ones at the ends of the case top are out of frame; (3) the tree stands in front of the fireplace's left jamb, because the gap between the case and the fireplace is 0.1 m, and in front of the plant; (4) the old "Mug of tea" shelf decoration still shows next to T-0144's mug (from T-0144); (5) D-0113 says December, so Hanna's earlier start may need a note on D-0113. To the UX designer for the review (Done when 6).
- Remaining: the UX review on screenshots (Done when 6); Hanna's check on her local run and her phone (Done when 7).
- 2026-11-29 ux-designer: reviewed: fixes needed (on the local dev server with the clock set, phone and computer). The card, door states, status lines, door 24, batch lines, November row and collection on a phone match; the developer's tree, top-of-case and emoji-tile notes are accepted. To fix: (1) "Dress up ›" unreadable; (2) collection on a computer splits words; (3) wreath candles hide each other, no flame visible on 29 Nov; (4) no tree or decorations in view on an upright phone; (5) no snow on the window sill; (6) lilac stocking hidden behind the tree. Back to the developer.
- 2026-11-29 developer: fixes 1 to 6 from the UX review, after merging T-0144 again (4494b62: old mug hidden, mug placement, steam, lilac curtains; one conflict in `CosyExtras.tsx`, which now takes both `night` and `snow`). (1) "Dress up ›" is a gold button with dark text. (2) The collection opens over the whole page (a portal), centred and 46rem wide on a computer, 4 tiles across, and names wrap only between words; on a phone its last row clears the bottom bar. (3) The wreath's four candles stand at four different widths across the ring, so all four and their flames show from the front; they are lit front left first, in stronger lilac, lilac, pink, lilac, with bigger flames. (4) On an upright phone a small tabletop tree with the same 24 bulbs, star and hanging decorations stands on top of the case at the far right, beside the window. The standing decorations fill out from it, and the middle stays clear for T-0138's reading stack. (5) The sill snow is drawn with the unlit glass (a drift on the sill and snow at the foot of the glass), so T-0144's night dimming no longer turns it grey; it is seen on both sizes. (6) Both stockings hang right of the tree on the mantel. New tests are in `ChristmasRoom.test.ts` (phone tree on the case with 24 bulbs and star; four candles at distinct widths, lit from the left; stockings right of the tree). Check: `pnpm test` 3049 passed (2 files skipped); build passed. measure-shelf, phone 390 × 844 at 21:00, 24 Nov → 24 Dec: 150 books 67 / 0.608 MB → 69 / 0.915 MB, 400 books 67 / 0.674 MB → 69 / 0.981 MB (+2 draw calls, +0.307 MB); pictures unchanged; 0 draw calls behind the Dashboard. A lessons line is in `docs/lessons.md`. Back to the UX designer for the re-review.
- Remaining: the UX re-review (Done when 6); Hanna's check on her local run and her phone (Done when 7).
- 2026-11-29 ux-designer: reviewed: matches (after ba2f0d3). All six fixes hold: Dress up readable, collection words whole, wreath candles countable and coloured, a tree on top of the case on the phone (the slight curtain overlap is fine), white sill snow, both stockings right of the tree. Night with the warm glow fits. Not seen: the shop's outfit tile (the demo has no pet), left to Hanna's check in Done when 7. To the tester.
- 2026-11-29 tester: sent back: record only. Hanna's season start (first Advent Sunday, 29 Nov 2026) contradicts D-0113 §3 and Done when 1 ("30 November → D-0045 seasons") and 6 ("1 to 31 December") with no decision recording it; to the architect for a decision and the Done when wording. All checks otherwise pass (vitest src/lib 2043, pnpm test 3081, build, harness check, protected diff empty, no new kind, phone +2 draw calls / +0.307 MB, no light, no pictures); 32 tester tests added, including the outfit tile words.
- Remaining: the decision for Hanna's season start and the Done when wording (architect), then the tester's record re-check; the UX check is done; Hanna's check on her local run and her phone (Done when 7).
- 2026-11-29 lead: brought D-0113 §3 and Done when 1 and 6 in line with Hanna's season start (first Advent Sunday when before 1 December; doors still 1–24 December) — the tester's only remaining point. harness check passes. Test passed. Remaining: Hanna's own check on her local run and phone (Done when 7); push when she says.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
