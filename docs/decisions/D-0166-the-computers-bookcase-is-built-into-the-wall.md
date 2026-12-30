---
id: D-0166
title: "On a computer the bookcase is built into the wall, in an alcove up to the ceiling; one file says where the wall is, and nothing stands on the computer's case"
description: "Changes D-0161 §1 ('against the wall') and D-0134 §6 for the window's height: the wall stands 8 cm before the boards, with an alcove of slanting plaster round the case; from 1.9 m up a ceiling lies on the carved top, a lower case has the wall closed over it; wall, alcove and ceiling are one mesh; src/lib/roomWall.ts sets the wall for everything that hangs on it or stands before it; what stood on the crown stands on the mantel or the darts cabinet, and only as a last choice on a small wall ledge; the fireplace is let into the wall. The phone is unchanged; nothing new saved."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [bookshelf, room, look, performance]
---

# Context

D-0161 gave the computer's bookcase its new look, but 32 cm of furniture still stood out before the wall.
Hanna, on the live site, 30 December 2026: "it is not the bookcase we agreed on like it is not build in
etc". From example pictures she chose "A: built in, as in the pictures" (T-0285).

# Decision

1. **In the wall, not against it** (changes D-0161 §1), on a computer and a tablet: the wall comes 8 cm before the boards'
   front. Round the case it opens in an alcove with plain plaster sides that slant 5 cm outwards. The wood
   meets the plaster directly, without a border; plinth and cornice end there. Case, books, spine size,
   ladder and view keep their places.
2. **The ceiling lies on the carved top** from a height of 1.9 m (about four shelves). A lower case has the
   wall closed over its cornice, so window and pictures aren't cut off.
3. **One place says where the wall is:** `src/lib/roomWall.ts`: the wall's front, the alcove, the ceiling, the
   fire's hole and the ledge.
4. **Nothing stands on the computer's case.** What stood there takes the first place that is free, in this order:
   - the plant, garden vase and Advent wreath stand on the mantel, or on the darts cabinet;
   - the mug that finds no room on a shelf stands in the middle of the mantel, or of the darts cabinet without a
     fireplace. It leaves that place to the wreath, and on the mantel to the peeking Piet;
   - only what has no place there stands on a small ledge between the album shelf and the lamp: sitting Piet,
     celebration pieces, December's small decorations, and the mug, vase or wreath when mantel and cabinet are taken or
     away. The upper board fills first, from the left; a second board comes only when the first is full, or for the
     wreath. An ordinary day with a fireplace or cabinet has no ledge.

   Nothing of hers is left out: the mug and the vase always keep a place. Decorations that don't fit lie under the tree.
   Fairy lights run along the ceiling before the cornice; clouds hang before the frieze.
5. **The fireplace is let into the wall,** its fire behind the wall's front, left of the zoom buttons.
6. **The window stands beside the computer's case at every height** and its top stays under the ceiling (changes D-0134 §6).
7. **The alcove stays visible beside its neighbours:** wall shows between the lamp's shade and the alcove, the lamp's
   own light is soft there, and on midnight blue the plaster is lighter than the wall instead of darker.
8. **The phone** (upright or on its side) keeps the case before the wall, exactly as it was.

The alcove, slanting sides and ceiling are Hanna's choice from the pictures. The new places in points 4 and 5
were picked by the team, near where each thing stood.

# Rationale

A flat wall level with the wood was tried too: tidy, but in the first view it was mainly a missing shadow.
The slanting sides say "in the wall" without scrolling. The wall was worked out in eight files before, so
moving it left things inside it.

# Consequences

- Wall, alcove and ceiling are one mesh with the wall's own material: no light, no texture, no draw more.
  With 150 books the whole view goes from 643 to 645 draws by day and 646 to 649 in the evening (the limit is
  655), for the ledge and its pieces.
- The wall on any device now goes on above the tallest case; it used to end at 8 m, above about 18 shelves.
- She sees the ceiling at the top of the scroll only, once her case is taller than the screen.

# Guidance for agents

- Ask `roomWall.ts` for the wall, the alcove, the ceiling, the mantel and the ledge. Never write the wall's
  depth in a component, and pass `builtIn` on: without it a function answers for the phone.
- New things for a computer's room: on the mantel, the cabinet or the floor, never on the crown; on the ledge only through
  `ledgePlan`, when nothing else is free. Who gets the mantel's middle is said in `mugPlace`.
- `builtInRoom.test.ts` checks that nothing stands in the wall, in the ceiling or in something else, and that the basket,
  tray and fire are in view. Add each new piece to it.
- Before asking for a yes, show the real first view beside the approved picture.
