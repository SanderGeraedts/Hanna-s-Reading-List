---
id: D-0157
title: "The nook's quilt is a crocheted blanket with one granny square per finish, worked out from her books and painted, not live 3D"
description: "Every dated finish is one equal square in the cover's true colours with the season in the middle, oldest first; undated finished books are plain squares at the start of All years; last year's blanket stays on the daybed until the new one has 12 squares; only which squares this device has seen is remembered, in localStorage. Takes the place of the day grid of T-0262 and T-0264."
status: Accepted
date: 2026-12-29
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [nook, look, performance]
---

# Context

Hanna did not like the reading quilt, a grid of 365 tiny squares, one per day (28 December 2026). In a
grill on 29 December she approved a real crocheted blanket, with two photos of granny squares as the
example. A year can hold well over a hundred finishes and "All years" several hundred. How it is drawn, and
the points marked *(team)*, were picked by the architect.

# Decision

1. **One square per finish.** A book finished twice has two, also within one year. All are the same size,
   oldest first. A did-not-finish book has one only for a finish date from an earlier read.
2. **Undated books.** A finished book without any finish date is a plain classic granny square in its
   cover colours, at the start of "All years" and in no single year. A book with some dates gets squares
   for those dates only, whatever its read count says *(team)*.
3. **The square.** Rings in the cover's main colour, second colour and lighter and darker shades, in true
   colours, not softened. A raised snowflake, blossom, sun or leaf shows the season of that finish, by the
   garden's seasons (`src/lib/garden/seasons.ts`). A finished sleep read (`sleepReadIds`) has a moon and glitter.
4. **Books | Days.** Days shows one month at a time, with a patch only for a day with reading.
5. **The swap.** The daybed shows this year's blanket from its 12th square. Until then the latest earlier
   year with finishes stays there *(team: "last year" when that year has any)*, with a wool basket and the
   new squares beside it; without any earlier one, a plain cream blanket.
6. **Nothing is saved with her books.** Everything is worked out. Only the chosen colouring and which
   squares were already seen are kept, in this device's localStorage. On a device that opens the blanket
   for the first time every square counts as seen, so nothing is sewn on then *(team)*.
7. **Painted, not live 3D** *(team)*. Squares are painted from shared yarn artwork, coloured per book and
   kept for reuse; no 3D code and no picture file per book.

# Rationale

One square per finish makes the blanket a picture of her books, with squares big enough to tap. Painting
gives real-looking yarn in any cover's colours; a live 3D scene of hundreds of squares is too heavy for
her phone, and ready-made pictures cannot know her covers.

# Consequences

- `finishesIn` counts a re-read within a year once, for the Sweet shop and Macarons; the blanket needs its
  own list. The blanket may therefore show more squares than there are macarons that year.
- A new device doesn't know which squares another device has already sewn on.
- `feltOf` stays: the Sweet shop and Macarons use it.

# Guidance for agents

- Keep the Night page's sheep quilt (`src/lib/night/quilt.ts`) apart; it is another thing.
- Never add a field to `Book`, the games room or the synced extras for this.
- Never draw an empty square: an unfinished row is still being crocheted.
- Ask Hanna before changing the count, the order or the 12.
