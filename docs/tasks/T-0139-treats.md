---
id: T-0139
title: "Add Treat yourself: a wishlist book every N finished books, and her own real-life treats"
description: "Every N first-time finishes (no re-reads, no sleep reads) unlock a wishlist book to buy; her own treats in her words, attached to a series, a streak, a book, a challenge or the year goal; saved in one extras entry of her challenges (D-0107), without touching the server."
status: Open
size: full
depends_on: []
decisions: [D-0107, D-0066, D-0094, D-0099, D-0053, D-0086, D-0088, D-0002, D-0003, D-0077, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Backlog item 5 (group f, *Real-life treats*), asked by Hanna on 28 November 2026. A "Treat yourself" part where:

1. **A wishlist book every N books.** She sets N (or leaves it off). Every N books she finishes for the first time from the day she turns it on unlock one book from her wishlist to buy; buying a wish (D-0086) uses an unlock. Re-reads and sleep reads never count.
2. **Her own treats**, in her own words ("spa day"), each attached to one of: finishing a series (any, or a specific one), a streak of N days, a specific book, one of her challenges, or the year goal. When one is earned she sees it, and can tick "I had it".

Everything is saved as described in D-0107: one `kind: 'extras'` entry in her own challenges, kept by `cleanChallenges`, skipped by every challenge view. **No change** to `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or `deploy/nas/`; if the build turns out to need one, stop, and Hanna is told before anything is built (it would become a `needs-sander` draft).

Where the Treat yourself part sits and how earned treats are shown is the UX designer's (the Challenges page is the obvious home; the finishing party of T-0134 may name an earned treat once both exist, not in this task).

# Done when

1. `pnpm exec vitest run src/lib/treats.test.ts src/lib/ownChallenges.extras.test.ts` passes, with tests that:
   - a challenge list saved before treats (ordinary, `unit`/`and`, monthly, `untilDone`) gives exactly the same JSON after `cleanChallenges` (round-trip unchanged);
   - an extras entry with `treatEvery`, `treatsFrom` and treats survives `cleanChallenges`, unknown keys are dropped, a second extras entry is dropped, and it is kept even when it is not first;
   - the worst-case list (49 challenges, 10 of them monthly with UUID picks, plus a full extras entry) stringifies to under 20 × 1024 bytes, and the extras entry to under 5 kB;
   - unlocks: with N = 3, three first-time finishes after `treatsFrom` give one unlock; a re-read, a sleep read and a finish before `treatsFrom` give none; a wish bought after `treatsFrom` uses one;
   - each treat kind is earned correctly (any series twice gives 2, a specific series, a streak length, a book, a challenge, the goal), never by a sleep read, and waiting = earned − had.
2. `git diff --name-only origin/main...HEAD` lists none of `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or anything under `deploy/nas/`.
3. A test shows no challenge view (Challenges page, dashboard challenge rows, challenge rings) shows the extras entry as a challenge.
4. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
5. Hanna confirms on the live site (or the deploy preview, on demo data) that she can set N, add a treat in her own words, and sees it as earned when it happens.

# Notes

- **Read first:** D-0107 (the storage and the counting rules), D-0066, D-0094 and D-0099 (how fields were added to her challenges before), D-0053 and D-0086 (the wishlist and a bought wish), D-0088 (what the app says when a save doesn't reach the server).
- **Sander check (done by the architect, 28 Nov 2026):** `saveChallenges` in `src/server/shelf.ts` takes any array of at most 50 entries and saves `cleanChallenges(input)`; it is typed `OwnChallenge[]`, so the extras entry is an `OwnChallenge` with filler fields (D-0107 §1) and `shelf.ts` builds unchanged. N cannot go in the goals field: `cleanGoals` lives in `shelf.ts`. The 20 kB field is set in `deploy/nas/pb_migrations/1795651200_own_challenges.js` and is not changed.
- **Code:** `src/lib/ownChallenges.ts` (`cleanChallenges`, `MAX_CHALLENGES`, `challengeStart` for reading a moment from an id), `src/components/OwnChallenges.tsx` (`useOwnChallenges`: filter the extras out of the list it returns, save the extras first in the list), wishlist in `src/lib/wishlist.ts` / `src/lib/wish.ts` / `src/lib/wishFulfilled.ts`, the streak in `src/lib/insights.ts`, series in `src/lib/series.ts` / `src/lib/seriesPage.ts`, sleep reads in `src/lib/sleepSeries.ts` (`sleepReadIds`), first finishes via `timesRead` / `allFinishes`.
- New counting logic goes in `src/lib/treats.ts` with `src/lib/treats.test.ts`.
- Later small settings (darts, her dog, a music-practice tick) are described in D-0107 and are **not** part of this task.
- Related: T-0134 (the finishing party) may later name an earned treat; not here.

# Design

# Test

# Log

- 2026-11-28 architect: wrote the task and D-0107 (treats and later small settings ride in one extras entry of her challenges; N with the challenges, not the goals). Checked: no change to `src/server/shelf.ts`, `shelfMerge.ts` or `deploy/nas/` is needed. Size: full (a new part she sees and new saved data); to the UX designer.
