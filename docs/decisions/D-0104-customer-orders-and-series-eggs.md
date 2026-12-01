---
id: D-0104
title: "Customer orders and series eggs are worked out from her books, like the shop and the eggs: one order at a time, and a series egg for every series she starts from now on"
description: "Adds to D-0084/D-0091 and D-0033: a customer order is replayed day by day from her books (a book she is reading or the next of a series, one she would finish within 7 days at her pace, picked by a seeded hash of the day), filled by finishing it, with a bigger tip within 7 days; a series egg is given when she starts book 1 of a series of 2+ books on or after the start day, wobbles with each book read, hatches in the series party, its creature comes from the series' genre, and every series finished later gives each series creature one level; nothing new is saved and nothing in deploy/nas/ changes."
status: Accepted
date: 2026-11-28
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [bookshop, creatures, eggs, series, game]
---

# Context

On 28 November 2026 Hanna agreed two more reasons to read in a feature chat (`docs/backlog.md`
on the T-0134 branch, items 2 and 3): customer orders in the bookshop and series eggs. Both
belong to the games that are worked out from her books rather than saved: the bookshop
(D-0084, D-0091) and the creatures (D-0033, D-0034). A few rules below would need a discussion
to reverse once she has played with them (how an order is chosen, what happens to an order
she can no longer fill, how a series egg's creature is chosen), so they are recorded here.

The creatures' choice log on the server (`deploy/nas/pb_hooks/creatures.pb.js`) keeps only the
kinds it knows (`hatch`, `choose`, `release`, `name`, `feed`, `buy`, `wear`, `place`, `habitat`,
`current`, `shelf`) and drops any other kind; within a known kind it keeps any short field. A
`hatch` event's `egg` may be any string of at most 60 characters. So a new egg id needs no
server change, and a new event kind would.

# Decision

## Customer orders (adds to D-0084 and D-0091)

1. **Worked out, never stored.** Orders are replayed day by day from `ORDERS_START` (the day
   they go live, in `src/lib/bookshop/numbers.ts`) inside the bookshop's derivation, from her
   books and the clock only. Nothing about an order is saved, on the device or the account.
2. **One order at a time.** A customer comes on `ORDERS_START`, and again on the day after an
   order is filled or ended (§5). On a day a customer comes, the candidates are, as her books
   stood at the end of the day before (reading log and finishes up to then):
   - a book she was reading, which she would finish within `ORDER_DAYS` (7) days at her pace
     (`daysToFinish` in `src/lib/finishEstimate.ts`, on the book as it stood then);
   - the next book of a series she is in (`nextInSeries` from T-0134), when it is on her shelf
     and not a wish, and its length at her pace over the last `PACE_DAYS` (pages, or minutes for
     a book she only listens to) fits within `ORDER_DAYS` days.
   Never a sleep read (`isSleepRead`), a wish, a did-not-finish book or a book not out yet. When
   there are several, a seeded hash of the day picks one, so every device shows the same order.
   When there are none, no customer comes that day; the next day is tried again.
3. **Filled by finishing it.** The order is filled on the first finish of its book on or after
   the order day. The tip is `ORDER_TIP_FAST` coins when that finish is within `ORDER_DAYS` days
   of the order day, otherwise `ORDER_TIP`: the customer still waits and still tips. The tip is
   part of `earned` on its day and visible per order, so the finishing party (T-0134) and the
   shop can name it. The numbers live in `numbers.ts` and may be tuned without a new decision.
4. **No pop-ups** (D-0013). Her shelf pet brings the order note (shown once per order on each
   device, remembered on the device like the badge toasts) and cheers when the order is filled;
   the party's earned line names the filled order.
5. **An order she can no longer fill ends quietly.** When its book is removed, becomes a wish,
   or is marked did-not-finish, the order ends without a tip and without a word of blame, and a
   new customer comes the next day.
   A book removed from her shelf leaves nothing to replay, so its order passes to another book
   that qualified on that day (or the next day one does), with no tip for the removed book;
   nothing is saved to remember it (lead decision 29 Nov 2026, T-0136).

## Series eggs (adds to D-0033)

6. **Which series.** A series egg is earned on the day she first starts book 1 of a series of
   2 or more books (`started`, else its first `readingLog` day), on or after `SERIES_EGGS_START`
   (the day this goes live, in `src/lib/creatures/numbers.ts`). A series in which any book was
   started or finished before that day gets none; neither does a sleep series. A book marked
   read without dates counts as read before that day. Its id is
   `m:segg-<seededHash of the id of the series' first book, base 36>` (not the series' name, so
   renaming a series never gives a second egg; changed 29 Nov 2026 after testing, before
   merge), and `eggTier` knows it.
7. **Wobble.** The egg wobbles more with each book of the series read: books read ÷ books that
   are out, worked out, never stored.
8. **Hatching.** It is ready when every book of the series that is out has been read (the same
   rule as T-0134's last-book party, `finishedSeries`), and it hatches inside that bigger party,
   which writes the existing `hatch` event for it. If the party is skipped or never plays, the
   hatch waits in Waiting for you like any other egg.
9. **The creature comes from the series' genre.** The series' genre is the genre most of its
   books have (a tie goes by the order of `GENRES` in `src/lib/genres.ts`). A fixed table in the
   code maps each genre to a short list of species, and a seeded hash of the egg id picks from
   that list; a series without a genre uses all species. This replaces, for series eggs only,
   D-0033 §7's "a seeded hash over its tier's species": the tier follows the species. Shiny and
   duplicates stay as D-0033 §7 and §8.
10. **No second egg for the same series.** A series that gave a series egg does not also give
    the finished-series milestone egg (`m:series-…`, D-0033 §6). Nothing is taken away: only
    series started from `SERIES_EGGS_START` on are affected.
11. **Growth.** Every series finished (2+ books, every book that is out read, not a sleep series)
    on a day after a series creature hatched gives that creature `SERIES_GROWTH_LEVELS` (1)
    level, worked out like the rest of its growth (D-0033 §11), never stored.

## Both

12. **Sleep reads never count**: not as an order, not to fill one, not for a series egg, its
    wobble or its growth (Hanna, 28 November 2026).
13. **Nothing new is saved and nothing in `deploy/nas/` changes**: no new event kind, no new
    field on `Book`, no change to `src/lib/shelfMerge.ts` or `src/server/shelf.ts`.

# Rationale

Replaying orders from her books keeps the shop what D-0084 made it: the same on every device,
nothing to sync, nothing that can get out of step. A seeded hash of the day gives variety
without saving a pick. Ending an order she can't fill keeps the customers coming instead of
leaving her stuck. A genre table makes "the creature matches the series" true and testable
while keeping the hatch a fixed result of its egg, as D-0033 wants.

# Consequences

- Fixing a past day can change an order or its tip, as it can change coins today.
- The genre table needs a test that every genre in `GENRES` has an entry with known species.
- A later idea that needs a new event kind needs Sander (the server drops unknown kinds).

# Guidance for agents

- Never store an order, a wobble, a hatch result or a growth step; derive them.
- Use only the existing `hatch` kind for a series egg; never add a kind to `KINDS`.
- Keep every order and egg number in its `numbers.ts`.
- If a design turns out to need `deploy/nas/`, `shelfMerge.ts` or `server/shelf.ts`, stop and
  tell Hanna it needs Sander before building it.
