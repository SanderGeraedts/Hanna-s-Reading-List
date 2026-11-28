# Backlog: agreed with Hanna, waiting to be started

This is the queue of work Hanna agreed in feature chats, most of it on 22 November 2026,
that has **not been started yet**. On 23 November 2026 she asked the team to stop once the
book creatures are finished (T-0031 shop, T-0032 creatures come alive, T-0033 creature on
the shelf). On 23 November 2026 she asked for the next two items as well, the book panel
tabs and tropes & characters, which became T-0047 and T-0048. Later that day she asked for
the three shelf-and-room items — bookcases & filters, book poses and the cosy room extras —
which became **T-0051, T-0052 and T-0053**, built together on one branch because all three
are the 3D shelf and its room. The rest of the queue stays **paused until Hanna says to
continue.**

How to use it:

- Work through the items **in the order below**, one at a time.
- When an item is picked up, the architect turns it into a task file in `docs/tasks/`
  (with its size, *Done when* check and decisions), then removes the item from this list
  in the same pull request. An item marked "several tasks" may become more than one file.
- The briefs below are what Hanna agreed, including the team defaults she approved. Where
  a brief says "the architect decides", that choice was left to the team.
- Already done or in progress, so not listed: the book creatures, the world map, the
  badges, the hardcovers on phones, the header, the listening hours, the Arrange bar, the
  shelf polish, the country spellings, the book panel tabs (T-0047), tropes &
  characters (T-0048), the reading garden (T-0060 … T-0065, agreed 23 November 2026 and never
  part of this queue), the bookcases & filters, book poses and cosy room extras
  (T-0051, T-0052, T-0053), all of better adding — covers & series (T-0070), batch scan
  (T-0071) and the wishlist (T-0072) — the Stats tab with year compare and the year wrap-up
  story (T-0080 and T-0081, taken off this queue on 23 November 2026 and built together on one
  branch, because the wrap-up's entry point sits on the Stats page), and the better challenges
  (T-0090 … T-0093, taken off this queue on 23 November 2026 and built together on one branch,
  because all four are the Challenges page).

## The queue

Everything Hanna agreed on 22 November 2026 has been taken off it and built. On
28 November 2026 she agreed the ideas below in a feature chat ("reasons to read every day
and finish books and series"); she has **not yet said to start building them**. Suggested
order: one task per item, in this order. None needs Sander as far as the team can tell:
everything is worked out from her books, like the shop and the eggs. If one turns out to
need a change in `deploy/nas/` or to how the shelf is saved, tell Hanna before building it.

**Sleep reads never count** for any of these (Hanna, 28 November 2026, said twice): not
for the rescued-book bonus, not as the "newest book", and not for series eggs.

1. **A reminder that talks about her books.** The 20:00 reminder (#163, already live) keeps
   coming only on days without reading, but picks the strongest personal message: a book
   she's reading that is nearly done ("Only 38 pages left in …"), then a streak in danger
   (3+ days), then the next book in a series ("3 of 5 read, book 4 is waiting"), then the
   current friendly text. Tapping it opens that book with the page slider ready.
2. **Next in the series.** Marking a series book *Read* offers "Next: *Book N*" with
   *Start reading*, or *Add to wishlist* when the next book isn't on the shelf. Nothing for
   the last book or a standalone. Uses the read-next rules (never book 3 before book 2).
3. **Rescued-book shop bonus.** Finishing a book she started before her newest one, which
   then went at least 7 days without reading, gives extra coins in the bookshop. Only coins:
   nothing on the shelf. Sleep reads excluded (see above). No warning when starting a book.
4. **Stepping-stone path in the garden.** One stone per reading day, in the colour of the
   book read, winding through that year's garden; one path per year, old years keep theirs.
   A missed day is grass, nothing wilts. Gold stone on a day a book was finished (tap shows
   the book), a lantern on the day a series was finished, a bench for every 7 days in a row.
   On the flat phone garden and the 3D computer garden.
5. **Customer orders in the bookshop.** One order at a time, for a book she's reading or
   the next in a series, only one she can realistically finish within a week at her pace
   (`finishEstimate`). Her shelf pet brings the order note and cheers when it's filled.
   Soft deadline: a bigger tip within a week; after that the customer still waits and tips
   normally. A new customer comes the day after an order is filled.
6. **Series eggs.** Starting book 1 of a series (2+ books) **from now on** gives a special
   egg (series she's already in don't get one). It wobbles more with each book finished and
   hatches when every book of the series that is out has been read; the creature matches
   the series' genre. Every series finished after that gives all her series creatures a
   small growth step.

Not doing (she decided): a "previously on…" recap of a series, a warning when starting a
new book, extra reminder times, a series display table in the shop, a "finish this series"
challenge.

## Small follow-ups found by the team

Small fixes the testers and UX reviews found. Each can be a small task; pick them up when
the queue continues.

- **F13 (from T-0030, eggs and album; a known edge case):** two devices offline with
  different books, both hatching eggs, can reorder the hatches, so a named pet may go back
  to "waiting" (Keep restores it; nothing is lost). The full cure would be storing the hatch
  result, which D-0033 forbids. The architect may look at this again once Sander's #239
  events are live.
- **F14 (from Hanna, 2026-11-23, her phone):** in the creatures' den the cushion the creature
  sits on swallows its feet: the cushion's top is higher than the creature's seat, so the feet
  (and the bottom of the body) sink into it. Seat the creature on top of the cushion (raise it
  by the cushion's height at that spot, per growth stage) or lower and flatten the cushion,
  for every species and stage, in the den, the hatch view and the dashboard block's picture.

## Waiting for Sander

- **#165, a reading reminder at 20:00 on days without reading:** a draft pull request
  labelled `needs-sander`. Hanna asked for it (#163) and said Sander agreed on
  19 November 2026 to look at it. Only Sander can make the notification keys and put them on
  Netlify, check the changes to the server at his home (a new collection) and the scheduled
  function, and merge it. The team does not merge it or mark it ready.
