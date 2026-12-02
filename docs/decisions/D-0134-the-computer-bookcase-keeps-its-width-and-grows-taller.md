---
id: D-0134
title: "On a computer the bookcase keeps a readable width and grows taller, the view scrolls up and down it from the floor, and a rolling ladder carries her Now-reading books"
description: "Replacing the desktop part of #39 (the case that widened on big screens, 'the bigger bookcase'): on a computer the case is 25 to 30 average books wide for the screen's width and adds shelves, never width; the camera frames the case's width with the room beside it and the mouse wheel, a swipe or a wall drag scroll the view from a strip of floor (where it starts) to the case's top; search, filters and an opened book scroll to that book's shelf; a rolling library ladder on a brass rail shows when the case is taller than the screen, with her Now-reading books on a tray; the window beside the case grows tall with it. The upright phone is unchanged."
status: Accepted
date: 2026-12-02
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [shelf, camera, room]
---

# Context

On 1 December the computer's bookcase grew wider with her library (#39's `fitShelf` picked the
width that showed the books largest, up to 4 m, "the bigger bookcase"). Hanna's screenshot on
2 December: on a computer the case spread very wide with four rows, the camera framed it in the
top half of the screen with empty floor below, and the spines were too small to read. She
decided what the computer view should be instead, on 2 December 2026.

# Decision

1. **A fixed, readable width.** On a computer (and a phone on its side: any screen wider than
   0.8 : 1) the case is as wide as 25 to 30 average books (a 280-page paperback, 3.7 cm with its
   gap): as many as keep an average spine at least 26 px wide on screen, between 25 and 30, in
   5 cm steps (`src/lib/tallCase.ts`, `booksPerShelf`, `tallCaseInnerWidth`). More books add
   **shelves**, never width. The books no longer change the width.
2. **The view fills the screen.** The camera frames the case's width and the room beside it (her
   basket, in December the lemon tree, the tree or fireplace on the right), never its height.
   The case has at least as many shelves as fill the view from a strip of floor (where every
   floor piece is in view) up to the header (`rowsToFill`), so a small library leaves no half
   screen of empty floor.
3. **Scrolling.** When the case is taller than the view, the mouse wheel, a swipe and a drag on
   the empty wall move the view up and down along it, between the floor strip and the case's top
   under the header (`frameCase`'s `scroll`). Zoom stays on the + / − buttons, pinch and
   Ctrl+wheel. The view **starts at the bottom**, with the room on the floor in view, and stays
   there while the shelf loads until she moves it. A search, a new filter or bookcase, and
   opening a book scroll the view to that book's shelf.
4. **The rolling ladder.** While the case is taller than the screen (it has more shelves than
   fill the view) a low-poly wooden ladder hangs on a brass rail across the case's top. It rolls
   along the rail with the scroll (left at the floor, right at the top), to the part in view when
   zoomed in, and to the book she opens; eased, or a jump with reduced motion
   (`src/lib/libraryLadder.ts`). It never takes a click.
5. **Her Now-reading books on the ladder** (Hanna, 2 December): while the ladder shows, the
   Now-reading stack (D-0106 §6) rides on a small wooden tray hooked onto the ladder, as a lying
   stack with the book she read most recently on top (its latest reading-log day, else the day
   she started it, else when it was added; `trayOrder`). The tray hangs a little below the
   middle of the view, so it follows the scroll and the ladder. A tap opens the book as before.
   Without the ladder, and on a phone, the stack lies on the crown as before.
6. **The window grows with the shelf** (Hanna, 2 December): the weather window beside the
   computer's case is a tall rectangle, its sill where it was (above the lamp and her basket),
   its top a little below the case's top, at least 30 cm high and at most 30 cm wide, with a bar
   between panes of about 30 cm and curtains that grow with it (`tallWindow`).
7. **The upright phone is unchanged**: its narrow case, its scroll from the top shelf and the
   🐾 button.
8. Drawn only: nothing new is saved, nothing changes on the server.

# Consequences

- The computer's books are larger on screen than on the wide case (about 26 px an average spine
  on a 1920 px screen, 16 to 19 px on a laptop, where + brings them closer), and a full library
  scrolls instead of shrinking.
- On the narrow case the holiday suitcase stands further forward, right of the toys, and the
  camera keeps 1 cm more floor in view for it.
- `fitShelf` no longer depends on the books; the scene raises its `minRows` to fill the view.

# Guidance for agents

- Size and framing on a computer: `src/lib/tallCase.ts` and `frameCase` in
  `src/components/cameraAim.ts`; the scroll range is `frameCase(...).scroll`. Keep the room's
  floor pieces inside `ROOM_REACH`, or the floor strip will cut them off.
- Anything new drawn on the case's top on a computer also has to work on a case three to nine
  shelves tall, and must not assume the whole case is on screen.
- The ladder and tray: `src/components/LibraryLadder.tsx`; which books ride on the tray:
  `trayOrder` in `src/lib/libraryLadder.ts`.
