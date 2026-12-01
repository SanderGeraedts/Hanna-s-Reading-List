---
id: D-0110
title: "Reading days of a removed book are kept, as one small bitmap per year in the extras entry"
description: "When a book is removed, its reading days that no remaining book covers are kept as 'kept days' (keptDays: one base64 bitmap of 366 bits per year, at most 10 years) in the D-0107 extras entry; everywhere reading days count they are books' days plus kept days. A kept day gives no pages, colour or rewards. No change to src/server/shelf.ts, shelfMerge.ts or deploy/nas/."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [reading-log, streak, extras, storage]
---

# Context

Hanna asked (28 and 29 November 2026, T-0143): today a reading day exists only as a key in some book's `readingLog` (`readingStreak` in `src/lib/insights.ts` and a dozen other readers). Removing a book deletes its days; if it was the only book she read that day, the day stops counting and her streak breaks. She wants such days to keep counting everywhere: the streak, the garden path (T-0135), Your week and welcome back (T-0137), the reminder, badges and stats. Her rule: a day with only a sleep read is a reading day too.

The book itself must go (that is what removing means), and the shelf's saving (`src/server/shelf.ts`, `src/lib/shelfMerge.ts`) must not change: that needs Sander (D-0077). D-0107 gives one place that saves small settings without a server change: the extras entry of her challenges.

# Decision

1. **Kept days.** When a book is removed (`removeBook`, from the book panel or "Waiting for you"), every day in its `readingLog` that **no remaining book's `readingLog` covers** becomes a kept day. Merging duplicates writes nothing: `mergeBooks` already keeps the union of both logs (`mergeLogs`, the larger amount per day), so no day is lost.
2. **Storage.** One more optional key in the D-0107 extras entry: `keptDays?: Record<"yyyy", string>`. Each value is a bitmap of the year's days: bit *i* is day-of-year *i* (1 January = 0; always 366 bits, the last unused in a common year), packed into 46 bytes, least significant bit first (byte `i >> 3`, bit `i & 7`), written as standard base64 **without padding** (62 characters). About 72 bytes per year with its key.
3. **Only added, never cleared by a save.** Writing a kept day takes the extras as they are at that moment (the latest loaded, then the device copy) and ORs the new bits in; nothing clears a bit except the cleaner's year cap. Its own cleaner keeps only `yyyy` keys from 2000 to 2100 whose value decodes to exactly 46 bytes, drops all-zero years, and keeps the **newest 10 years** (about 0.72 kB). A later key is added the D-0107 way, with its own round-trip test.
4. **Read as one set.** One function (next to `src/lib/extras.ts`) gives the reading days: books' `readingLog` days ∪ kept days. Every reader that asks "did she read on this day?" uses it: the streak, the calendar's read/not-read marking, Your week and welcome back, the reminder's "read today?", badges that count days or streaks, stats that count reading days, treats' streak (D-0107 §4), and the garden path's stones.
5. **A kept day carries nothing but "she read".** No pages, minutes, share or book, so no colour or book on the calendar, no pages or time in stats, and **no new reward for that day**: no coins, cookies (D-0033) or other per-day reward is given for a kept day. On the garden path (T-0135) a kept day is a **plain grey stone**.
6. **Sleep reads.** A kept day counts wherever a reading day counts, also where D-0107 §4 leaves sleep reads out (a treat streak): the bitmap does not know which book a day came from, and Hanna's rule is that a sleep-read-only day is a reading day. This exception covers kept days only; a sleep read on her shelf is counted as D-0107 says.
7. **Budget.** Treats at most about 3.4 kB plus kept days at most about 0.72 kB stay under the 5 kB extras budget (D-0107 §6), so nothing is trimmed in practice; if the entry must be trimmed, treats go first (oldest first) and kept days are never trimmed below the 10-year cap. The worst-case test of D-0107 runs with a full `keptDays` (10 years, every bit set) and the whole field stays under 20 kB.

# Consequences

- No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, the load/save/sync parts of `src/lib/library.ts` or `deploy/nas/`. The writer lives at the removal call sites (or a wrapper beside `removeBook`), not in shelf saving.
- A kept day can't be taken back from the day editor; if she ever wants that, it is a new task.
- The 20:00 reminder on the server reads her books, not her challenges, so it does not see a kept day: it only matters on the evening of a day whose only book she removed that same day. Accepted, not widened.
- An old browser tab drops the extras entry when it saves challenges (D-0107 consequence); kept days written in that window can be lost. Hourly snapshots hold them.
- D-0107's planned settings (practice, darts, dog: about 1.3 kB) together with full treats and kept days would pass the 5 kB extras budget; adding any of them needs a new look at the budget first.

# Guidance for agents

- Never write kept days into `Book`, the goals field or a new field: that changes shelf saving or `deploy/nas/` and needs Sander.
- Never compute "reading days" straight from `readingLog` in a new reader; use the one function.
- A kept day never adds pages, colour, a book or a reward.
