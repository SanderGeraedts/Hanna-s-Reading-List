---
id: T-0183
title: "Turn any finished book's cover into a real jigsaw, and hang finished ones on a gallery wall"
description: "A 🧩 Cover jigsaw card on the Games page: pick a finished book with a cover, choose 12/24/48 real jigsaw-shaped pieces that snap in near their spot; one puzzle in progress per device; finished puzzles hang framed on a drawn gallery wall (newest 30, on the device for now), tap to open the book."
status: Done
size: full
depends_on: []
decisions: [D-0136]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- Any finished book with a cover picture, any time; one puzzle in progress, kept on the device.
- Real jigsaw shapes (knobs and holes), 12, 24 or 48 pieces, scattered round the board, snapping in
  when close. Calm: no timer.
- Finished: framed on a gallery wall on the card (fancier frame for 48); tap a frame → the book.
- Saving: the gallery (book id + piece count + day) in the `games` field, newest 30, with a
  cleaner; old saves load. Covers are shown as images (CSS/SVG clip), not read into a canvas
  (covers come from other sites). No new npm package. Nothing on the server at Sander's home.

# Done when

Tests for piece cutting/snapping and the gallery cleaner; build passes; Hanna tries it on demo data.

# Notes

- **The gallery is kept on the device for now, not in the `games` field.** On this codebase the `games` field is only
  written while signed in with a server that keeps it (the games room, T-0171); signed out, on demo data or on a server
  without the field there would be nowhere to keep it (the extras entry is full, D-0136). Adding a `jigsaw` key to the
  room would touch the room's cleaner, merge, the server save and the move-back to the extras. Kept on the device
  instead (`hannas-reading-list:jigsaw-gallery`, newest 30, cleaned on every read), which is reversible: a later task can
  move it into the room with the other games. A different device or a cleared browser shows an empty wall.
- The puzzle in progress: `hannas-reading-list:jigsaw-progress` on the device (pieces in, and where loose pieces were left).
  Turning a phone to a wide screen (or back) scatters the loose pieces again; pieces already in stay in.
- Beyond the spec: a "Show a faint picture" toggle on the board (off at first); the keyboard puts a picked-up piece on
  the board at the first empty spot, the arrows move it a spot at a time and Enter puts it in only on its own spot; each
  piece's name says which row and column it belongs in (for screen readers); starting a new cover while another is
  half done asks first; the 12 frame is wood, 24 a white mount, 48 an ornate gold frame; frames of books no longer on the
  shelf are not shown (the wall keeps them).

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 developer: built src/lib/coverJigsaw.ts (grid per cover shape, seeded knob/hole cuts shared exactly by neighbours, snapping, scatter, progress + gallery cleaners) and src/components/games/CoverJigsawGame.tsx (picker, 12/24/48, SVG clipPath pieces over the cover image, pointer drag with snap, keyboard, gallery wall), card before Book post, never a dot. Checked in the local app (demo data, 390 px and 1280 px, dark theme + reduced motion): dragging a piece onto its spot snaps it in, keyboard finishes a 12 and a 48, frames hang on the wall. Gallery kept on the device (see Notes).
- Remaining: Hanna tries it locally on demo data (?demo=1&view=games&game=jigsaw).

# Test

```
pnpm exec vitest run src/lib/coverJigsaw.test.ts src/components/games/CoverJigsawGame.test.tsx src/lib/games.test.ts src/components/games/GamesPage.test.tsx
 Test Files  4 passed (4)
      Tests  33 passed (33)
pnpm exec vitest run (full)
 Test Files  523 passed | 2 skipped (525)
      Tests  6316 passed | 23 skipped (6339)
pnpm run build
 ✓ built in 3.54s (exit 0)
```
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
