---
id: D-0113
title: "Christmas: an Advent calendar, an Advent wreath and a Christmas room, all worked out from her reading days and the date, with nothing new saved"
description: "In December a 24-door Advent calendar opens a door on each reading day (sleep reads count; a missed door opens the next time she reads, never lost; worked out from her reading days, nothing saved). Every door gives a decoration in the book room, a short Christmas or winter book fact and 5 cookies (counted like the finish treat, no new event kind); door 24 also gives a Christmas outfit to keep and lights the tree fully. In December the seasonal-decorations switch shows a Christmas room instead of the little winter tree: a tree with pastel lights, stockings on the fireplace, garlands on the bookcase, snow at the window and candles; an Advent wreath on the bookcase lights one more candle each Advent Sunday. The door content is a versioned batch, with a line asking for a new batch. Decorations are a collection kept through the years (each batch adds new ones, never replaces); the room shows this year's plus a daily pick of 6 older ones, and a Christmas collection view shows them all by year."
status: Accepted
date: 2026-11-29
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [room, bookshelf, creatures, cookies, season, dashboard, phone]
---

# Context

Hanna's brief of 29 November 2026 (the first Sunday of Advent): an Advent calendar, an Advent
wreath and a Christmas room. The room already has seasonal decorations (D-0045 §5: a small tree
with lights December to February) and, on the cosy-room branch, a fireplace and a weather
window (D-0111). Cookies are worked out from her reading log and never stored (D-0033), and
cookies she has earned are never taken back (D-0081). The server keeps only the event kinds it
knows and drops the rest, so a new kind of saved event would be lost. Changing what the server
keeps is Sander's (D-0077), and nothing here needs it.

# Decision

1. **Doors open from her reading days, nothing saved.** The calendar has 24 doors, 1 to 24
   December. A reading day is a day with a reading share in any book's `readingLog` or a
   finish; sleep reads count. Kept days of removed books (D-0110, T-0143) count too once that
   work is in. Reading on day *d* (1 to 31 December) opens door *d* (when *d* ≤ 24) and every
   lower door still closed. A door never opens before its date. A missed door stays closed
   until she reads again, and is never lost. The doors are worked out again from her books and
   the device's own date every time: no new field, no event, no server change. Each year starts
   with all doors closed.
2. **Behind every door, all three:**
   - **a Christmas decoration** for the book room (bauble, candle, gingerbread house, star, and
     so on: 24 different ones per batch), so the room fills up towards Christmas. It is hers
     to keep (§7);
   - **a short Christmas or winter book fact**, one per door, fixed to that door;
   - **a creature treat: 5 cookies**, counted as earned on the day the door opened, worked out
     like the finish treat in `earnedThrough` (D-0033). They go through the existing never-down
     mark (D-0081) and need no new event kind.
   - **Door 24 also** gives a Christmas outfit for her creatures to keep (a shop outfit, price 0,
     owned once door 24 has ever been opened, worn with the existing `wear` choice, so on her
     shelf pet and any later pet, such as one for her dog). It also lights the tree fully. Until then the
     tree's lights grow with the doors opened.
3. **The Christmas room** (from the first Advent Sunday when that falls before 1 December,
   otherwise from 1 December, to 31 December — Hanna's choice of 29 Nov 2026, changed before
   merge; the Advent calendar card shows over the same days, but doors still open only 1 to 24
   December; under the existing seasonal-decorations switch, no
   new `Room` field). It replaces the little winter tree with a proper Christmas tree with
   pastel lights, adds stockings on the fireplace (or on the wall where the fireplace is off),
   garlands on the bookcase and candles, and shows snow at the weather window: snow on the sill
   always, and falling snow when the weather is cloudy, rain or snow, or there is no town. From
   January the D-0045 winter tree comes back, and the decorations wait in the collection until
   next December.
4. **The Advent wreath** sits on the bookcase, also under the seasonal-decorations switch. It
   shows from the first Sunday of Advent to 31 December, with four candles, one more lit on
   each Advent Sunday. The fourth Sunday is the last Sunday on or before 24 December, and the
   others come 7, 14 and 21 days before it, worked out for any year (2026: 29 November, 6, 13
   and 20 December).
5. **Phone budget** (on top of D-0045's and D-0111's): the whole Christmas room, the 24
   decorations and the wreath together add at most +8 draw calls and +0.4 MB of geometry
   (decorations merged or instanced, at most 30 drawn: this year's 24 plus 6 older), no new light anywhere on a phone (candles and tree lights
   glow by colour only), no pictures, and 0 draw calls behind the Dashboard.
6. **A versioned batch.** The door content (24 decorations, 24 facts, the outfit) is one batch
   with a batch year (`2026` for this one). In a later December with the same batch, the
   calendar works the same with this batch. A short line asks her for a new batch:
   - once door 24 is open in the batch's year: "You've opened every door! Ask for a new
     Christmas batch for next year.";
   - from 1 November of any later year while the batch is still the old one: "Time to ask for a
     new Christmas batch!".
   A new batch with a later batch year makes both lines go away. Every batch stays in the code
   for good. A new batch adds its own new decorations and facts and never replaces or edits an
   older batch's. A year uses the latest batch whose year is that year or earlier.
7. **Decorations are a collection, kept through the years.** A decoration she unlocked in a
   December stays hers forever. It is worked out again from that year's reading days and that
   year's batch, so nothing is saved. A year that reuses an older batch unlocks nothing new.
   In December the room shows all of this year's opened decorations plus at most 6 from
   earlier years, a pick that changes once a day (from the date, so the same day gives the same
   pick). Nothing is chosen or saved by her. A small "Christmas collection" view shows every
   decoration by year, unlocked or still to find. Where it lives is the UX designer's call.

# Rationale

Working everything out from reading days and the date keeps her shelf safe and needs nothing
from Sander. Opening the missed doors on the next reading day is what she asked for ("never
lost") and keeps her motivated after a missed day. Five cookies a door is worth 25 minutes of
reading: a treat, not a windfall. Putting the Christmas room under the existing switch keeps
the 🎨 panel from growing.

# Consequences

- Door, wreath and Christmas-room logic live in pure functions with tests. The 3D pieces follow
  the room's existing season pieces.
- When T-0143's kept days arrive, the door function takes the kept set like `readingDayList`.
- Every year someone writes a new batch on her request, or the old one comes round again.

# Guidance for agents

- Never save door state, and never add an event kind for the calendar. The server drops kinds
  it doesn't know.
- Don't touch `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `deploy/nas/`.
- Keep the door cookies inside the derived `earned`, so D-0081's mark covers them.
- A change to what is behind the doors is a new batch with a new batch year, not an edit of the
  old one. Never remove or rename an older batch's decorations: they are her collection.
