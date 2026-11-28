---
id: D-0103
title: "Each year garden gets a stepping-stone path: one stone per reading day in the colour of the book read, gold for a finish, a lantern for a finished series, a bench for every 7 days in a row"
description: "A path worked out from her books and never saved: a stone for every day she read (a sleep read counts for the stone, a wish does not), coloured by the book she read most that day, gold on a finish day (tap shows the book), a lantern on the day a series was finished, a bench after every 7th day in a row; a missed day is grass and nothing wilts; one path per reading year, drawn in the flat phone garden and the 3D computer garden, with room for later marks on a stone."
status: Accepted
date: 2026-11-28
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [garden, reading-days, series, streak]
---

# Context

On 28 November 2026 Hanna agreed in a feature chat ("reasons to read every day and finish books
and series") on a stepping-stone path in the reading garden (`docs/backlog.md`, item 1, group b).
She said twice that sleep reads never count for any of these ideas; asked again the same day, she
answered that a day with only a sleep read is a reading day for the path (a stone, and part of a run
for a bench), so the path matches her dashboard streak, while a sleep read still never earns a
reward (no gold stone, no lantern). The garden is worked out from
her books (D-0050), drawn flat on the phone and in 3D on the computer from the same derived garden
(D-0051), read rather than arranged (D-0071), and saves only a few marks in the choice log
(D-0052, D-0083). The details below are the team's choices, all reversible; the brief is Hanna's.

# Decision

1. **A stone day** is a day in a reading year on which her reading log shows reading (`> 0`) in a
   book that is not a wish (`shelfBooks`), or on which such a book was finished. **A sleep read
   counts** (Hanna, 28 November 2026): a day with only a sleep read gets a stone and counts in a run
   for a bench, like the dashboard's streak (D-0101 §3). A day with no reading, or only a wish, is
   grass.
2. **The stone's colour** is the stored spine colour (`book.color`, D-0027) of the book she read
   most that day (the largest reading-log amount; on a tie the one finished that day, then by
   title). A book that isn't a sleep read wins the colour over a sleep read on the same day, so the
   nightly sleep read doesn't colour every stone; a day with only a sleep read takes its colour.
   A day where only a finish is known (no log entry) takes the finished book's colour.
3. **A gold stone** replaces the coloured one on a day a non-sleep book was finished (a re-read's
   finish too; a did-not-finish is not a finish). Tapping or pressing it shows the book (its cover
   and title, the way a plant shows its cover, D-0071); several finishes that day show them all.
4. **A lantern** stands by the stone of the day a series was finished: the series has 2+ books and
   is finished now by the same rule as the finishing party's big party (D-0102 §4: every book of
   it that is out has been read, none missing), and its day is the latest first finish among its
   books. A sleep series never gets one. A series that stops being finished (a new book comes out
   and is added) loses its lantern until that book is read; that is not wilting, it moves.
5. **A bench** stands after every 7th stone day in a row (the 7th, 14th, 21st …), counted over stone
   days only. A missed day starts the count again; benches already earned stay, because they
   belong to the days before it.
6. **One path per reading year**, from the year's first stone to its last, through that year's
   garden; earlier years keep theirs and the "Earlier" garden of undated finishes has none. A
   reading year with stones but no finished book still gets its garden, with only the path.
   Missed days are not drawn as gaps that look broken: grass in between, nothing grey, nothing
   wilting, no count of missed days.
7. **Derived, never saved.** The path is a pure function in `src/lib/garden/` from her books and
   the day, added to the derived garden that both views draw. No new field on `Book`, no choice-log
   key, nothing in `deploy/nas/`, `src/lib/shelfMerge.ts` or `src/server/shelf.ts`.
8. **Room for later marks.** Each stone carries a list of marks (gold, lantern, bench now); later
   features add their own kind of mark to a stone (a golden music note on a day of practice and
   reading, a dog walking the path) instead of a new structure. None of those is built now.
9. **The finishing party** (T-0134, D-0102 §3) adds a gold-stone part to its earned line for a
   finish that gives a gold stone, and a lantern for the big party, once both exist on `main`.

# Rationale

The path is the garden's way of showing daily reading without punishing a missed day, which is
what Hanna asked for and what D-0050 already promises (nothing dies). Deriving it keeps it on
every device with no server change, as for the plants, weather and scenery. Choosing the book read
most gives one clear colour per stone; splitting a stone would be unreadable at phone size.

# Consequences

- Up to 366 stones per year garden: the 3D view must draw them instanced (a few draw calls in
  all) to stay inside D-0051's budget of 60 draw calls and 20,000 triangles.
- The path has to wind between the beds without covering the plants or their spot buttons.
- Later items (music note, dog) only add a mark kind and its drawing in both views.

# Guidance for agents

- A sleep read counts for a stone and for a bench's run, never for a gold stone or a lantern.
- Never count a wish for anything on the path.
- Never save the path or any part of it, and never give it a choice-log key.
- Never draw a missed day as wilted, broken, grey or counted; it is grass.
- A new mark on a stone needs a drawing in both views and a line in the tests (D-0051).
