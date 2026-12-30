---
id: D-0161
title: "On a computer the bookcase is built against the wall with a middle post; the whole case is drawn as one piece and its shelf lights are painted, not real lights"
description: "Changes D-0134 §1: the computer's case is 8 cm wider for a post in the middle, which books never touch; columns, plinth and a carved cornice that meet the wall directly, no drawers; a phone keeps its narrow case without post; one mesh and one material for the whole case on every device; the warm light under each shelf is a strip plus a glow painted on wood and books, even along the whole shelf, never a light source; nothing new saved."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [bookshelf, room, look, performance, phone]
---

# Context

Hanna approved three pictures of a new bookcase on 29 December 2026 (T-0285): carved top, middle post,
real wood, warm light under every shelf, the wood straight against the wall, no drawers. The computer's
view was already at its draw limit, and her phone may not get slower. In the case of before, every
board and moulding was a piece of its own: 20 draws a frame on a computer, 11 on a phone.

# Decision

1. **Computer:** plinth, side columns, a post in the middle, rounded shelves and a carved cornice. The
   wood meets the wall directly. No drawers: books go down to the lowest shelf.
2. **The post gets room of its own:** the case is 8 cm wider than D-0134 §1 says (5 for the
   post, 3 for the strip each half leaves free). In her own order her library then needs no more shelves; see
   *Consequences* for the other orders. No book, pile
   or decoration touches the post; the order runs left half, right half, next shelf.
3. **Phone** (as in D-0160): the narrow case, without post or columns, in the same wood and light.
4. **One piece:** the whole case is one mesh with one material, on every device.
5. **The shelf lights are painted:** a bright strip under each shelf, a glow worked into the wood, and
   the books' own lift. No light source per shelf. The light is even along the whole of each half, up
   to the post and the sides, a little softer only at the very ends and towards the shelf below.
6. **No dark case:** walnut is a light, warm brown and the back and inner sides of every wood are lit;
   ebony stays dark, but its corners are never black. No relief on the wood: it costs time per pixel.
7. The five woods to choose from and the saved room stay as they are. Everything else in D-0134 stands: a full case
   grows taller.

The look is Hanna's choice. The even light and the lighter wood are her correction of 30 December 2026,
on seeing the first version: "I find the bookcase too dark and the lighting is only in the middle". Points 4 and 5, the 8 cm and the phone's version were picked by the team.

# Rationale

A real light per shelf half would be worked out for every pixel and grow with her library. Painted light
costs nothing more with twenty shelves than with three. Merging pays for the new shapes: they are more
beautiful and cost fewer draws than the plain case did.

# Consequences

- **Some orders need more shelves.** The tester's average over random libraries, new against old: own
  order 10.15 against 10.20, by title 15.1 against 14.5, by author 23.1 against 22.0. By author each
  nook with its first book takes about 19 cm: five fitted on a shelf of 95 cm, two fit in each half of
  49 cm. Only a wider case or smaller nooks would change that.
- The view stands about 2 % further back on a computer.
- **Speed**, 150 books, software drawing, old and new by turns: a phone's frame is about 7 % faster (113
  against 122 ms), a computer's about 3 % slower (433 against 422 ms in the evening, 16 runs each). What
  is left is the light worked out on the larger area of wood in view; texture, relief, glow, shadow,
  corners and drawing order were each tried and save nothing measurable. On this computer's graphics card
  there is no difference. The coordinator accepts this (30 December 2026) in place of the design's limit
  of 410 ms a frame, which the case of before did not meet that evening either.
- The crown's height differs per device (0.17 and 0.08 m); what stands on it asks for it.
- The boards no longer sag; it was less than a pixel.

# Guidance for agents

- New detail on the case goes into the merged mesh. Never add a mesh, a material or a light for it.
- Never let the shelf light pool in the middle or a corner go dark again; `bookcase.test.ts` guards it.
- What stands or hangs near the post or the plinth asks `woodShift`, `cloudSpot` or `CASE` for its place.
- Give `computeLayout` the post wherever it is called for a computer, for a drop too.
- A shelf's height comes from `rowFloorY`; don't work it out again.
- Sizes, limits and checks: `docs/task-notes/T-0285.md`.
