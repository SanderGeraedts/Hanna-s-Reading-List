---
id: Q-004
title: "May the games get their own saved field on the server, so their collections can grow?"
description: "Her extras entry (5 kB inside the 20 kB challenges field) is nearly full; Bookbinding and Book post keep only 12 each for now."
status: Resolved
raised_on: 2026-12-05
raised_by: architect
issue: "https://github.com/SanderGeraedts/Hanna-s-Reading-List/issues/335"
blocks: []
resolved_by: [D-0136]
tags: [games, storage, needs-sander]
---

# Question

Everything small the app saves for Hanna (treats, darts, her dog, podcasts, the garden, Packing,
and now Bookbinding and Book post) rides in one extras entry of the `challenges` JSON field
(D-0107): the entry has a 5 kB budget inside the field's 20 kB `maxSize`
(`deploy/nas/pb_migrations/1795651200_own_challenges.js`). With the other keys at sizes expected
a year from now (~4.2 kB), Bookbinding (T-0167) and Book post (T-0168) fit only with 12
special editions and 12 postcards kept (5071–5100 B of 5120 B in the budget tests). Hanna asked
for 30 of each, and agreed to 12 for now on condition that Sander is asked for more room
(5 December 2026).

# Options

1. **A `games` JSON field on the libraries collection** (recommended): a migration in
   `deploy/nas/pb_migrations/` adds e.g. `games` (JSONField, 20 kB), and a small server function
   pair loads and saves it like the challenges. The game keys (`garden`, `pack`, `attic`, `bind`,
   `post`) move there; the extras entry gets its room back. Work for Sander: review and merge a
   `needs-sander` PR, then check PocketBase after Watchtower restarts it. Later: nothing
   recurring.
2. **Raise the `challenges` field's `maxSize`** (e.g. to 40 kB) and the extras budget with it:
   a one-line migration, but every save of her challenges grows, and the 20 kB worst case in
   D-0107 has to be redone.
3. **Keep 12**: nothing for Sander; the collections stay small.

# Answer

Resolved on 2026-12-06: **option 1.** Sander agreed on issue #335 (5 Dec 2026, "Yeah, sure."). A `games` JSON field (64 kB) on `libraries`, first used by the darts prediction brackets (T-0170) under `predict`; the other game keys move there in a later task. Recorded in [D-0136](D-0136-a-games-field-for-prediction-brackets-with-a-device-fallback.md).
