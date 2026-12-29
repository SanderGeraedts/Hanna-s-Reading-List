---
id: D-0158
title: "Every paper book has one of four shapes, worked out from the book, drawn on the shelf as one light piece"
description: "Pocket book, paperback, hardcover or tall hardcover, on every device: from the binding she filled in, else from genre, length and year with a pick fixed by the book's id; shape, size, paper, ribbon and wear come from her whole library and are never saved; on the shelf one merged piece of at most two draws; the Detailed books switch stays and gives simple blocks in the new sizes."
status: Accepted
date: 2026-12-29
decided_by: requester
overrules: []
replaces: [D-0035]
replaced_by: []
resolves: []
tags: [bookshelf, phone, performance, room]
---

# Context

D-0035 made every book a hardcover on every device. On her shelf the books therefore looked alike,
and Hanna asked for books that look real and clearly different from each other (T-0283). The trial
pictures showed that four shapes, real spines and different papers do that without colouring a
single spine differently.

# Decision

1. While *Detailed books* is on, a paper book is drawn as a pocket book, a paperback, a hardcover or
   a tall hardcover, on every device. This replaces "every book is a hardcover on every device".
2. A filled-in Hardcover or Paperback decides the binding. Otherwise the shape follows from genre,
   length and year, with a pick fixed by the book's id. A series takes the shape and height of the
   book in it she added first.
3. Shape, size, paper, ribbon and wear are worked out from her whole library when drawn. They are
   the same on every bookcase and never saved on the book (D-0044). They never change its spine
   colour (D-0027).
4. On the shelf each book stays one merged piece with at most two draws, with grooves, rough edges,
   head band and ribbon inside it. A face-out book may cost one more, for its cover. The phone uses
   fewer triangles than the computer; the separate parts are only for a book taken out.
5. The Digital bookcase and digital-only filters keep CD cases and e-readers.
6. Unchanged from D-0035: the *Detailed books* switch in the 🎨 panel, per device and on by default,
   gives the simple blocks, in the new sizes. The app never changes it by itself. The SafeBookshelf
   note stays.

# Rationale

A shelf looks real because its books differ in height, binding, paper and wear. All of that follows
from what she already filled in, so nothing has to be saved, synced or asked. Merging the parts
keeps the cost of a book at what it was (two draws), which is what counts on her phone.

# Consequences

- The room a book takes on the shelf changes; its place in the order and its saved pose do not.
- Filling in Hardcover or Paperback, pages, genre or year can change a book's shape. Adding a later
  part to a series does not change the parts that were there.
- The setting stays per device in `localStorage` (`detailedBooks`; anything but `false` is on).

# Guidance for agents

- Work a book's body out with `bookBodies(library)`, from the whole library, never from the books on
  one bookcase, and never save it on the book.
- Keep the shelf piece at two draws or fewer. New detail goes inside it (`bookGeometry.ts`), and what
  has a colour of its own takes it from the paper picture's strip.
- Texture coordinates on the spine follow from where a corner ends up: `u` from z, `v` from y
  (lesson #381). `bookGeometry.test.ts` checks every shape and wear.
- When a later change makes the books heavier, measure it with `pnpm run measure:shelf`, as in
  T-0034 and T-0283.
- Don't switch *Detailed books* off on her behalf (for example after a lost context); offer it.
- Don't move the setting to the account: that is a change to the server (group 3).
