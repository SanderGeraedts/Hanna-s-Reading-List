---
id: D-0174
title: "The room shows four extras a season, what she pins always stays, and everything in it answers a tap a little"
description: "Changes D-0045 and D-0111 (all extras shown at once): on top of what is always there, four extras take turns by the Dutch season, swapped only when the app opens (src/lib/roomSeason.ts); pins have a storage key of their own; a tap moves a thing for a second and books always win it (src/lib/roomTaps.ts, RoomTaps.tsx); the lamp really goes off and on, unsaved."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [room, bookshelf, look, performance, phone]
---

# Context

The room had grown full: every extra showed at once. Hanna (28 December 2026): the bookcase is the star, and
the room takes turns. She approved the pictures of T-0287 on 31 December ("Yes to all three"), with four extras
at a time and a lamp that really switches.

# Decision

1. **Always there:** bookcase, weather window, reading corner with its lamp, rug, her dog. **Four extras take
   turns** with the season (`SEASON_FOUR`); the string of lights in the case belongs to *Fairy lights & candles*.
2. **A tick means "may come", a pin "always".** Pinned ones come on top of the four. What is off never comes and
   nothing takes its place.
3. **What waits is only not drawn.** `seasonRoom` turns it off for the 3D room alone; her saved switches never
   change by it, and it is not built.
4. **The season is the Dutch one**, looked at when the app opens or comes back into view, never while she looks.
5. **Pins stay on this device, in their own key** (`hannas-reading-list:room-pins`): a version of the app from
   before them saves the whole room without fields it doesn't know. The room is saved as a change to what is
   stored now, so two open windows keep each other's settings.
6. **Treasures take no part in this:** how many stand, which and where is as before, arranged or not. She earned
   them, and showing fewer is hers to decide.
7. **A tap** is short and stays in its place. A book under it, or within half a finger of it, opens, also
   while it is still on its way back to that place; what opens
   something keeps doing only that; else the thing under it moves about a second and rests again, one movement
   at a time. The ladder and the lemon tree move by the tap they already took.
8. **The lamp** goes out and on by her tap only and is not saved. The evening gliding on (D-0168) never lights
   a lamp she put out. By day a tap lights its shade.
9. **Her dog looks up at a tap;** a tap again right after it is a trick, as a tap was before.
10. **Reduced motion:** nothing sways or hops; lamp switches, fire brighter for a moment, dog in one still look.

# Rationale

One pure list of four per season is easy to test and to change. Looking under the finger only when she taps
costs nothing at rest, so no thing needs handlers of its own that could catch a tap meant for a book.

# Consequences

- A new extra needs a place in `SEASON_FOUR`, or counts as always there.
- **A phone** never shows the ladder: the mug stands in for it in spring and autumn (`seasonFour`). Upright it has no
  fireplace and no reading corner either, so it shows four in spring and summer and three in autumn and winter, and
  the panel says where those two are. Her switches and pins are the same on every screen.
- **The first opening says it once** (`RoomTurnsNote`, key `hannas-reading-list:room-turns-told`): what left the room
  and when it comes back. Later swaps are silent.
- A new thing in the room answers a tap with `useRoomTap`; a new thing that opens something needs nothing.

# Guidance for agents

- Never pass the result of `seasonRoom` to anything that saves the room.
- A tap that began in the room never presses what it opens: its click comes after the panel is there
  (`ownPress.ts`). A new 3D room she can tap calls `keepPressesOf`; test it with real touches, not `click()`.
- A lamp she can switch keeps its light built at 0: a light that comes or goes makes every material again.
