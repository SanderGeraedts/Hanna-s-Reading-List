---
id: T-0165
title: "Download a PDF listing the books of the bookcases Hanna ticks"
description: "A 📄 PDF button above the shelf: tick bookcases, download a PDF with title and author per book, by title A–Z."
status: Done
size: small
depends_on: []
decisions: [D-0002, D-0046, D-0053, D-0074]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna (5 December 2026, feature-chat): "the option to download a PDF with a list of all my
books", from the bookcases she selects. A 📄 PDF button in the shelf bar, next to Filters,
opens a window with a tick per bookcase (Read, To read, Someday, Sleep, Digital, Wishlist,
each with its count; the bookcase on screen is ticked to start, Read when All is on). Download
PDF gives `hannas-books-YYYY-MM-DD.pdf`: "Hanna's books", the date and the total at the top,
one heading per ticked bookcase with its count, then title – author per book, by title A–Z.
A book in two ticked bookcases is under both. Filters don't count. No covers, stars, dates or
series (she chose title and author only).

# Done when

- `src/lib/bookListPdf.test.ts` passes (sections, order, PDF structure and xref offsets,
  page breaks with page numbers, WinAnsi text, escaping, file name).
- Hanna downloads a PDF in the local app and says it's right.

# Notes

- `src/lib/bookListPdf.ts` writes the PDF by hand (no package): Helvetica / Helvetica-Bold,
  WinAnsi, A4, word wrap from the AFM widths. Which books are in a bookcase comes from
  `applyView` (`shelfFilter.ts`), so the list matches the shelf, wishes only in Wishlist.
- `src/components/BookListPdf.tsx` (button + dialog), wired into `ShelfBar` with
  `books={allBooks}` in `src/routes/index.tsx`.
- Also fixed: a missing `}` in `src/styles.css` (the Games reduced-motion block from #332) put
  every rule after it, all of Tidy up v2 included, inside `prefers-reduced-motion`.

# Design

Small task, shown to Hanna in the local app (dialog screenshot checked: ticks one per row with
counts on the right, Download PDF bottom right, 44px rows).

# Test

`pnpm exec vitest run --exclude ".claude/**" src/lib/bookListPdf.test.ts
src/components/ShelfBar.test.tsx` → 16 passed. A Playwright run on the local app with demo
books clicked 📄 PDF, ticked Wishlist, and saved `hannas-books-2026-12-05.pdf`: Read (3) and
Wishlist (1) headings, titles A–Z, a long title wrapped with an indent.

# Log

- 2026-12-05 developer: built after feature-chat with Hanna; tried in the local app.
- Remaining: Hanna said to wait with the push until there is more to push.
- 2026-12-05 developer: Hanna said push (without trying it locally); merged with T-0165..T-0169 and pushed together.
