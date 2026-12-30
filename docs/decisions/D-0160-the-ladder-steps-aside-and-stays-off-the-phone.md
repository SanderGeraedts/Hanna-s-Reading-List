---
id: D-0160
title: "On the phone the ladder and the Now-reading pile stay out of the 3D room; on a computer the ladder steps aside from the books she wants"
description: "Changes D-0134 §4 and §5 and D-0106 §6: no ladder, tray or pile on a phone (upright view, or a phone held sideways), with their two switches hidden there and their saved values kept; on a computer the ladder stands where it was last put, glides to the end of its rail when it covers a book she rests on, opens, finds, drags to or zooms in on, and rolls with the scroll again only after 0.6 m of scrolling; no added draw calls."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [bookshelf, room, phone, camera]
---

# Context

Hanna (28 December 2026, T-0284): the bookcase is the star of the room and nothing stands in front
of her books. The ladder with its pile (D-0134) covers about half of each shelf on a computer and
most of the top shelf on her phone. D-0134 §4 even sends the ladder to the book she opens and to
the part she zooms in on. On 4 December she had asked for the ladder on the phone as well; her
answer of 28 December replaces that.

# Decision

1. **Phone:** no rail, ladder, tray or Now-reading pile, and no pile on the case's top either. The
   books of the pile stand in their own places with their paperclip. The two switches for them are
   hidden in the 🎨 panel there; what she saved is never rewritten.
2. **Computer:** the ladder and its pile stay. The ladder steps aside, to the end of its rail with
   the larger gap, when it covers (as the camera sees it, tray included) what she wants: a book she
   rests the pointer on, opens, finds or drags to, or the middle of the view when zoomed in.
3. It then stays there, as after her own drag, until she scrolls 0.6 m. No timer brings it back.
4. Everything else in D-0134 and D-0106 stands, and the room's switch turns ladder and pile off
   together as before.

The rule's numbers are in T-0284's *Design*. The exact behaviour in 2 and 3 was picked by the team
while Hanna slept; she confirms it in the local app.

# Rationale

The pile's books are copies, so leaving them out on the phone loses no book. One rule ("it covers
what she wants, so it steps aside, and stays") avoids a ladder that chases or flees the pointer.

# Consequences

- On a phone the camera, crown and scene are a little lighter.
- A new bookcase (T-0285) must keep the rail free of its cornice, posts and light strips.

# Guidance for agents

- The rule lives in `src/lib/libraryLadder.ts`; the scene only tells it what she wants.
- The ladder's parts are merged by material. Never add a draw call for it.
- Pointing at the ladder, the tray or a pile book never sends the ladder away.
