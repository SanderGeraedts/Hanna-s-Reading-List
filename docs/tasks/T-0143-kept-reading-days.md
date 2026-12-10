---
id: T-0143
title: "Keep her reading days when a book is removed"
description: "A day she read only in a book she later removes keeps counting everywhere (streak, calendar, garden path, Your week, reminder, badges, stats), kept as a small yearly bitmap in the extras entry (D-0110), without touching the server."
status: Done
size: small
depends_on: [T-0139]
decisions: [D-0110, D-0107, D-0002, D-0003, D-0077, G-0019, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna asked (28 and 29 November 2026): when she removes a book, the days she read in it disappear, and if it was the only book she read that day, the day stops counting and her streak can break. Those days must keep counting everywhere a reading day counts: the streak, the calendar, the garden path (T-0135), Your week and welcome back (T-0137), the reminder, badges, treats' streaks and stats. A day with only a sleep read counts too (her rule).

How (D-0110): on removal, every day in the removed book's `readingLog` that no remaining book covers is ORed into `keptDays` in the D-0107 extras entry (one base64 bitmap of 366 bits per year, newest 10 years). One function gives the reading days as books' days ∪ kept days, and every reader uses it. A kept day gives no pages, colour, book or reward; on the garden path it is a plain grey stone.

# Done when

1. `pnpm test` passes, with new tests that show:
   - removing the only book read on a day keeps that day: `readingStreak` (and the other readers in Notes) give the same answer before and after the removal; a day another book still covers writes no bit;
   - a removed sleep read's only day is kept and counts in the streak, also in a treat streak (D-0110 §6);
   - a kept day adds no pages, minutes, calendar colour or book, and no coins or cookies;
   - merging two duplicates writes no kept days and loses no day (the merged log is the union);
   - `keptDays` round-trips through `cleanExtras`/`cleanChallenges` (bad keys, wrong length and all-zero years dropped, newest 10 kept, bits only added, never cleared by a later save); a 29 February and a 31 December in a leap and a common year land on the right bit;
   - a list without `keptDays` saves byte-for-byte as before (D-0107 §5);
   - D-0107's worst-case test, now with a full `keptDays` (10 years, every bit set), keeps the challenges field under 20 kB.
2. `git diff T-0139-treats --stat` shows no change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, `deploy/nas/`, or the load/save/sync parts of `src/lib/library.ts`.
3. Locally (`pnpm run dev`, demo data, never production: G-0019), Hanna sees: with a streak of a few days where one day was read only in book X, she removes X and the streak number, the calendar's "read" mark on that day (no colour, no book), and Your week stay the same; reloading the page keeps it.
4. `pnpm exec harness check` passes.

# Notes

- **Depends on T-0139** (local branch `T-0139-treats`): it holds the extras entry (`src/lib/extras.ts`, `useOwnChallenges` in `src/components/OwnChallenges.tsx`, `saveExtras`). This branch is based on it.
- **Readers to switch to the one function** (each now builds days from `readingLog` itself): `src/lib/insights.ts` (`readingStreak`), `insightsMore.ts`, `calendarPage.ts`, `factCount.ts` (`readingDays`), `badges.ts`, `medals.ts`, `rhythm.ts`, `todayDashboard.ts`, `reminder.ts`, `treats.ts` (`readingDays`, streak treats), `wrapup.ts`, `yearCompare.ts`, `bingo.ts`, `garden/garden.ts`. Those that count pages, minutes, books or rewards (`creatures/cookies.ts`, `minutesChallenge.ts`, the bookshop, coins) stay on the books only (D-0110 §5). The developer checks each with a test, not by eye.
- **Where to write:** at the two `removeBook` call sites in `src/routes/index.tsx` (book panel `onRemove`, "Waiting for you" `onRemove`), or a small wrapper next to them, computing the bits from the books as they are before removal and saving through `saveExtras`. Do not change `removeBook`'s saving in `src/lib/library.ts`.
- **Hook for T-0135** (local branch `T-0135-garden-path`): the garden path takes the reading-days set from the one function; a day that is only a kept day draws a plain grey stone (no colour, no book). When the branches are combined, that is the only change on T-0135's side, with a test.
- **Hook for T-0137** (local branch `T-0137-your-week-and-welcome-back`): Your week's read days and welcome back's "days away" use the one function, so a kept day counts as read and never as away. When combined, that is the only change on T-0137's side, with a test.
- **The 20:00 reminder on the server** reads her books, not her challenges, so it misses a kept day only on the evening of the day she removed that day's only book. Noted, not in scope (D-0110).
- **Size small:** a fix within existing screens and data, no new screen, route, collection or outside service; the only new look (the grey stone) lives in T-0135. No UX design before; a UX review after only if the grey stone is built with it.
- Nothing here needs Sander: no change to the server at Sander's home or to shelf saving.

# Design

Nothing new to see beyond: numbers and marks stay as they were when a book is removed; a kept day shows on the calendar as read with no colour and no book; on the garden path (T-0135) it is a plain grey stone.

# Test

Tester, 2026-11-29, local worktree at e94f87b (nothing pushed, so there is no CI run to read; everything below ran here).

Commands and their actual output:

- `CI=true pnpm install --frozen-lockfile` → "Done in 2.4s using pnpm v10.34.9" (without `CI=true` pnpm stops on "ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY", because there is no terminal).
- `pnpm exec vitest run src/lib/keptDays.test.ts`, run twice → "Tests  12 passed (12)" both times.
- `pnpm test`, run twice → "Test Files  235 passed | 2 skipped (237); Tests  2946 passed | 22 skipped (2968)" both times, no failures, no retries.
- `pnpm exec tsc --noEmit` → no output, exit 0.
- `pnpm run build` → "✓ built in 1.05s" / "✓ built in 1.13s" (`src/routeTree.gen.ts` put back afterwards).
- Done when 2: `git diff T-0139-treats --stat -- src/server/shelf.ts src/lib/shelfMerge.ts deploy/nas/ src/lib/library.ts` → empty.
- `pnpm exec harness check` → "✓ tasks: 100 tasks, index in step; ✓ decisions: 95 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current".
- Done when 3 (Hanna's own look on demo data) was not run: it is hers, and the failure below comes first.

What I tried to break, with a throwaway test file (deleted afterwards) that drove `useOwnChallenges` against a fake server, and by reading the code:

- Removing the only book read on a day keeps the streak, the calendar mark, the week dots, the rhythm, the month wrap-up, the year numbers, the heatmap, the garden's days, the streak badges and `readOn`/`streakBefore` unchanged. The new tests cover this, and every place on screen that calls these readers passes the kept days in (checked each call with grep). **OK.**
- A kept day adds no pages, minutes, colour, cover, cookies or coins (cookies, minutes and the bookshop never read kept days). **OK.**
- Sleep-read-only days: kept, and they count in a treat streak (D-0110 §6). **OK.**
- Merging duplicates writes no kept days, and the merged log is the union of both. **OK.**
- The 10-year cap, bad keys, wrong lengths, empty years, 29 February and 31 December, and the unused last bit of a common year all behave. **OK.**
- The 20 kB worst case with full kept days for 10 years stays under 20 kB, and under the 5 kB extras budget. **OK.**
- Removing a wishlist book (no reading log) saves nothing (`keepDays` returns early on an empty list). **OK.**
- Old shelves: a reading-log day with amount 0 is deleted by `setDayAmountPatch`, so the new `amount > 0` filter in `readingStreak` changes nothing. **OK.**
- Two removals in a row, then a challenge save, then a treats save from a stale view that has no kept days: both days stay. **OK.**
- Online removal, then a reload: the day stays. **OK.**
- **FAIL: removing a book while offline (or while the save to the server fails) loses the kept day at the next reload.** The fake server rejected `saveChallenges` once. In the same view the day was there: "offline, same view kept: [ '2026-11-26' ]". After a remount with the server reachable again it was gone: "offline then reload kept: []". The cause: `useOwnChallenges` loads the server's list and lets it win (`remote.length > 0 || ... || synced(key)`), which overwrites this browser's copy with the bits in it. The device copy (`:extras`) still holds the day, but `extrasFrom` reads the device copy only when the list is full, so nothing uses it. The removed book itself does reach the server later, so the streak breaks after all, which is the very thing Hanna reported. This goes against D-0110 §3: "nothing clears a bit except the cleaner's year cap". To see it: in a test, mock `saveChallenges` to reject, call `keepDays([...])`, unmount, mount again with `loadChallenges` returning the old list, and read `extras.keptDays`.
- Found and not in this task's scope (for the architect): the evening reminder on the server misses kept days **every evening the streak lasts, not only on the evening of the removal** as D-0110 and the Notes say. With A covering 22–25 and 27 November and X covering only 26 November, `reminderMessage([A, X], '2026-11-28')` gives "🔥 6 days in a row". After X is removed, `reminderMessage([A], '2026-11-28')` gives "📖 A little reading?". The Goal names the reminder. This needs a follow-up: `src/server/reminders.ts` would read the challenges field, which is app code and needs no change to the server at Sander's home (Sander still reviews it, because it reads her data).

On the developer's noted choices:

- (a) Facts per reading day stay on the books: agreed. A fact for a day is a reward for that day (D-0110 §5).
- (b) Bingo's `readStart` stays: agreed. It is a book's own start day, not "did she read that day".
- (c) The dashboard's small month calendar shows no mark on a kept day: should change, but not before this task can pass. Done when 3 talks about "the calendar's read mark", and Hanna may well look at the dashboard calendar first. A quiet ✓ there, as on the Calendar page, keeps the two the same. Small, so it can go with the fix.
- (d) "your treats use one place" when only kept days fill the place: should change. With 49 challenges and no treats, Hanna would be told about treats she never made. Name the place neutrally (for example "your saved extras use one place"). Small, so it can go with the fix.
- (e) Only a shelf book writes days, and a "Waiting for you" wish writes none: fine as built. The code does not check `wish`, it just finds no reading log, and that is correct: a wish's days would already count in the streak today.

Verdict: **sent back to the developer.** The offline/failed-save loss of kept days has to be fixed with a test (for example: when the server's list wins on load, OR this browser's kept days, from the list and from the device copy, into it and save that back if bits were added). Fix (c) and (d) while at it.

Re-check after the send-back (tester, 2026-11-29, local 42a226a):

- My fail-once/reload scenario again (throwaway test against a fake server, deleted afterwards):
  - the save fails, then a reload → "reload kept: [ '2026-11-26' ] saves 1 challenges 1 serverHasDay true";
  - a second reload → "kept: [ '2026-11-26' ] saves 0" (no save loop);
  - a fresh device after that → "kept: [ '2026-11-26' ] saves 0 challenges 1".

  **Fixed.**
- New and affected tests (`OwnChallenges.kept.test.tsx`, `keptDays.test.ts`, `extras.test.ts`, Dashboard), run twice → "Test Files  5 passed (5); Tests  25 passed (25)" both times.
- `pnpm test` → "Test Files  236 passed | 2 skipped (238); Tests  2948 passed | 22 skipped (2970)", no failures, no retries.
- `pnpm exec tsc --noEmit` → exit 0. `pnpm run build` → "✓ built in 1.03s" / "✓ built in 1.02s" (`src/routeTree.gen.ts` put back).
- `git diff T-0139-treats --stat -- src/server/shelf.ts src/lib/shelfMerge.ts deploy/nas/ src/lib/library.ts` → empty.
- `pnpm exec harness check` → "✓ tasks: 100 tasks, index in step; ✓ decisions: 95 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current".
- (c) On a kept day with no book, the dashboard calendar shows a quiet ✓ (`aria-hidden`), and a screen reader hears "you read". (d) With no treat set, the full-list line says "your saved extras use one place", with a test. I read both in the diff, and the tests above cover them.
- The reminder stays out of scope: it needs `deploy/nas/` (Sander's), so it becomes a follow-up task.

Verdict: **passed** locally (nothing pushed, on Hanna's say-so). The task stays Doing for Hanna's own look (Done when 3) and the reminder follow-up.

# Log

- 2026-11-29 architect: wrote the task from Hanna's request and answers; recorded D-0110 (kept days as a yearly bitmap in the D-0107 extras entry, books' days ∪ kept days everywhere, no rewards, grey stone); fits the 5 kB extras budget and the 20 kB field, no change to shelf.ts, shelfMerge.ts or deploy/nas/; depends on T-0139, hooks named for T-0135 and T-0137; size small.
- 2026-11-29 developer: built kept days (D-0110): `src/lib/keptDays.ts` (bitmap per year, `cleanKeptDays`, `addKeptDays`/`mergeKeptDays`, `daysToKeep`, and the one function `readingDays(books, kept)`); `keptDays` in the extras entry (`extras.ts`, cleaned before treats so treats are trimmed first); `keepDays` in `useOwnChallenges`, and `saveExtras` now ORs in the latest kept days so a stale view never clears one; `removeKeepingDays` wraps both `removeBook` call sites in `src/routes/index.tsx` (only a shelf book writes days; a "Waiting for you" wish writes none, as its days never counted); `KeptDaysContext` carries the set to the views. Readers that take kept days: `readingStreak`, `weekDots`, `rhythm`, `monthWrap`, `yearNumbers`/`readingDays`, `yearReview`, `heatmap` (lightest shade, no pages/book), `monthSummary`, `yearLevels` (level 1), the Calendar page (a ✓ mark with no cover, "you read" for screen readers), streak badges, the garden's reading days, treat streaks (also from a sleep read, §6), `readOn`/`streakBefore`. Cookies, coins, minutes and pages stay on the books. Tests: `src/lib/keptDays.test.ts` (12). Check: 1. `pnpm test` → "Test Files 235 passed | 2 skipped (237); Tests 2946 passed | 22 skipped (2968)"; typecheck clean; `pnpm run build` → "✓ built". 2. `git diff T-0139-treats --stat -- src/server/shelf.ts src/lib/shelfMerge.ts deploy/nas/ src/lib/library.ts` → empty. 4. `harness check` → "✓ tasks: 100 tasks, index in step; ✓ decisions: 95 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current". For the architect: (a) `factCount.ts` facts left on the books: a fact per reading day is a per-day reward (D-0110 §5) and never goes back anyway; (b) `bingo.ts` `readStart` is a book's own start day, not "did she read", so unchanged; (c) the dashboard's own month calendar (`Dashboard.tsx`, covers from `monthEntries`) shows no mark on a kept day, only the Calendar page does; (d) `challengesFullLine`/`extrasOnDeviceOnly` still say "treats" when only kept days fill the extras place. Remaining: Hanna's local check (Done when 3) on demo data.
- 2026-11-29 tester: sent back: a kept day written while offline, or when the save to the server fails, is lost at the next reload, because the server's list wins on load (against D-0110 §3), so the streak breaks after all. Also fix (c) the mark in the dashboard's month calendar and (d) the "treats" wording. For the architect: the server reminder misses kept days every evening the streak lasts, not only on the evening of the removal.
- 2026-11-29 developer (send-back): on load, when the server's list wins, `useOwnChallenges` now ORs this browser's kept days (its saved copy and the device copy) into the server's (`keptToSaveBack` in `keptDays.ts`) and saves the list back only when that added a bit, so a day kept offline or during a failed save survives the reload (D-0110 §3). Test `src/components/OwnChallenges.kept.test.tsx`: a fake server fails the first save, the hook is mounted again, the day is still there and saved back once; a third mount saves nothing. It fails without the fix ("1 failed | 1 passed") and passes with it. (c) the dashboard's week calendar shows the same quiet ✓ on a kept day (and "you read" to a screen reader). (d) `challengesFullLine` says "your saved extras use one place" when no treat is set, with a test. The 20:00 reminder: `src/server/reminders.ts` gets each person's books from the account server's nightly route (`deploy/nas/pb_hooks/reminders.pb.js`), which sends no challenges, so reading kept days there needs a change in `deploy/nas/` (Sander's). Not done; for a follow-up task. Check: `pnpm test` → "Test Files 236 passed | 2 skipped (238); Tests 2948 passed | 22 skipped (2970)"; typecheck clean; `pnpm run build` → "✓ built"; `git diff T-0139-treats --stat` on shelf.ts, shelfMerge.ts, deploy/nas/, library.ts, reminders.ts → empty; `harness check` → "✓ tasks: 100 tasks, index in step; ✓ decisions: 95 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current". Remaining: Hanna's local check (Done when 3) on demo data; the reminder follow-up.
- 2026-11-29 tester: passed (re-check after the send-back: after a failed save and a reload the day is still there and is saved back once; tests, build and harness check green; protected files untouched). Remaining: Hanna's local check on demo data (Done when 3); the follow-up task for the server reminder (needs deploy/nas/, Sander's); pushing and the pull request, on Hanna's say-so.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
