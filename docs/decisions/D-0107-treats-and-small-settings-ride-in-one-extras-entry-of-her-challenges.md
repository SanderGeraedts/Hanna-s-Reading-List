---
id: D-0107
title: "Treats, and later small settings, ride in one 'extras' entry of her own challenges"
description: "The treat-every-N setting and her own treats are kept in one entry of kind 'extras' in the challenges list, which cleanChallenges keeps and the challenge views skip; no change to src/server/shelf.ts, shelfMerge.ts or deploy/nas/. Each later small setting (darts, her dog, a daily practice tick) is one more optional key in that entry with its own cleaner and budget."
status: Accepted
date: 2026-11-28
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [challenges, treats, settings, storage]
---

# Context

Hanna asked (28 November 2026, backlog item 5, T-0139) for "Treat yourself": every N finished books unlocks a book from her wishlist to buy, and her own treats in her own words ("spa day") attached to finishing a series, a streak, a specific book, a challenge or the year goal. The backlog note says they are saved with her own challenges, the way D-0066, D-0094 and D-0099 added fields, so nothing changes on the server at Sander's home.

What the server allows without a change to `src/server/shelf.ts` or `deploy/nas/`:

- `saveChallenges` accepts only an **array** of at most `MAX_CHALLENGES` (50) entries, and saves `cleanChallenges(input)` into the `challenges` JSON field (20 kB, `1795651200_own_challenges.js`). `loadChallenges` returns `cleanChallenges(field)`, typed `OwnChallenge[]`.
- The goals field is cleaned by `cleanGoals`, which lives in `src/server/shelf.ts` and keeps only `"yyyy" → number`: storing N there **would** need a change to `shelf.ts`. So N goes with the challenges, not the goals.
- Because `shelf.ts` declares `Promise<OwnChallenge[] | null>`, whatever `cleanChallenges` returns must still be an `OwnChallenge`; a different return type would break the build of `shelf.ts`.

# Decision

1. **One extras entry.** The challenges list may hold **at most one** entry with `kind: 'extras'` and `id: 'extras'`. It is an `OwnChallenge` (so `shelf.ts` is untouched) with fixed filler fields (`name: 'Extras'`, `target: 1`, `rule: 'any'`, `year`: the year it was made) and only optional keys of its own. `cleanChallenges` keeps it wherever it sits and keeps only the keys it knows, each through its own cleaner; an unknown key is dropped.
2. **Challenge views never see it.** `useOwnChallenges` hands the challenge views the list without the extras entry, and gives the extras and a way to save them separately; saving puts the extras entry **first** in the saved list, so the 50-entry cap never cuts it off. With an extras entry she can have 49 challenges of her own.
3. **Treat every N books:** `treatEvery?: number` (2–100, left out = off) and `treatsFrom?: number` (the moment she turned it on). Counted: books finished **for the first time** on or after `treatsFrom`; **re-reads and sleep reads never count**. Every N such books unlocks one wishlist book to buy; a wish she buys after `treatsFrom` (D-0086) uses one unlock. Nothing else is stored: unlocked and used are worked out from her books. Changing N keeps `treatsFrom`.
4. **Her own treats:** `treats?: Treat[]`, at most 20, each `{ id, text, on, value?, had? }`:
   - `text`: her words, trimmed, at most 60 characters;
   - `on`: `'series'` (`value` a series key, or left out for any series), `'streak'` (`value` the number of days, 2–365), `'book'` (`value` a book id), `'challenge'` (`value` a challenge id; a treat on a removed challenge stays, shown as ended), `'goal'` (`value` the year);
   - **earned** is worked out from her books, counting only from the moment the treat was made (its id carries it, like `challengeStart`); a series, streak or book counts again each time it happens ("any series" can be earned many times), a challenge or goal once;
   - `had?: number`: how many times she ticked "I had it" (left out = 0). Waiting = earned − had.
   - Sleep reads never count for any of them: not for a finished series, a streak day, a finished book, a challenge or the goal.
5. **Old challenges stay byte-for-byte the same.** No existing challenge gets a new field; a list without an extras entry is saved exactly as before (a test proves a pre-treats list round-trips unchanged).
6. **Budget.** The extras entry, serialised, stays under **5 kB**; `cleanChallenges` trims it to fit (oldest treats first). A test fills the list to the worst case (49 challenges, 10 of them a book a month with full UUID picks, plus a full extras entry) and checks the whole field stays under 20 kB.

## For later small settings (not built now)

Each later small setting is **one more optional key** in the extras entry, with its own cleaner function, a size cap, and a round-trip test, added the same way, so the server never changes:

- `darts?: { nickname?, flights?, opponent? }`: short strings (at most 30 characters each; flights an id from the app's list).
- `dog?: { name?, breed?, colours?: string[], route? }`: short strings, colours as at most 4 `#rrggbb` values, the route an id from the app's list.
- `practice?: Record<"yyyy", string>`: a daily music-practice tick, **one character per day of the year** (`'1'` practised, `'0'` not; 365 or 366 characters). One year is about 0.38 kB; a list of dates would be about 4.8 kB a year and does not fit. Keep the current and the previous year (about 0.8 kB); older years are dropped or folded into a total.

Worst-case room: the challenges themselves are about 14 kB at most (39 ordinary challenges at about 180 bytes, 10 monthly at about 700 bytes); 20 treats are about 3.4 kB; two practice years, darts and dog about 1.3 kB. That is about 18.7 kB, under 20 kB but only just: a fourth kind of setting, or anything with a list per day, needs a new look at the budget first, and anything bigger goes in its own field, which means a change in `deploy/nas/` (Sander).

# Consequences

- No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or `deploy/nas/`; her books are not at risk (challenges are saved apart from the shelf).
- A browser tab still on the version from before the deploy drops the extras entry when it saves challenges (its `cleanChallenges` doesn't know it). The window is minutes, and the hourly snapshots hold it; acceptable.
- Every component that shows challenges must get the list from `useOwnChallenges` without the extras entry; a test guards it.

# Guidance for agents

- Never store treats or settings in the goals field or a new field: that changes `src/server/shelf.ts` or `deploy/nas/` and needs Sander.
- Add a later setting as a new optional key with its own cleaner, cap and round-trip test, and re-run the worst-case 20 kB test.
- The counting rules (first finishes only, no sleep reads, from the moment it was made) live in one module next to `ownChallenges.ts`, with tests.

## Note (T-0154, 29 November 2026)

Hanna chose to cap her own treats at **10** at a time (was 20 in §4 and §6) to make room for her
dog and the music practice tick; the dog's key and the new worst case are in D-0120.
