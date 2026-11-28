---
id: D-0102
title: "Finishing a book: a party first, then the rating, then the next book of the series; a rescued book earns extra coins"
description: "A finish she can rate gets a short party (confetti, the shelf pet cheers, one line of what it earned) before the rating pop-up, and a bigger one for the last book of a series; after the rating comes 'Next: Book N' from the read-next rules; a book started before her newest one that went 7+ days unread earns 40 extra coins in the bookshop when finished. All worked out from her books, nothing new saved, sleep reads never count."
status: Accepted
date: 2026-11-28
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [finishing, series, bookshop, celebration, rating]
---

# Context

On 28 November 2026 Hanna agreed in a feature chat ("reasons to read every day and finish books
and series") on three ideas around the moment a book is finished: the next book of the series
offered right away, extra bookshop coins for finishing a book she had left lying, and a party
before the rating pop-up. They are built together (T-0134) because all three happen at the same
moment and share one flow. She said twice that sleep reads never count.

What exists: the rating pop-up "You finished it!" (`src/lib/ratingAsk.ts`, `pendingRatings`,
remembered per finish by `ratingAsked`), confetti (`src/components/Confetti.tsx`, D-0064), the
shelf pet's once-a-day cheer (`src/lib/creatures/shelfPet.ts`), the read-next rules
(`src/lib/readNext.ts`), the series detection (`src/lib/series.ts`) and the bookshop, a pure
function of her books and her own choices (D-0084, D-0091, `src/lib/bookshop/shop.ts`).

# Decision

1. **The order at a finish:** party, then the rating question, then the next book of the
   series. Tapping the party skips straight to the rating. The party **asks nothing, takes no
   focus and ends by itself** (a few seconds), so it is not a pop-up under D-0013, like the
   challenge confetti of D-0064. The rating question and the next-book offer stay where D-0013
   puts questions: the Waiting for you card (and the book panel when she marks a book *Read*
   there), not a dialog. Closing either still counts the finish as asked (`askedPatch`), as
   today.
2. **Which finishes get a party:** exactly the finishes the rating pop-up asks about
   (`pendingRatings`, plus marking a book *Read* herself), so a finish the nightly Storytel sync
   brought in gets its party the next time she opens the app, one book at a time, and no finish
   gets two. `ratingAsked` is what remembers it; **no new field and nothing new is saved.**
   A sleep read (`isSleepRead`) gets no party, no coins line and no next-book offer.
3. **The party:** confetti, the shelf pet cheers (if she has one on the shelf), and **one line of
   what the finish earned, naming only things that exist** at the time: the copies and coins it
   brought the bookshop (with the rescue bonus of §5 when it applies) and the next egg's
   progress. Later features add their own part (a gold stone with the garden path, an order
   filled with customer orders, a series egg hatching with series eggs). With
   `prefers-reduced-motion: reduce` there is no confetti or movement: a calm glow and the same
   line.
4. **The last book of a series** (every book of the series that is out has been read, the series
   has 2+ books) gets a bigger party: gold confetti and the series' covers fanned out. The
   series egg hatching there is for the series-eggs task.
5. **The rescued-book bonus:** a finish earns **40 extra coins** (ten copies' worth at
   `BASE_PRICE`) in the bookshop when all of these hold:
   - the book's latest start (`started`, or its first `readingLog` day when it has no start)
     before that finish is earlier than the start of another book that she started later and
     before the finish (her "newest book"), and that newer book is **not a sleep read**;
   - between that start and the finish there are **7 or more days in a row** without a
     `readingLog` entry for the book;
   - the finished book is **not a sleep read**;
   - the finish is on or after the shop's opening day (`SHOP_START`), as the copy price is
     (D-0091 §1).

   It is worked out from the books inside the bookshop's derivation, like everything else in
   the shop (D-0084 §5): only coins, nothing on the shelf, nothing saved. The number lives with
   the shop's other numbers (`src/lib/bookshop/numbers.ts`). A re-read counts when it meets
   the rule itself. No warning or hint when she starts a new book (she declined it).
6. **Next in the series**, after the rating, only for a book in a series with a later book:
   - the next book is on the shelf, out, and allowed by the read-next rules (never book 3 before
     book 2, `readNextChoices`): "Next: *<title>*" with **Start reading**;
   - the next book is not on the shelf (or only on the wishlist): "Next: Book N" with **Add to
     wishlist** (or, for a wish, a note that it is on her wishlist); how the book is found when
     it isn't on the shelf yet is the designer's and developer's choice, as long as nothing is
     added without her tap;
   - nothing for the last book, a standalone, a sleep series, or a next book not out yet
     (that may say when it comes out).
7. **Everything is app code.** Nothing in `deploy/nas/`, `src/lib/shelfMerge.ts`,
   `src/server/shelf.ts`, `.github/` or Netlify's settings changes; no new field on `Book`.

# Consequences

- The finish moment becomes the one place later features add to (garden stones, orders, series
  eggs); each adds a part to the earned line instead of a new pop-up.
- The rescue bonus raises her coins from opening day on, as the D-0091 price change did. Coins
  are still `earned − spent`; if she later edits a book so a rescue no longer holds, its coins
  disappear like a sale of an un-finished book would.

# Guidance for agents

- Keep the rescue rule and the next-book choice as pure functions in `src/lib/` with tests next
  to them; never store the result.
- Never name, count or party a sleep read (D-0025, Hanna 28 November 2026).
- Do not add a step that asks something before the rating; the party asks nothing and is not a
  dialog (D-0013, D-0064).
