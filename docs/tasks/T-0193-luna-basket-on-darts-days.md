---
id: T-0193
title: "Keep Luna in her basket on darts days"
description: "Luna no longer moves to the oche on a darts day; she stays in her basket on the bookshelf."
status: Done
size: small
depends_on: []
decisions: [D-0120]
raised_on: 2026-12-11
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/353", "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/354"]
---

# Goal

On 11 December (a darts day) Hanna couldn't find Luna on the bookshelf: on a darts day she sat by
the oche (3 December 2026), out of view when zoomed on her basket, and came over only for fetch.
Hanna chose "Basket always": she stays in her basket on darts days too.

# Done when

On a darts day on a computer, Luna lies in her basket on the bookshelf, and Hanna confirms it on
the site.

# Notes

`src/components/BookshelfScene.tsx`: `DogInRoom` no longer gets `oche`, so `byOche` is never true.
The Sinterklaas shoe spot (5 December) stays. Outfits and the other darts-day touches stay.

# Design

Nothing new: her basket spot as on any other day.

# Test

Dog and bookshelf tests plus `tsc` run by the lead; full suite on CI.

# Log

- 2026-12-11 lead: Hanna said Luna vanished from the bookshelf; traced to the darts-day oche spot; she chose "Basket always"; oche prop removed.
- 2026-12-11 lead: Remaining: Hanna confirms Luna lies in her basket on the site.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
