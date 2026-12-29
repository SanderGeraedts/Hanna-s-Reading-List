---
id: D-0150
title: "Her seat in the orchestra is her own choice, oboe or clarinet, kept per year; the oboe always gives the tuning A"
description: "Hanna picks oboe or clarinet for her own front seat; a pick holds for the whole current year and carries on, earlier years keep theirs, no choice means oboe; when she plays the clarinet the oboe sits right of her and gives the A without counting as a musician; saved as one `seat` key in the extras entry, 40 bytes at most. Takes the place of D-0127 §2 only."
status: Accepted
date: 2026-12-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [music, garden, wrap-up, storage]
---

# Context

D-0127 §2 fixed her own seat to the oboe, giving the tuning A. Hanna (28 December 2026, T-0281):
"I want to be able to choose what to play in the orchestra, it is fixed in oboe." In a real
orchestra the oboe gives the A, whoever plays it. Every other section of D-0127 still holds, so
that record stays Accepted and only its §2 gives way to this one. The extras entry (D-0107) had
72 bytes free in the longest worst case the project tests.

# Decision

1. **Her seat is hers to choose:** oboe or clarinet. The front place, the lilac, the star and "You"
   stay hers whatever she plays, from the year's first musician. It is still not a picture of her.
2. **Kept per year.** A pick counts for the whole current calendar year and carries on into the
   next ones until she picks again. An earlier year never changes. Without a choice every year is
   oboe.
3. **The oboe always gives the tuning A.** When she plays the oboe, that is her. When she plays the
   clarinet, the oboe sits directly right of her in the front row, in the woodwinds' mint. It comes
   with the year's first musician, is no musician she earned, and changes no count, piece or line
   about who is next.
4. **She always leads the tune,** the same notes at the same loudness, in her instrument's voice.
   The oboe beside her takes the soft held notes of the clarinet part, unless a series' clarinet
   has them.
5. **Saved as one optional key,** `seat` in the extras entry: a string of changes, a two-digit year
   and `o` or `c` ("26c27o"), only real changes, at most one a year and the newest ten: 40 bytes
   at the very most. Text that can't be read is no choice.
6. **D-0127 §2 no longer holds;** its other sections do. Where they say "her oboe" (§6, §7), read
   her instrument; the A in §6 is the oboe's.

# Rationale

A string of changes costs 3 bytes in a year she switches and nothing in a year she doesn't, where
one value per year would grow every January. Keeping it per year leaves earlier programmes and
tickets true. Replacing the whole of D-0127 would have meant copying nine sections that don't
change.

# Consequences

- The longest worst case of the extras entry is 5088 of 5120 bytes. The next key does not fit
  beside it: something has to move first, as games did to their own field.
- After more than ten changes the oldest is forgotten, and the years before the kept ones read as
  oboe.
- No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or `deploy/nas/`.

# Guidance for agents

- Ask `seatIn(seat, year)` (`src/lib/music/seat.ts`) what she plays, always with the year shown,
  never "the" instrument. Don't write "oboe" for her seat anywhere.
- Change the seat only through `updateExtras` with `pickSeat`: another save never touches it.
- The oboe's chair (`oboeChair`) is not in `musicians`: never count it, announce it or save it.
- A third instrument, or a choice per concert, needs Hanna's word and a look at the budget first.
