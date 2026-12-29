---
id: D-0151
title: "Every pop-up is one frame, on paper: title left, × right, main button last, and the back button closes it"
description: "All pop-ups are drawn by `src/components/Dialog.tsx`, with the same head, foot and ways to close; a pop-up the app shares is always paper, also when a world opens it, and one that only a world or game opens stays walnut until that page's own task. Narrows D-0149 on that point; the browser's own yes/no is not used."
status: Accepted
date: 2026-12-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [look, design-system, pop-ups]
---

# Context

The app had two kinds of pop-up and four one-offs: a card in the middle and a sheet that on a
computer stood in the bottom left corner, with the title, the close button and the main button in
different places, and some that let the Tab key walk into the page behind. None closed with the back
button: it left the page, or the app. Hanna asked for one consistent look (28 December 2026, T-0291).

D-0149 says a pop-up opened from a world keeps the walnut cards as a whole. The same pop-up then
looks different depending on where she opened it. D-0149 still holds otherwise and stays Accepted;
only that point gives way to this record.

# Decision

1. **One frame.** Every pop-up is `Dialog` (`src/components/Dialog.tsx`), on the browser's own
   `<dialog>`: title at the top left, one round × of 44 by 44 at the top right, ‹ only in a second
   step, only the middle scrolls, the buttons stand still at the bottom with the one main (lilac)
   button last. From the bottom of a phone, in the middle of a computer, in three widths.
2. **Closing** goes by ×, Escape, the back button, or a press that begins and ends beside it. The
   focus starts on the title, or on a field marked `data-autofocus`, stays inside, and goes back to
   what opened it.
3. **The back button closes the top pop-up,** and the page stays where it was. Each open pop-up has
   an entry of its own in the browser's history (`src/lib/popups.ts`), without a change of address.
4. **A pop-up the app shares is always paper,** also when it is opened from a world. One that belongs
   to one world or game (`walnut`) keeps its walnut cards until that page's own task: T-0292 for the
   worlds, T-0296 for the games and Darts.
5. **Beside the thing she is changing** it is a `SidePanel` (the 🎨 room, her dog, the open book): the
   same head and closing, no veil, and the page stays usable. **Over the whole screen,** for a story
   or the journal, it is `FullScreen`: the same behaviour, its own picture.
6. **The browser's own yes/no is not used.** `useAsk` asks on a card of the app: "Keep it", × and
   Escape change nothing, and the button that removes is never the one Enter presses.
7. **Exceptions** stand in `OWN_FRAME` in `src/lib/popupGuard.test.ts`, each with its reason and its
   task. The list only gets shorter.

# Rationale

The browser's own `<dialog>` keeps the Tab key inside, makes the page behind quiet and lies over
everything, so none of that has to be written, or forgotten, per pop-up. A pop-up that looks the
same wherever it opens is easier to recognise than one that takes the look of the page behind it.

# Consequences

- A new pop-up costs a title, its content and its buttons; it brings no width, corner, shadow, focus
  trap or key listener of its own.
- While a pop-up is open, messages on the page behind are not read out: what a pop-up has to say, it
  says inside itself.
- A `<dialog>` lies over everything whatever its `z-index`: something that must show over it needs
  the browser's top layer too, as the sparkles do (`popover="manual"`).
- Nothing in how the shelf is saved changes.

# Guidance for agents

- Use `Dialog`, `DialogFoot`, `SidePanel`, `FullScreen` or `useAsk`. Never write `<dialog`,
  `aria-modal`, `role="dialog"` or `window.confirm` somewhere else: `popupGuard.test.ts` fails.
- `onClose` runs for every way of closing. Save there what must be kept when she closes early.
- Buttons for the whole pop-up go in `DialogFoot`, the main one last and at most one. A button for one
  row stays by its row, plain.
- An answer that also opens a page: close and navigate in the same go, not a moment apart, or the
  back button's entry is taken away after the page's own came.
- Never write `popup` in `history.state` yourself, and leave `popups.ts` alone unless its tests and a
  try in the browser cover the change: it touches Back on every page.
- `walnut` is only for a pop-up that nothing but one world or game opens. Don't add it to a new one.
