---
id: D-0106
title: "Shelf nudges (a glow on books being read, see-through series gaps, a currently-reading spot) are three switches in their own part of the 🎨 room panel, kept per device, where later room looks can join"
description: "Three Room booleans in localStorage like the cosy extras (D-0045), on by default; grouped under Shelf nudges in the 🎨 panel; sleep reads never count; the glow reuses the books' own emissive and the gaps are see-through only on the books it affects, within D-0045's phone budget; a later look (darts) sits beside them and never flips her switches."
status: Accepted
date: 2026-11-28
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [room, bookshelf, performance, phone, nudges]
---

# Context

Hanna asked (backlog item 7, agreed in her feature chat, 28 November 2026) for three shelf
nudges, each with its own on/off switch: a soft warm glow on books she is reading, stronger the
closer she is to the end; the unread books of a series she is reading slightly see-through; and a
"currently reading" spot in the book room, where the UX designer proposes the place and she sees
it before it is built. Sleep reads never count. Later, room "looks" (a darts look first) will
swap bookmarks and medals and may turn themselves on during darts tournaments, so the switches
should live where such looks can join.

The existing display settings (wood, wallpaper, decorations, Detailed books, the cosy extras,
night mode) are `Room` fields kept on the device in `localStorage` (D-0022, D-0035, D-0045,
D-0085). Nothing about them reaches the account or the server at Sander's home.

# Decision

1. **Three new booleans on `Room`** (`src/lib/room.ts`), kept with the rest of the room in
   `localStorage`, **on by default**, put back on by *Reset*, and read by `cleanRoom` with the
   `!== false` rule so every saved room still loads (with all three on):
   ```ts
   readingGlow: boolean   // books on Reading glow, stronger nearer the end
   seriesGaps: boolean    // unread books of a series she is reading are see-through
   readingSpot: boolean   // the currently-reading spot in the room
   ```
   Per device, like every other room setting: switching one off on the phone leaves the computer
   as it was. Nothing new reaches the account, `src/server/shelf.ts` or `deploy/nas/`.

2. **Their own part of the 🎨 panel, headed *Shelf nudges*,** apart from the decorations list and
   the cosy extras. A later *Looks* part (a darts look and others) goes next to it, not into it.
   A look may change how things are drawn (bookmarks, medals) and may switch itself on for a
   date range, but **a look never changes a nudge switch**, and the app never changes a switch on
   her behalf (D-0045 §8). Looks are not built now.

3. **Sleep reads never count** (`isSleepRead`, `src/lib/sleepSeries.ts`): a sleep read on Reading
   does not glow and is not in the spot, and a series of sleep reads never shows gaps.

4. **The glow** reuses the emissive the books' materials already carry (the search glow,
   `bookLight` in `BookMesh.tsx`): no new light, no new material, no texture. It grows with the
   book's `progress` from a faint glow at the start to its strongest near the end, always
   weaker than a search match, and while a search is on the search's glow and dimming win.

5. **Series gaps.** A series she is reading is a series group (`seriesGroups`, not
   *Standalone*) with at least one book on Reading that is not a sleep read. Its books that she
   has never read (`timesRead` is 0) and is not reading now are drawn see-through; the rest of the
   shelf is untouched. **A paused book is never a gap,** whatever its read count: it already
   carries the paperclip as a book she is in the middle of, and a see-through gap would say the
   opposite (UX review, 28 November 2026). Only those books get a transparent material, so the
   cost stays with the few books concerned.

6. **The spot** is scenery, as the cosy extras are (D-0045 §7): it never moves a book off the
   shelf's layout, never takes a shelf from a decoration, never changes the case's size, is not
   drawn behind another page, and is still on a phone. Where it stands and what it shows is the
   UX designer's proposal, **confirmed by Hanna before it is built**. Hanna chose (28 November
   2026) the *Now-reading stack*: up to 4 of her books on Reading lying flat on top of the
   bookcase, nearest the end on top, with its own switch.

   **The camera, with one exception.** The spot never changes the camera, except that while the
   stack shows, the camera may leave room above the crown so the header doesn't cover it (the
   shelf starts a little lower). The limits:
   - only while the stack shows: with *Now-reading stack* off, or with nothing on Reading but
     sleep reads, the view is exactly as without this feature;
   - the offset is at most the height of the stack (4 books lying flat), and is a vertical shift
     only;
   - nothing else about the camera changes: not its angle, zoom, field of view, the way it frames
     the case's width, or how the shelf scrolls and pans.

   This was Hanna's choice: she saw the proposal with the shelf starting lower and said yes.

7. **The phone budget is D-0045's, shared:** measured with `pnpm run measure:shelf` at
   390 × 844 with 150 and 400 books, all three nudges on against all three off: at most +10 draw
   calls a frame, at most +0.5 MB of geometry, picture bytes within 5 %, no extra light on a
   phone, 0 draw calls behind the Dashboard. A nudge that breaks it is simplified first and
   dropped second, and Hanna is told; the budget is never widened.

# Rationale

Room settings are where every display switch already lives and need nothing from Sander; a
separate *Shelf nudges* heading keeps the panel readable and gives later looks an obvious
neighbour instead of a crowded list. Reusing the search glow makes the glow free on a phone.
Keeping transparency to the affected books avoids the cost of sorting the whole shelf.

# Consequences

- `Room` grows by three fields and `cleanRoom` by three reads; tests in `room.test.ts`.
- The panel grows by a heading and three rows; the designer keeps the sheet usable at 360 × 800.
- A darts look later adds its own part of the panel and its own field(s), under its own task.

# Guidance for agents

- Work out "which books glow", "which books are gaps" and "which books are in the spot" in one
  pure function in `src/lib/` with tests, including sleep reads, re-reads and standalones; the
  scene only reads its answer.
- No new lights, textures or per-book draws for the glow; measure before and after and write
  both numbers in the task.
- Don't put these in the decorations list, and don't let them reach the account or the server.
- The stack's camera offset lives in one place, is zero whenever the stack doesn't show, and is
  covered by a test; don't use it for anything else.

## Note (T-0153, 29 November 2026)

When the cosy room (T-0144) also lifts the camera on an upright phone, for the weather window
or the single frame above the case, there is still **one** lift: the larger of the stack's
offset and the cosy room's, never their sum, and zero when neither shows. It stays a vertical
shift only, as in §6.
