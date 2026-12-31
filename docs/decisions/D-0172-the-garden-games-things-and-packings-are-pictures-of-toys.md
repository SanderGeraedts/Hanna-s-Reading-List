---
id: D-0172
title: "The walled garden's things and the things to pack are pictures of 3D toys; a book to pack is put together from its light in four parts, so any cover fits"
description: "Rendered beforehand by scripts/render-games.mjs into public/games/. A thing that can be turned has a picture for each way it lies. A book's file holds four pictures as plain light (no colour, cover, trim, bands) and the page paints them in the book's colours. Which pictures are in is kept for the whole visit, not by the page. A plain drawing stands there first and stays when a picture fails. The walled garden's ground is a picture too (a wide and a tall one): a saved spot is translated to its lawn only while drawing, and the nearest thing is drawn in front. Adds to D-0162 and D-0169."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [games, look, performance]
---

# Context

Hanna loves the round 3D toy look and doesn't like the flat felt drawings (28 December 2026). On 31 December 2026 she said "Pic look
goed" to example pictures of the walled garden's board and of Packing, with a paper label on the books and the candle burning. The look
is hers; how it is made *(team)* is the developer's.

# Decision

1. **Rendered beforehand** by `scripts/render-games.mjs` from the models of the approved pictures. No 3D code on the page.
2. **Turned is a picture of its own** *(team)*: a lying candle, bookmark, passport, pair of sunglasses or book is not a rotated standing
   one, so the light always comes from above. A picture fills its cells exactly.
3. **A book's file holds four pictures as plain light** *(team)*: what has no colour (paper, the felt's sheen), and what a white cover,
   white trim (ribs, the label's edge and lines) and white bands add. The page multiplies the last three by the book's colours, adds them
   up and does the tone mapping, as D-0169 does with two pictures.
4. **The ribs show on every cover**: darker than it, but lighter on a dark one, and a little stronger on a very pale one. A dark cover is
   softened less, or black would turn brown. A thin darker edge keeps a pale book apart from the pale table.
5. **What is in is kept for the whole visit** in `src/lib/gameArt/pictures.ts`, never by the page that shows it.
6. **Plain first.** Every thing has a plain drawing, without felt or stitches. It stays when a picture doesn't come; a failed one is
   asked for again when the signal is back. The fragile glass and "this way up" are drawn on top of either.
7. **Budget:** at most 125 kB for the pictures of one box, 160 kB for all of the garden's things, 60 kB for its
   ground, nothing in the first load.
8. **The walled garden's ground is a picture**, a wide one and a tall one for a phone; only the one that fits is loaded, when the garden
   opens. Behind it is a plain sky, wall, door, lawn and paths.
9. **A saved spot keeps its shape and meaning** *(team)*: `f5@12,40`, 0 to 100 each way, top left to bottom right. `src/lib/gameArt/lawn.ts`
   translates it to the thing's feet on the lawn only while drawing, and back when she drops something, so nothing stands on the wall or in
   the sky. Every spot comes back as exactly itself; opening the garden, or putting a thing back where it was, saves nothing.
10. **The nearest thing stands in front**, sorted only while drawing. The saved order stays as it is.
11. **"Place it in the garden" looks for a free spot** *(team)*: `freeSpot` in `lawn.ts` takes the nearest one where the new thing can be seen
    and pressed and hides no other, on both pictures; in a very full garden the best there is. Nothing that stands there moves. A tap on
    a thing while placing does the same, near that tap.
12. **A finger that starts on a thing drags it** *(team)*: `useStillTouch` holds the page's scrolling back, as a browser doesn't follow
    `touch-action` on a `<g>`. Beside a thing the page scrolls as always.

# Consequences

- A change of the models means `pnpm run render:games`; every render gives the files a new address (the offline worker keeps them).
- An older open version reads the same garden and shows it on its own felt lawn.
- Things she had already placed stand a little lower and closer together than before: the lawn is only a part of the picture.
- A placed thing's button is at least 44 px on a phone.
- More areas and growing things together stay T-0301.

# Guidance for agents

- The things of the garden are seen from 32 degrees and the things to pack from 9: a new one needs the same camera and light.
- A new thing to pack needs every way it can lie in `PACK_SHAPES` (`src/lib/gameArt/names.ts`), and a plain drawing.
- A new ground needs its lawn's edges in `GARDEN_VIEWS` (`src/lib/gameArt/lawn.ts`), and the round trip test must hold for it.
- Ask Hanna before changing the look of the things.
