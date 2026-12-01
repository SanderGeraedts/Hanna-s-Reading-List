# BOOKS B "life on the shelf": UX review after the build

Reviewed 2026-12-01 on branch `books-b-2026-11-30` against Hanna's choices in
`docs/handover-2026-11-29.md`, "How the books look" (Piles, Leaning, Bookends, slim CD case,
just-read face-out, reading-now pulled out, DNF bookmark, drop-in, sag). Looked at the
developer's final screenshots (desktop 1280, phone 390, "All", "To read", zoomed) and one
close-up of my own of the slim CD case on the phone (`/?demo=1`).

## Verdict: SEND BACK (one change)

### Must change before it passes

1. **The slim CD case does not read as a CD case.** On the phone (first row, next to
   "The Meadow River") it shows as a plain pink slab in exactly the same colour as the book
   it leans on, with no title and no plastic look, so it reads as a thin book or a loose
   sheet that has fallen over. Hanna chose "the paper book, with a slim CD case leaning next
   to it", and CD cases "stand spine out like books (thin plastic spine with title)".
   Change it so that at phone size it is clearly a CD case:
   - the face she sees is clear, glossy plastic over the cover (the cover picture, or the
     book's colour as an insert set a few millimetres in from a clear plastic rim), not a
     solid coloured block;
   - its thin spine carries the title (or at least a small "CD" / headphones mark) in the
     same style as the BOOKS A audiobook CD cases, so the two look like one family;
   - it must stand out from the paper book next to it: a lighter, see-through edge or a
     visibly different tone, so two pink objects don't merge into one.
   Check: in a 390 px phone screenshot of `/?demo=1`, a person who has not been told can
   say "that's a CD case" for the item next to "The Meadow River".

### What matches

- **Alive but tidy:** yes. Rows keep a real-shelf rhythm; the leaning is gentle (one book per
  row end, against its neighbour, never into empty air) and the tiny tilts don't make rows
  look messy.
- **Gap piles:** only where a row really ends with room (seen in "To read" on desktop: two
  books flat, bigger at the bottom, spines facing her, well clear of the shelf above). Full
  rows ("All") have none, and decorations still fit. On the phone "To read" row there is no
  pile because the fox decoration takes the room; that follows the rule.
- **Bookends:** the pastel cat reads clearly as a cute animal bookend on desktop, with its
  plate standing upright on the board, not floating.
- **Just-read face-out:** "Dragon Saga 1" stands face-out in the second row on desktop, sits
  on the board, cover readable, clears the shelf above.
- **Leaning and titles:** no title is hidden; a leaning spine (e.g. "The Harbour Garden",
  "The Letters Stone", "The Meadow Velvet") is still readable.
- **Nothing floats, clips or overlaps** in the screenshots: books, pile, bookend and
  face-out book all rest on the board; no book pokes through the shelf above or the sides.
- **Shelf sag:** not visible at normal zoom, which is what "barely" asked for.
- **Phone at 390:** fits, nothing spills sideways, the zoom buttons and the book button
  don't cover anything new.

### Not checked in stills (Hanna's local test)

These move or depend on her data, so a still can't show them; Hanna checks them when she
tests locally:
- a newly added book dropping in, and a batch "raining" in, with a tap to skip;
- tapping a book: its neighbours tip into the gap and straighten when it goes back;
- the reading-now book pulled out a little (the soft glow and bookmark still there);
- the DNF book with an old bookmark sticking out;
- earned bookends (dog at "Best friend", darts trophy, series cup, grown creature).

## Follow-ups (not blocking)

- Desktop "All": bookends only appear where a row has room, so on a full shelf she may see
  none. If Hanna wants to see them more often, ask her; don't change it unasked.
- The "Badge unlocked" toast covers the lower right of the shelf on the phone while it
  shows; existing behaviour, not BOOKS B.
- Still to build later, as agreed: Up next ribbons, shelf labels, souvenirs and their
  switch, dust and the "Tidy shelf" badge.

## Log
- 2026-12-01 ux-designer: reviewed: SEND BACK (slim CD case doesn't read as a CD case)

## Re-review after the fix (commit ff3f3bf): PASS

Looked at the developer's screenshots `cd3-phone`, `cd3-phone-full` (390 px) and
`cd2-desktop`, `cd2-desktop-full` (1280 px).

- The slim case next to "The Meadow River" now reads as a CD case at phone size: a pale,
  see-through case with a rim and shine, dark hinges at the top, and the cover showing inside.
  It no longer blends into the pink book it leans on.
- It leans gently, rests on the board and clips nothing. It doesn't cover the titles on either
  side, on the phone or on desktop.
- On desktop, at normal zoom, it shows as a pale sliver between two books. That's fine: it
  only needs to read clearly when she looks closer.

Follow-up (not blocking): the "CD" mark and title on the case's spine are too small to read at
390 px without zooming in. The case still reads as a CD case from its shape and plastic.
Ask Hanna during her local test whether she wants it a little bigger.

- 2026-12-01 ux-designer: reviewed: PASS (slim CD case fixed; motion and earned items left for Hanna's local test)

## Tester

Tested 2026-12-01 on `books-b-2026-11-30` at 10330c3, locally only (no push, no preview, no
POCKETBASE_URL set, dev server on port 3026 with `?demo=1`).

### Verdict: SEND BACK (two reasons)

1. **The drop-in can't be seen: it plays behind the Add dialog.** A new book's drop starts
   the moment it is added (`drops` in `BookshelfScene.tsx`, waiting `i × 0.14 s` and then
   falling from `DROP_HEIGHT` 0.5 m, about 0.4 s). The Add dialog stays open after adding: it
   asks "How I have it", and after Skip it goes back to the empty form for the next book.
   So the fall is over behind the darkened, blurred overlay before she closes it.
   To see it: `/?demo=1` at 1280×800, + Add book → Manual → type a title → Enter. Wait 3 s,
   Skip, close with Escape. In a screenshot 60 ms after closing, the new book already
   stands in its place at the end of row 2, and nothing falls. Three books added the same way
   (the "rain") were also already lying in their pile when the dialog closed. Scanning a batch
   uses the same dialog, so the rain is hidden there too. Fix idea: start the drops once the
   dialog has closed (or whenever the shelf can be seen), not when the book is added. Add a
   test that a book added while the dialog is open still drops after it closes.
2. **On a desktop, the just-read face-out or a slim CD case can add a whole shelf, and then
   every book looks up to 25 % smaller.** `fitShelf` picks the case for the screen from
   trial layouts that leave life on the shelf out. The real layout then adds the face-out
   width and the CD cases, which can push the last book onto a new row. The camera has to
   back off to show the taller case. Measured with throwaway tests (deleted afterwards),
   16:9 screen, the room's decorations, shelves of 20 to 300 books:
   - one finished book (the just-read face-out, for a week) adds a row on **102 of 281**
     shelf sizes; on those, the books draw **25 % smaller**;
   - a single paper + Storytel book (one slim CD case) adds a row on **37 of 281** sizes;
   - one paper + audio book in 7: 120 books go from 3 → 4 rows (camera distance 1.728 →
     2.291, books 25 % smaller), 200 books 20 % smaller, 400 books 14 % smaller; on the phone
     400 books go from 44 → 51 rows (more scrolling, nothing breaks).
   The demo shelf (67 books) happens not to cross a row, so the screenshots don't show it.
   This undoes #39 ("the whole case in view, books as large as they can be") for a week after
   every finished book on about a third of shelf sizes. The developer's own test ("no shelf is
   added") only covers `life = {}` with no CD books and no just-read book. Fix idea: let
   `fitShelf`'s trial layouts count the same face-out and CD cases (or reserve their width),
   and test that the layout with life has as many rows as `fit` planned, for a just-read book
   and a few CD books.

### Commands, run once

The worktree was already installed, and the lockfile is unchanged on this branch.

```
$ pnpm exec vitest run
 Test Files  354 passed | 2 skipped (356)
      Tests  4400 passed | 23 skipped (4423)
   Duration  76.91s

$ pnpm exec tsc --noEmit -p .
tsc exit 0

$ pnpm exec harness check
✓ tasks: 120 tasks, index in step
✓ decisions: 117 records, index complete, 4 overrules valid
✓ engineers: 2 listed
✓ generated files: current
```

The new tests on their own, three shuffled runs:

```
$ pnpm exec vitest run src/lib/shelfLife.test.ts src/lib/shelfLayout.life.test.ts src/components/ShelfLife.test.ts --sequence.shuffle --sequence.seed=<seed>
seed 7919:  Test Files 3 passed (3)  Tests 42 passed (42)
seed 15838: Test Files 3 passed (3)  Tests 42 passed (42)
seed 23757: Test Files 3 passed (3)  Tests 42 passed (42)
```

### What I tried, and what held

- **Nothing is saved:** no field is added to `Book`, and `git diff 9e9bf4a..HEAD` never writes
  `pose` (it only reads it). Throwaway test: for 2 to 400 mixed books on four screen shapes,
  `JSON.stringify(books)` is the same before and after the layout. Her own face-out or flat
  pose wins over the just-read face-out and the piles (developer tests, rerun).
- **Untouched files:** `git diff 9e9bf4a..HEAD --stat -- src/lib/shelfMerge.ts src/server deploy src/lib/library.ts`
  is empty.
- **Odd shelves** (throwaway test on phone 390, 16:9, a very narrow 0.46 and a very wide 2.2
  screen; 48 cases, all passed): an empty shelf with earned bookends; 1 book (plain, paper +
  Storytel, reading, flat); 2/3/5/13/40/120/400 mixed books (reading, DNF, read, face-out,
  flat, every 7th paper + Storytel, a just-read book, all four earned bookends); a "To read"
  view of 7; a series of 10 with a divider and a nook; and 80 books that all have a CD case.
  In every case nothing goes past the case's sides or above the shelf over it (piles,
  bookends, CD cases and leaning books measured rotated). No bookend or CD case overlaps a
  decoration, nook or divider. The mug (with and without a current book) and the Advent
  wreath's shelf spot never land on a bookend, CD case or leaning book.
- **In the browser** (desktop 1280×800, phone 390×844, `?demo=1`, 20 s wait), no page errors:
  - Taking out "The Glass Velvet": "The Tide Lantern" tips into the gap. The CD case and
    "The Meadow River" stay put, and everything stands straight again after Escape.
  - Three books added one after another went into a gap pile on the empty bottom shelf,
    with a leaning book and a pastel cat bookend, all resting on the board. That part is
    good, but see reason 1: the fall itself was hidden.
  - The slim CD case next to "The Meadow River" reads as a pale case at both sizes.
- **Phone 390:** `scrollWidth` 390 = `clientWidth` 390 (1280 = 1280 on desktop), so there is
  no sideways scroll.
- **Speed** (`node scripts/measure-shelf.mjs --url=http://localhost:3026 --views=phone --formats=mixed`,
  on the dev server, not a build):

  | books | detailed | draws/frame | picture MB | geometry MB | contexts lost | draws behind Dashboard |
  |---|---|---|---|---|---|---|
  | 150 | on  | 87 | 14.68 | 1.156 | 0 | 0 |
  | 150 | off | 86 | 14.68 | 1.046 | 0 | 0 |
  | 400 | on  | 85 | 10.99 | 1.084 | 0 | 255 |
  | 400 | off | 84 | 10.99 | 0.824 | 0 | 252 |

  The draws match the developer's 87. Picture memory was 14.68 MB at 150 books, against the
  developer's 11.3 MB (400 books gave 10.99 MB). The 400-book runs got only 3 frames in 3 s on
  the dev server, and they counted draws behind the Dashboard. Both are probably the unbuilt
  dev server. Before handing over again, the developer should compare them on a build against
  9e9bf4a.

### Still for Hanna's local test (unchanged)

The earned bookends with her own data, the DNF bookmark and the pulled-out reading book in
motion, and whether the "CD" mark should be bigger.

- 2026-12-01 tester: sent back: the drop-in plays hidden behind the Add dialog; the just-read face-out and slim CD cases can add a shelf on desktop and make every book up to 25 % smaller

### Re-check after the fix (commit ecedb6f): PASS

I re-checked only the two send-back points.

```
$ pnpm exec vitest run src/lib/shelfLife.test.ts src/lib/shelfLayout.life.test.ts src/components/ShelfLife.test.ts --sequence.shuffle --sequence.seed=<seed>
seed 7919:  Test Files 3 passed (3)  Tests 48 passed (48)
seed 15838: Test Files 3 passed (3)  Tests 48 passed (48)
seed 23757: Test Files 3 passed (3)  Tests 48 passed (48)

$ pnpm exec vitest run
 Test Files  354 passed | 2 skipped (356)
      Tests  4406 passed | 23 skipped (4429)
   Duration  81.27s

$ pnpm exec tsc --noEmit -p .
tsc exit 0

$ pnpm exec harness check
✓ tasks: 120 tasks, index in step
✓ decisions: 117 records, index complete, 4 overrules valid
✓ engineers: 2 listed
✓ generated files: current
```

1. **Drop-in, fixed.** On the dev server (`?demo=1`, 1280×800, 20 s wait) I added a book
   with Manual → Enter → Skip, waited 3 s with the dialog open, and closed it with Escape.
   About 100 ms after closing, the new book hangs in front of the top row. By about 430 ms it
   stands in its place at the end of row 2, next to the koala. The three books added after
   that also fell after the dialog closed, as one pile onto the bottom shelf, with the cat
   bookend there. No page errors.
2. **No extra shelf, fixed.** I reran my own throwaway check, with the room's decorations,
   which the developer's test leaves out. It covered 20 to 300 books on 16:9, a narrow 0.46
   screen and the phone, with one just-read book, and with every 7th book paper + Storytel
   plus a just-read book. Result: `GREW 0`, so no extra shelves. At 76 books on 16:9, the
   size that used to gain a shelf, it stays 3 rows, and the just-read book stands instead of
   facing out. The test file is deleted.

Follow-ups for Hanna, not blocking:
- On a tight desktop shelf the extras give way. At 120 books with every 7th paper + Storytel,
  0 of the 18 slim CD cases show, and the just-read book stands. She keeps big books, but may
  not see the CD case or the face-out on a full shelf. Ask her if that's all right.
- Books added one after another in the dialog fall together as one pile when it closes, not
  one after another like rain. Only books that arrive together (a scanned batch) wait their
  turn. I didn't check the scan batch in the browser.

- 2026-12-01 tester: passed (re-check of ecedb6f: the drop-in now falls after the dialog closes; the face-out and CD cases add no shelf)
