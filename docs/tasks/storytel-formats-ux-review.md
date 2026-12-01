# UX review: Storytel in two (🎧 listen and 📖 read)

Reviewed by the ux-designer on 30 November 2026, on commit b05b97f, against what Hanna asked
for: "Storytel 🎧 listen" (counts time, CD case, the import's default) and "Storytel 📖 read"
(counts pages, e-reader). Both ticked: the e-reader, by pages. A paper copy plus 📖 read: the
paper book.

## Verdict: PASS

## What I looked at

- **390 wide** (the screenshot from the build): under *How I have it*, "✓ Storytel 🎧 listen"
  and "Storytel 📖 read" sit side by side on their own row, between Audiobook and From the
  library. The headphones and the book make the difference clear at a glance, and the
  ticked chip has the same tick and outline as every other choice.
- **1280 wide**, `/?demo=1`, dev server: on a paperback ("The Fox Tide") I ticked
  "Storytel 📖 read". Its chip turned to "✓ Storytel 📖 read"; the length stayed in pages
  (368 pages), and the shelf kept showing the paper book, as the rule says a paper copy wins.
- **Keyboard and screen reader:** both chips are buttons named "Storytel 🎧 listen" and
  "Storytel 📖 read" with `aria-pressed`; Space on the focused 📖 read chip turned it off and on
  again.
- **Shelf look** (from the code and its tests, 18 passing): only 📖 read, or 📖 read with
  🎧 listen, is the fabric e-reader counted in pages; only 🎧 listen is the CD case counted in
  time; any paper copy stays the paper book. An old Storytel book shows 🎧 listen ticked, and
  the Storytel import adds 🎧 listen but not to a book she marked 📖 read.

## Differences (none block the pass)

- At 1280 the two Storytel chips are not side by side: "Storytel 🎧 listen" ends a row after
  Audiobook and "Storytel 📖 read" starts the next one. They still read clearly. If Hanna would
  like them together, a later small change can keep the two on one row; not needed now.

## Log

- 2026-11-30 ux-designer: reviewed: PASS

## Tester

Tested by the tester on 30 November 2026, on commit 5368ce2 (code in b05b97f), locally only:
nothing pushed, no pull request, no Netlify, no account server (the dev server ran signed out
on the `?demo=1` shelf).

### Verdict: PASS

### Commands and their output

- `pnpm install --frozen-lockfile`: `Done in 835ms using pnpm v10.34.9` (lockfile and
  `package.json` unchanged by these commits).
- `pnpm exec vitest run`: `Test Files  353 passed | 2 skipped (355)`,
  `Tests  4376 passed | 23 skipped (4399)`.
- `pnpm exec tsc --noEmit -p .`: no output, exit 0.
- `pnpm exec harness check`:
  `✓ tasks: 120 tasks, index in step`, `✓ decisions: 117 records, index complete, 4 overrules valid`,
  `✓ engineers: 2 listed`, `✓ generated files: current`.
- The new and changed tests (`src/lib/storytelRead.test.ts`,
  `src/components/BookPanel.storytelFormats.test.tsx`, `src/components/AddFollowUp.test.tsx`),
  three runs with `--sequence.shuffle`, seeds 11697, 17964 and 29748: each
  `Test Files  3 passed (3)`, `Tests  29 passed (29)`. No retries, no flaky results.

### What I tried

- **Older shelves:** a book saved with the old single `format: 'storytel'`, and one with only a
  Storytel id and no formats, both load as `['storytel']`: CD case, counted by time, listen-only,
  in the audio pile, reminder `~343 pages (10 h)`. Their meaning is unchanged.
- **Server safety:** neither commit (nor the branch against `main`) touches
  `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `deploy/nas/`. Read `src/server/shelf.ts`:
  its validator only checks that each book has a string `id` and `title`, and stores the books
  whole, so `'storytel-read'` is kept as it is. `shelfMerge.ts` doesn't look at formats.
- **Switching back and forth** (with the panel's own `withFormats` + `linkOnFormatChange`):
  - listen book with 368 pages and 620 min: listen = CD, time, `~177 pages (5 h 10 min)` left at
    half way; both = e-reader, pages, `184 pages` left, thickness 368, piles e-book + audio, day
    editor amount `37 pages`; read = e-reader, pages, e-book pile; back to listen = exactly the
    listen values again. Minutes and pages stay apart throughout.
  - read book with 368 pages, then listen, both, read, listen: each step lands on the expected
    look, unit, reminder text and pile. Going to listen fills in minutes from pages (368 min),
    as #51 always did for an e-book switched to an audiobook.
- **The Storytel import**, run twice in a row: a 📖 read book, a hardcover + 📖 read book and a
  both book keep their formats and pages on both runs (only status, progress and minutes
  update); new books arrive as `['storytel']` (existing test); a paper book matched for the first
  time gets 🎧 listen added (existing test).
- **Phone, 390 wide** (Playwright, `pnpm run dev --port 3018`, stopped afterwards): on the demo's
  Storytel book, Details tab, the two chips "Storytel 🎧 listen" and "Storytel 📖 read" sit side
  by side on one row. Tapping 📖 read gave both pressed (`aria-pressed` true/true), tapping 🎧
  listen left only 📖 read, and the book on the shelf turned from the CD case into the fabric
  e-reader. Switching back gave listen only again. No sideways scroll (scrollWidth 390 of 390),
  no page errors.

### Notes (none block the pass)

- A book switched from listen to 📖 read with no page count of its own shows no length under
  the title and keeps counting by time until she types a page count. A listen book whose pages
  were linked to its minutes (#51) keeps that number as its page count after switching to 📖
  read. Both are the old behaviour of switching an audiobook to an e-book, not new with this
  change; she can correct the pages in the panel.
- An older app version still open on another device would not know 📖 read and show such a
  book as a paper book until it reloads. Only during the switch-over.

### Log

- 2026-11-30 tester: passed
