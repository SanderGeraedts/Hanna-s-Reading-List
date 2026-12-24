---
id: D-0143
title: "Her own treats go to at most 7 waiting, to make room for the Home page's 'home' key in the extras entry"
description: "No new treat while 7 or more wait (was 10, D-0120 §1); treats she already has are never deleted (the cleaner still keeps up to 10); the room goes to one compact 'home' key (koala, jobs per day, the day's list) of about 274 bytes at most; EXTRAS_BUDGET stays 5 kB."
status: Replaced
date: 2026-12-19
decided_by: requester
overrules: []
replaces: []
replaced_by: [D-0145]
resolves: []
tags: [extras, treats, home, storage]
---

# Context

T-0247 (🐨 Home: daily household jobs and a koala that grows) saves her progress in the
extras entry (D-0107), so it is the same on her phone and computer. Its compact plan (the
design of T-0247) is about 203 bytes; measured at its very most, with a 20-emoji name, it is
274 bytes. The latest worst-case chain (T-0198, `somedayMonth.test.ts`) put the entry at
5048 of 5120 bytes: 71 bytes usable, not enough. The design stopped there (needs Sander: a new
server field, or a raised budget).

On 19 December 2026 Hanna chose, in chat, to make the room herself instead: her own treats go
from at most 10 to at most 7 waiting at once. One full treat is about 163 bytes (D-0120), so
three fewer free about 489 bytes.

# Decision

1. **Treats: at most 7 waiting.** `MAX_TREATS` becomes 7: the ＋ Add a treat button is greyed
   out while 7 or more wait, and reads "7 treats is the most." This amends D-0120 §1's cap of 10.
2. **Treats she already has are never deleted.** The cleaner keeps the newest 10, as before
   (`TREATS_KEPT = 10`); only no new treat is added while 7 or more wait. The budget rule of
   D-0107 §6 is unchanged (if the entry ever doesn't fit, the oldest treats go first).
3. **The room goes to one `home` key** (`src/lib/home/store.ts`): the koala's name, her jobs per
   weekday, leaves earned, the list's day, last done per job, switched-off jobs, the day's list,
   the week's wash days and laundry ticks, and the oboe answer. Its own cleaner, a round-trip
   test, and the worst-case tests in `src/lib/home/store.test.ts`.
4. **`EXTRAS_BUDGET` stays 5 kB.** Measured: Home at its most 274 B; the T-0198 chain with three
   full treats fewer and Home at its most 4833 of 5120 B (287 B to spare); D-0107's worst case
   with 7 full treats, 10 kept years, practice, a full dog and Home 3085 B.

# Rationale

Hanna's own choice, about her own content: it keeps Home on her phone and computer without
anything for Sander (no server change, no raised budget), and nothing she has is removed.

# Consequences

- A later key in the extras entry has about 287 bytes in the chain, after Home.
- With 8 to 10 old treats she sees "7 treats is the most." until she ticks or removes some.

# Guidance for agents

- Never lower `TREATS_KEPT` to 7: her existing treats must stay.
- Re-run `src/lib/home/store.test.ts` (and the chain it continues) when a key grows.
- If a later key doesn't fit, stop and raise it (Sander), don't raise `EXTRAS_BUDGET`.
