---
id: T-0136
title: "Bring customer orders to the bookshop and give every new series a series egg"
description: "One customer order at a time for a book she can finish within a week at her pace, brought by her shelf pet, with a bigger tip within the week; and a special egg for each series she starts from now on that wobbles per book, hatches in the series party with a creature from the series' genre, and grows with every series she finishes later."
status: Open
size: full
depends_on: [T-0134]
decisions: [D-0104, D-0102, D-0084, D-0091, D-0033, D-0034, D-0013, D-0002, D-0077, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Group (c) of the queue Hanna agreed on 28 November 2026 ("reasons to read every day and finish
books and series", `docs/backlog.md` on the T-0134 branch, items 2 and 3). Both are games worked
out from her books; the rules are in **D-0104**.

1. **Customer orders in the bookshop.** One order at a time, for a book she is reading or the
   next book of a series she is in, and only one she can realistically finish within a week at
   her pace. Her shelf pet brings the order note, and cheers when the order is filled. Soft
   deadline: a bigger tip within a week; after that the customer still waits and tips normally.
   A new customer comes the day after an order is filled. The finishing party (T-0134) names a
   filled order in its earned line.
2. **Series eggs.** Starting book 1 of a series of 2 or more books, **from now on**, gives a
   special egg; series she is already in don't get one. It wobbles more with each book of the
   series she finishes, and hatches when every book of the series that is out has been read,
   inside T-0134's bigger party for the last book of a series (its wobble is named in that
   party's earned line before then). The creature matches the series' genre. Every series she
   finishes after that gives all her series creatures a small growth step.

Sleep reads never count for any of it (Hanna, 28 November 2026).

# Done when

1. `pnpm exec vitest run src/lib` passes, with tests a reader can find by name for:
   - **orders, choosing:** on `ORDERS_START` with one reading book she would finish in 5 days →
     an order for it; the same book at 9 days → no order that day; the next book of a series on
     her shelf (*want*) whose length fits 7 days at her pace → can be ordered; a sleep read, a
     wish, a did-not-finish book or a book not out yet → never ordered; two candidates → the
     same pick on every run (seeded by the day); no candidate → no customer, tried again the
     next day.
   - **orders, filling:** finished 4 days after the order day → `ORDER_TIP_FAST`; 10 days after
     → `ORDER_TIP`, and no other order in between; the next customer comes the day after the
     fill, not the same day; the book removed, made a wish or marked did-not-finish → the order
     ends with no tip and a customer comes the next day; `deriveBookshop` `earned` is exactly the
     tip higher than the same books without orders, and the tip is visible per order; the
     numbers live in `src/lib/bookshop/numbers.ts`.
   - **series eggs, earning:** book 1 of a 3-book series started on or after `SERIES_EGGS_START`
     → one egg with id `m:segg-…` (at most 60 characters) on that day; a series with any book
     started or finished before that day → none; a 1-book series, a sleep series, or starting
     book 2 first → none; `eggTier` knows the id.
   - **series eggs, wobble and hatch:** wobble is books read ÷ books out (0, ⅓, ⅔); ready to
     hatch exactly when T-0134's `finishedSeries` says the series is finished; a series egg's
     series gives no `m:series-…` egg; the species comes from the genre table (a fantasy series
     → a species from fantasy's list), the same on every run, shiny and duplicate as D-0033.
   - **genre table:** every genre in `GENRES` (`src/lib/genres.ts`) has an entry with known
     species ids.
   - **growth:** a series creature gains exactly `SERIES_GROWTH_LEVELS` level per series finished
     after its hatch day, and none for a series finished before it or a sleep series.
2. Component tests show: the shelf pet brings an order note once (not again after a reload on
   the same device) and cheers when it is filled; finishing the ordered book shows the filled
   order in the party's earned line; finishing the last book of a series with a series egg
   hatches it in the big party and writes one `hatch` event for its id; a middle book's party
   names the egg's wobble.
3. `git diff --stat origin/main` on the pull request lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`;
   `Book` in `src/lib/library.ts` has no new field; `KINDS` in `src/lib/creatures/choices.ts`
   is unchanged.
4. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
5. On the deploy preview, in a computer-sized window and at 390 × 844, with demo data, the
   designer's review confirms: an open order in the bookshop (book, the days left of the week,
   the tip), the pet bringing the note, a filled order in the party; a wobbling series egg with
   the creatures, and its hatch inside the series party.
6. Hanna confirms on her phone, after the merge, that an order and a series egg feel right (a
   human check: it goes on a `Remaining:` line).

# Notes

- **Waits for T-0134** (draft PR #294, branch `T-0134-finishing-a-book`, in review, not merged).
  The party, its earned line (`src/lib/finishParty.ts`: `earnedParts`, `finishedSeries`),
  `nextInSeries` (`src/lib/nextInSeries.ts`), the rescue bonus in the shop and the shelf pet's
  cheer (`src/components/creatures/useShelfPet.ts`) all come from it. **The design may start
  now from the T-0134 branch; the build starts after #294 merges**, on a branch from `main`.
- **Read:** D-0104 (the rules), D-0102 and `docs/tasks/T-0134-finishing-a-book.md` (the party),
  D-0084 and D-0091 (the shop), D-0033 and D-0034 (eggs, hatches, the choice log), D-0013 (no
  pop-ups).
- **Code:** the shop's derivation `src/lib/bookshop/shop.ts` (`deriveBookshop`) and its numbers
  `src/lib/bookshop/numbers.ts`; `src/lib/finishEstimate.ts` (`daysToFinish`, `PACE_DAYS`) and
  `finishEstimate` in `src/lib/insightsMore.ts` for the pace; eggs in
  `src/lib/creatures/eggs.ts` (`earnedEggs`, `eggTier`, `eggSpecies`), growth and hatches in
  `src/lib/creatures/creature.ts`, numbers in `src/lib/creatures/numbers.ts`, species in
  `src/lib/creatures/species.ts`; `seriesProgress` in `src/lib/insights.ts`; sleep reads in
  `src/lib/sleepSeries.ts`; genres in `src/lib/genres.ts`.
- **Nothing for Sander, checked 28 November 2026.** The account server's creatures route
  (`deploy/nas/pb_hooks/creatures.pb.js`) keeps only the kinds it knows and **drops unknown
  kinds** (not "keeps" them, as the brief said); it keeps any short field in a known kind, and a
  `hatch` event's `egg` may be any string up to 60 characters. Orders save nothing, and a series
  egg's hatch uses the existing `hatch` kind, so no change in `deploy/nas/`. If the design or
  the build turns out to need a new event kind, a new saved field or anything in `deploy/nas/`,
  `shelfMerge.ts` or `server/shelf.ts`: stop and report; that needs Sander.
- **For the designer:** propose the genre → species table (the developer pins it in code with
  the test above), the order note's words and where it shows (no pop-up), the tip wording, how a
  series egg looks and wobbles, and the earned-line parts (`📦 Order filled! +N coins`, the egg's
  wobble or hatch), in the style of T-0134's parts.
- **Edge cases to test:** two devices showing the same order; a Storytel finish arriving at
  night that fills an order (the party plays on load); a series that gains a newly released book
  after its egg hatched (the creature stays; nothing is taken back).
- Never against the real account server (G-0019): demo data and a local PocketBase only.

# Design

# Test

# Log

- 2026-11-28 architect: task written from items 2 and 3 of the 28 November queue; rules
  recorded in D-0104 (orders replayed from her books, series eggs with a genre table, no new
  saved data); checked that nothing needs `deploy/nas/`; depends on T-0134 (#294), so the design
  may start now and the build after #294 merges; size full, UX designer next.
