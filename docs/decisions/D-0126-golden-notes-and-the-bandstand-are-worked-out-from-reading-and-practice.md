---
id: D-0126
title: "A day with reading and practice puts a golden note on its garden stone; 7 such days in a row earn that year's garden a bandstand"
description: "A combo day is a practised day (D-0125) on which she read a book on her shelf that is not a sleep read; it adds a golden-note mark to that day's stone on the garden path (D-0103 §8); 7 combo days in a row in a reading year earn a bandstand in that year's garden, which then stays; all worked out, never saved."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [music, garden, path]
---

# Context

Hanna asked (28 November 2026, T-0156) that a day with reading and practice puts a golden note on
that day's garden stone, and that a full week of those earns a little bandstand in the garden,
where her orchestra will live (D-0127). Sleep reads never count. D-0103 §8 left room for later
marks on a stone, naming this one.

# Decision

1. **A combo day** is a practised day (D-0125) on which her reading log shows reading (`> 0`) in
   a book on her shelf (not a wish) that is **not a sleep read**, or on which such a book was
   finished. A day with only a sleep read, or only a kept day (D-0110 §5: a kept day earns no
   reward), is not a combo day, even when practised.
2. **The golden note** is a mark (D-0103 §8) on that day's stone, beside gold, lantern and bench.
   Both garden views draw it (a small golden note on the stone; in the 3D view instanced, inside
   D-0051's budget).
3. **The bandstand.** A reading year's garden earns its bandstand on the 7th combo day in a row in
   that year (a missed day starts the count again, as for benches, D-0103 §5). Once a year has 7
   in a row it has its bandstand, wherever the run lies; one bandstand per year garden. It stands
   beside the path, clear of the beds and their spot buttons, in both views. It is made by the
   normal team (not Fable).
4. **Worked out, never saved.** A pure function in `src/lib/garden/` from her books, the kept days
   and the practice bitmap. A practised day older than the practice cap (D-0125 §2) is gone, and
   so are its notes and that year's bandstand.

# Consequences

- No new saved data beyond D-0125; nothing in `deploy/nas/`, `shelfMerge.ts` or `shelf.ts`.
- Editing a past reading day can add or take away a note or a run, as for benches.

# Guidance for agents

- A combo day needs a non-sleep book on her shelf read that day; read the sleep flag from the
  book. Kept days never make a combo day.
- Add the note as a mark kind; don't make a new structure.
