# UX review: BOOKS A, "the books themselves" (30 November 2026)

Commits 0cd8b43..f62068c on branch `books-a-2026-11-30`. Judged against Hanna's choices in
`docs/handover-2026-11-29.md` ("How the books look", BOOKS A) and what bothered her: the books
were "too plain/flat, colours look off, all too similar".

Looked at: the developer's screenshots (shelf at 1280×800 and 390×844 in the evening; close-ups
of a hardcover, the 1847 classic, both turned to the page edges, the Storytel CD case and an
e-reader), plus four of my own on the demo shelf at 1:00 in the afternoon: the shelf in
daylight, and the "Redo colours from covers" preview at 1280 and 390 and the done/undo state at
1280 (with six demo books given plain two-colour cover pictures, because the demo has none).

## Verdict: PASS

Nothing blocks Hanna's local test. The CD case (follow-up 1) is the one thing I would fix before
pushing, if Hanna agrees when she sees it.

## What matches

- **Richer, still tidy.** The spines now have two-tone bands, gold lettering, series numbers and
  cream page tops, and the warm strip under each shelf board lifts the rows, both in the evening
  and in daylight. Heights vary visibly (roughly pocket book to tall hardcover), a series stands
  at one height, and both rows still read as a neat real shelf. Nothing pokes into the shelf
  above.
- **Titles readable.** On the phone every spine title and author is clearly readable (The
  Meadow River, The Glass Velvet, The Lantern Isles 1 …). At 1280 they are as small as before
  and still legible when zoomed. The lighter bands don't run over the title.
- **Page edges and old paper.** Turned, the hardcover shows clean cream pages and the 1847
  classic shows warmer, yellower pages. Clearly different, as she asked.
- **No-cover design.** The book's colour, title and author in serif type inside a thin gold
  frame, with a small genre ornament (sword, quill, magnifying glass). It looks designed, not
  empty.
- **E-reader.** The green fabric weave, the dark strap across the lower part and the cover on a
  framed screen read as an e-reader in a fabric case.
- **Redo colours flow.** It's in "Your room" under Books, below "Detailed books". After the
  press it says "Looking at your covers… n of m", then "6 books get new colours. Tap a book to
  keep its own colours." with each book shown as a little spine, old → new, with the band. A
  tapped book dims and keeps its colours, and the count follows ("Use the new colours (5)").
  "Keep my colours" changes nothing. After using them: "5 books have new colours. Undo". The
  shelf only changes when she presses (D-0027). At 390 the panel is a bottom sheet and the
  pairs fit on one row with nothing cut off.
- **390.** Nothing broken: the spines, the books lying on top of the case and the room sheet
  all fit. The empty right half of the top row is the existing layout (the piles that fill
  gaps come in BOOKS B).

## What differs (not blocking)

- **The CD case doesn't look like see-through plastic.** In close-up it is a square with a dark
  hinge and a slightly faded cover. The shape works, but there is no clear plastic edge or
  shine, so it could pass for a square picture book. Hanna asked for "square, see-through
  plastic, cover inside". The faded look also lowers the contrast of the title on the cover.
- **The redo preview has no "before / after" labels.** The arrow makes it understandable, but
  the pairs are small (about 10×35 px per spine), and a kept pair only dims.
- **Leather and cloth can't be judged from screenshots.** The classic reads as an orange plain
  cover at this size. Grain and weave need Hanna's own close-up on her screen.
- **The demo can't show the better colours from covers**, because demo books have no cover
  pictures. Its spines stay in the demo palette (reds, greens, golds), which still looks a bit
  alike. The real test of "colours look off / all too similar" is Hanna pressing Redo colours
  on her own shelf.

## Follow-ups

1. **CD case:** add a visible clear plastic rim (a lighter edge around the front and a soft
   highlight across the case) so it reads as a jewel case from a distance, and keep the cover
   underneath at full strength so its title stays readable. Recommended before push.
2. **Redo preview:** a small header above the pairs ("Now → From the cover"), and a little
   "kept" tick or label on a kept pair instead of only dimming it.
3. **Hanna's local check:** on her own shelf, press Redo colours and judge whether the colours
   now look right; look at a classic and a hardcover in close-up for leather and cloth; find her
   Storytel and e-book books on the shelf and check they stand spine-out with a readable title.
   I couldn't confirm the shelf view of a CD case or a thin-book strip from these screenshots.
4. **Not from BOOKS A, noticed:** the "Missing details" button in the top bar has pale yellow
   text on a nearly white background and is almost unreadable in every shot. That's an existing
   style and belongs in its own small fix.
5. Pressing Redo colours can unlock the secret "Rainbow" badge straight away (seen in my
   done-state shot). Harmless, but Hanna may wonder why it appeared.

- 2026-11-30 ux-designer: reviewed: PASS (CD case plastic recommended before push)

## Tester (30 November 2026)

Branch `books-a-2026-11-30` at e410678 (commits 0cd8b43..e410678), local only: no push, no
pull request, no Netlify, no production backend (`.netlify` has no site link, `vite.config.ts`
keeps `environmentVariables: { enabled: false }`, no `POCKETBASE_URL` set).

### Verdict: PASS

Nothing blocks Hanna's local test. Notes below are for her look, not for a send-back.

### Commands, run once

- `pnpm exec vitest run`:
  `Test Files 1 failed | 349 passed | 2 skipped (352)`, `Tests 1 failed | 4345 passed | 23 skipped (4369)`.
  The one failure is `HolidaySuitcase.test.ts` (`TypeError: CHAIR_AT is not a function`), the
  known unrelated file fixed elsewhere; ignored as agreed.
- `pnpm exec tsc --noEmit -p .`: exit 2, only
  `HolidaySuitcase.test.ts(7,10): ... no exported member 'CHAIR_AT'` and
  `(9,10): ... no exported member 'BASKET_BACK'`: the same known file. Nothing from BOOKS A.
- `pnpm exec harness check`: `✓ tasks: 120 tasks, index in step`, `✓ decisions: 117 records,
  index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current` (exit 0).
- New and changed tests (BookMesh.looks, BookPanel.signed, RecolourBooks, bookLooks, colours,
  cover, listening, merge, recolour, shelfLayout.poses), 3 shuffled runs (seeds 11, 222, 3333):
  each `Test Files 10 passed (10)`, `Tests 304 passed (304)`.

### Tried to break it

- **Data safety.** Nothing touches `shelfMerge.ts`, `server/shelf.ts`, `deploy/nas/`,
  `.github/` or `netlify/` (`git diff 04dd002 --name-only | grep ...`: no match). The new
  fields `accent`, `signed`, `badgeColor` are optional on `Book`; there is no load-time
  whitelist that could drop them. In a throwaway test (removed afterwards): an older shelf
  parsed from JSON without them draws (`spineParts`, `bookKind`, `badges` don't throw); the
  server merge (`mergeIntoServer`) keeps all three; merging duplicates keeps the kept copy's
  band and `signed` from either copy, and leaves no `accent` key in JSON when neither had one.
  `shelfMerge.test`, `merge.test`, `roomExtras.test`, `RoomExtras.test`,
  `ownChallenges.extras.test`: 6 files, 60 tests passed with it.
- **Redo colours, end to end in the browser** (390×844, dev server, demo shelf of 20 odd books,
  7 with plain two-colour cover pictures): preview "7 books get new colours … Now → From the
  cover"; **Keep my colours**: stored shelf unchanged (`true`); **Use the new colours**: changed;
  closed the panel (Escape), reopened, **Undo**: stored shelf identical to before (`true`);
  Redo again then Keep: unchanged (`true`); no page errors. The shelf changes only on her press
  (D-0027): the other colour call sites are a new book, her cover choice, Storytel import of new
  books; no effect recolours on its own. `updateBook` uses a functional update, so the loop of
  patches can't lose one.
- **Rainbow badge.** Throwaway test: a shelf that has earned Rainbow and is recoloured to dull
  brown keeps it; a recolour after a recolour keeps the first `badgeColor`; undo restores the
  colours and the badge. Together with the developer's test (not earned by recolouring) it is
  neither earned nor lost by the button. In the browser the finished book got
  `badgeColor` = its old colour (`zero:#bc3b3f:#d1d1d1:#7b2d26`).
- **Book types.** `audiobook` and Storytel-only → CD case, `ebook` → e-reader,
  paperback + Storytel → paper, hardcover + ebook → paper. The phone measurement shot shows
  the CD cases on the shelf with their "1 CD"/"7 CD" labels.
- **Odd books.** No pages, 1 page, 3000 pages, negative pages, 0 and 1e9 minutes, e-reader:
  every size finite, shorter than a shelf row, thickness 0 < t ≤ 0.075. A 1-page book is a thin
  strip with an initial, 0 pages isn't. A series of 10 stands at one height (screenshot: Saga
  Book 1–4 level), number 10 shown. A wish gets no creases.
- **Phone, 390 px.** `scrollWidth/clientWidth` 390/390 on the shelf and with the room sheet and
  redo preview open: no sideways scroll. Spine titles readable; the redo pairs wrap to a second
  row without cutting off.
- **Measurement**, `node scripts/measure-shelf.mjs --url=http://localhost:3015 --views=phone
  --formats=mixed` (against the dev server, not a build, by agreement):

  | books | detailed | draws/frame | picture MB | geometry MB | textures |
  |---|---|---|---|---|---|
  | 150 | on | 86 | 12.14 | 1.154 | 31 |
  | 150 | off | 85 | 13.66 | 1.031 | 31 |
  | 400 | on | 84 | 10.99 | 1.083 | 31 |
  | 400 | off | 83 | 10.99 | 0.823 | 31 |

  Texture memory 11.0–13.7 MB, inside the developer's 11–14 MB: not flagged. Draws 83–86, a
  few above the developer's 75/83 (dev server instead of a build may explain part); contexts
  lost 0. At 400 books `drawsBehindDashboard` was 252/249 (swiftshader managed only 3–4 frames
  in 3 s); worth one look next to a build-based run, not a blocker.

### For Hanna's look (not blocking)

- A very long title on a thick 3000-page hardcover shrinks to unreadably small type on the
  spine (seen at 390). Ordinary titles are fine.
- The things the UX review already listed for her own shelf: Redo colours on her real covers,
  leather/cloth up close, her Storytel and e-book books on the shelf.

- 2026-11-30 tester: passed (local; HolidaySuitcase.test.ts ignored, fixed elsewhere)
