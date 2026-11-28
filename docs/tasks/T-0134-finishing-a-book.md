---
id: T-0134
title: "Make finishing a book a moment: a party, then the rating, then the next book of the series, with extra coins for a rescued book"
description: "A finish she can rate gets a short party that asks nothing (bigger for the last book of a series), then the rating question, then Next: Book N from the read-next rules; finishing a book she had left lying 7+ days while a newer one was started earns 40 extra bookshop coins."
status: Open
size: full
depends_on: []
decisions: [D-0102, D-0013, D-0064, D-0025, D-0084, D-0091, D-0100, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Group (a) of the queue Hanna agreed on 28 November 2026 (`docs/backlog.md`, "reasons to read
every day and finish books and series"): three ideas that all happen at the moment a book is
finished, built in one pull request to save build minutes. The rules are in D-0102.

1. **The finishing party.** When a finish gets the rating question ("You finished it!",
   `src/lib/ratingAsk.ts`), a short party plays first: confetti (`src/components/Confetti.tsx`),
   her shelf pet cheers, and one line of what the finish earned, naming only what exists now
   (the copies and coins it brought the bookshop, the rescue bonus when it applies, the next
   egg's progress). Then the rating question, as today. Tapping the party skips to the rating.
   The **last book of a series** gets a bigger party: gold confetti and the series' covers
   fanned out. A finish the nightly Storytel sync brought in gets its party the next time she
   opens the app, one book at a time. With reduced motion: a calm glow instead of confetti.
   The party asks nothing and ends by itself, so it is not a pop-up (D-0013).
2. **Next in the series.** After the rating, a series book offers "Next: *<title>*" with
   **Start reading**, or "Next: Book N" with **Add to wishlist** when the next book isn't on the
   shelf. Nothing for the last book, a standalone, a sleep series or a book not out yet. It
   follows the read-next rules (never book 3 before book 2).
3. **The rescued-book shop bonus.** Finishing a book she started before her newest one (not a
   sleep read), which then went at least 7 days in a row without reading, earns 40 extra coins
   in the bookshop. Only coins; nothing on the shelf; no warning when she starts a book.

Sleep reads never count: no party, no bonus, never the "newest book", never offered next.

# Done when

1. `pnpm exec vitest run src/lib` passes, with tests a reader can find by name for:
   - **rescue:** a book started 1 Dec, read 1–3 Dec, nothing 4–12 Dec, another book started
     5 Dec, finished 13 Dec → rescued; the same with only 6 empty days → not rescued; no other
     book started after it → not rescued; the newer book a sleep read (`sleepRead` or its series
     ticked) → not rescued; the finished book a sleep read → not rescued; a finish before
     `SHOP_START` → not rescued; a book with no `started` uses its first `readingLog` day.
   - **shop:** `deriveBookshop` with one rescued finish has `earned` exactly 40 higher than the
     same books without the gap, and the bonus is visible per book (so the party and the shop
     can name it); the rescue number lives in `src/lib/bookshop/numbers.ts`.
   - **next in the series:** books 1–2 of a 4-book series read and book 3 *want* on the shelf →
     book 3, to start; book 3 not on the shelf → "Book 3", to add to the wishlist; book 3 only
     a wish → says it is on the wishlist; book 2 unread when book 1 is finished and book 3 is on
     the shelf → book 2 (or "Book 2"), never book 3; the last book, a standalone, a sleep series
     and a next book not out yet → no offer.
   - **party:** which finishes get a party is exactly `pendingRatings` (plus marking *Read*
     herself); a finish already asked about (`ratingAsked`) gets none; a sleep read gets none;
     the earned line lists only parts with something to say; the last book of a series (every
     book that is out read, 2+ books) is the big party and a middle book is not.
2. A component test shows: marking a series book *Read* plays the party (confetti and the
   earned line), then shows the rating, then the next-book offer; tapping the party jumps to the
   rating; with `prefers-reduced-motion: reduce` no confetti is drawn and the glow and line show;
   a finish that arrived while she was away (a *read* book with an unasked finish) plays its
   party on load, once.
3. `git diff --stat origin/main` on the pull request lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`, and
   `Book` in `src/lib/library.ts` has no new field.
4. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
5. On the deploy preview, in a computer-sized window and at 390 × 844, with demo data: marking
   the middle book of a series *Read* shows the party, the rating and "Next: …"; marking the last
   book of a series *Read* shows the gold party with the series' covers; the bookshop shows the
   rescue bonus for a rescued book (the designer's review confirms the wording and look).
6. Hanna confirms on her phone, after the merge, that finishing a book feels like a party and
   the next book is offered (a human check: it goes on a `Remaining:` line).

# Notes

- **Decision:** D-0102 (the order, which finishes, the earned line, the big party, the rescue
  rule and its 40 coins, the next-book rules). D-0013: the rating question and the next-book
  offer stay in Waiting for you / the book panel, not a dialog; the party asks nothing. D-0064:
  the confetti and its reduced-motion rule. D-0025: the read-next rules and no sleep reads.
- **The bookshop is a pure function of her books** (and her own choices in the log): D-0084,
  D-0091, `deriveBookshop` in `src/lib/bookshop/shop.ts`, its numbers in
  `src/lib/bookshop/numbers.ts`, the stocking plan in `src/lib/bookshop/stock.ts`. The rescue
  bonus is worked out inside that derivation, from the books, counted from `SHOP_START` like
  the copy price (D-0091 §1). Nothing new is saved.
- **Where the code is:** `src/lib/ratingAsk.ts` (`pendingRatings`, `askedPatch`, `lastFinish`);
  `src/components/WaitingCard.tsx` (the "You finished it!" question) and
  `src/components/Dashboard.tsx` (`toRate`); `src/components/BookPanel.tsx` (marking *Read*);
  `src/components/Confetti.tsx` (needs a gold variant); `src/lib/creatures/shelfPet.ts`
  (`finishedToday`, `shouldCheer`); `src/lib/creatures/eggs.ts` (`nextEgg`, for the egg part of
  the line); `src/lib/readNext.ts` (`readNextChoices`), `src/lib/series.ts`
  (`detectSeries`, `seriesGroups`), `src/lib/seriesPage.ts` (`allSeries`, for "every book that is
  out read" and the fanned covers, D-0100); `src/lib/sleepSeries.ts` (`isSleepRead`,
  `sleepReadIds`); `src/lib/upcoming.ts` (`notOutYet`).
- **Later groups add to the party's line,** not to this task: the gold stone (garden path,
  group b), an order filled and the series egg hatching (group c). Build the earned line so a
  part can be added later.
- **Checked:** none of this needs `deploy/nas/`, `src/lib/shelfMerge.ts`, `src/server/shelf.ts`,
  `.github/` or Netlify's settings, and no new field on `Book` (`ratingAsked` already remembers
  each finish). It is group 1 of the guardrails: no Sander needed.
- **Branch:** `T-0134-finishing-a-book` was made from `T-0133-personal-reminder` (which holds the
  backlog this task came from). T-0133 is still being built and also touches
  `src/components/BookPanel.tsx` and `src/routes/index.tsx`. Build on this branch, but **rebase
  it on `main` after T-0133 merges and before opening the pull request**, so the pull request
  carries only T-0134. Push once, when done, to save build minutes.
- **No question raised:** everything here is reversible app code.

# Design

To be written by the UX designer before it is built.

# Test

Written by the tester.

# Log

- 2026-11-28 architect: task written from backlog group (a) (next in the series, rescued-book shop bonus, finishing party); D-0102 recorded (party asks nothing and comes before the rating in Waiting for you, the rescue rule with 40 coins inside the bookshop's derivation, next-book offer from the read-next rules, sleep reads never count); nothing touches the hold paths; size full, to the UX designer.
