---
id: D-0141
title: "Seasonal snow globes are worked out from her reading days, finishes and finished series, with nothing new saved, and the globe room is its own 3D scene"
description: "One globe per garden season (lookSeason), from Winter 2026–27 on: each reading day adds fill and a small piece, each finished book a medium piece, each finished series a big piece; worked out from her books, nothing saved; a globe page under More, a small globe on the bookshelf within the shelf budget, and a separate globe room with one light-wood shelf per globe year."
status: Accepted
date: 2026-12-14
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [season, bookshelf, 3d, phone, derived]
---

# Context

Hanna's approved plan of 14 December 2026 (feature-chat): a snow globe for every season that
fills up as she reads, a page to shake it, a small one on the bookshelf, and a room where the
globes of past seasons stand. The app already works seasonal things out from her reading log
with nothing saved (D-0113, D-0104), and the garden's seasons (`lookSeason`,
`src/lib/seasonLook.ts`) are the one source of truth for what season it is. Saving anything new
would touch the account server, which is Sander's (D-0077); nothing here needs it.

# Decision

1. **One globe per season, the garden's seasons.** The season of a day is `lookSeason(day)`.
   Winter: snow over a cottage and a skater; spring: blossom petals over a lambs' meadow;
   summer: fireflies over a beach hut; autumn: falling leaves over a pumpkin patch. Bookish
   pieces (a reading bench, a book stack, a library window, ...) join each scene.
2. **Worked out, never saved.** A globe is a pure function of her books and the season's days:
   - a **reading day** (as in D-0113: a reading share in any book's `readingLog` or a finish;
     sleep reads count; kept days, D-0110, count) adds fill and the next **small** piece;
   - a **finished book** (a finish date in the season; sleep reads not, re-reads per finish)
     adds the next **medium** piece;
   - a **finished series** (the D-0127 rule for a series finished, on its finishing day in the
     season) adds the next **big** piece.
   Pieces come in a fixed order per season and size; fill and pieces stop at full. The same on
   every device, because it comes from the shelf.
3. **From Winter 2026–27 on.** The first globe is this winter, counted from its first day
   (backfilled from her history); no globes for earlier seasons.
4. **A globe year** runs winter to autumn: Winter 2026–27, Spring 2027, Summer 2027, Autumn
   2027. Labels read like that.
5. **Where it shows.** A globe page under More (pinnable) with this season's globe, shake only
   (tap, drag or tilt swirls the fill; reduced motion: no swirl). A small globe on the 3D
   bookshelf, within the shelf's budget (D-0045): at most 3 draw calls and 1,500 triangles, no
   light. A **separate 3D scene**, the globe room, reached from the globe page: a light-wood
   wall display shelf with long narrow shelves, one shelf per globe year holding its four
   globes with small labels and cosy things between them (candle, little book stack, mug,
   fairy lights); a new globe year starts the next shelf; tapping a globe zooms in and lets
   her shake it. The globe room has its own budget: 60 draw calls and 20,000 triangles on a
   phone (as D-0051).

# Rationale

Worked out from data she already has keeps it free of the server, the same everywhere, and
safe for her real shelf. A separate scene keeps the bookshelf's budget for the shelf.

# Consequences

Piece lists are versioned constants that only grow, like the Advent batches. The dev demo
needs made-up past globe years to show the room.

# Guidance for agents

- Never save globe state; never touch `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or
  `deploy/nas/` for this.
- Take the season from `lookSeason` only; don't add a second season calendar.
- Don't add pieces that tell what earned them, music, or globes before Winter 2026–27 (Hanna
  said no).
