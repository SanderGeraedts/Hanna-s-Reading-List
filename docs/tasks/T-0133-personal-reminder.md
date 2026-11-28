---
id: T-0133
title: "Make the 20:00 reminder talk about her books, and open the book it names"
description: "The reading reminder picks the strongest personal message (a book nearly done, a streak in danger, the next book of a series, else the friendly text) and tapping it opens that book's panel with the page slider."
status: Open
size: full
depends_on: []
decisions: [D-0101, D-0075, D-0025, D-0100, D-0089, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Item 1 of the queue Hanna agreed on 28 November 2026 (`docs/backlog.md`, "reasons to read every
day"). The reading reminder (#163, live since 24 November 2026) keeps coming at 20:00 only on
days without reading, but its words now come from her books, in the order of D-0101: a book
being read that is nearly done, then a streak of 3+ days in danger, then the next book of a
series she is in, then today's friendly text. Sleep reads are never named. Tapping the
notification opens the book it names on its Reading tab, with the page slider ready.

Three parts, all app code:

1. **The words:** a pure function in `src/lib/reminder.ts`, (books, today) → `{title, body, url}`,
   with a test next to it; `src/server/reminders.ts` sends its result instead of the constant
   `REMINDER_MESSAGE` (which stays as the fallback text).
2. **Opening a book from an address:** `/?book=<id>` opens that book's panel on the Reading tab
   and then drops `book` from the address. The app can't do this yet (only `?view=` and
   friends exist in `validateSearch` in `src/routes/index.tsx`).
3. **The tap:** `notificationclick` in `public/sw.js` only focuses an open window and ignores the
   address; it must go to the address in that window too (or open a new one).

# Done when

1. `pnpm exec vitest run src/lib/reminder.test.ts` passes, with a test for each of these, and a
   reader can see each one by name in the output:
   - a *reading* book at 80% of 190 pages → body "Only 38 pages left in <title>. Finish it
     tonight?" (or the designer's final wording) and url `/?book=<its id>`;
   - two nearly-done books → the one with the least left; a *paused* book at 90% → not named;
   - a nearly-done book she only listens to, with minutes → the time left, not pages;
   - no nearly-done book, reading log on the 3 days before today and none today → the streak
     message; with only 2 days → not the streak message;
   - no nearly-done book and no streak, books 1–3 of a 5-book series read and book 4 *want* →
     "<Series>: 3 of 5 read. Book 4 is waiting." and url `/?book=<book 4's id>`;
   - book 4 not out yet, or book 3 unread → no series message (the read-next rules);
   - every case above with the book made a sleep read (`sleepRead` or its series ticked) → that
     book is never named, and the next rule (or the friendly text) applies;
   - an empty shelf → exactly the current friendly title and body, url `/`.
2. A test in `src/routes/` or `src/components/` shows that opening `/?book=<id>` of a book being
   read shows that book's panel with its Progress slider, and that an unknown id shows the
   shelf without an error.
3. `src/lib/offline.test.ts` (or a new test) shows `notificationclick` in `public/sw.js` uses the
   notification's url for a window that is already open.
4. `git diff --stat origin/main` on the pull request lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`.
5. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
6. Hanna confirms on her phone, after the merge, that an evening reminder names one of her
   books and tapping it opens that book with the slider (a human check: it goes on a
   `Remaining:` line).

# Notes

- **Decision:** D-0101 (the order, the thresholds, sleep reads, the `?book=` link). D-0075 is the
  reminder as Sander approved it: its timing, keys and the server at his home stay as they are.
- **Where the code is:** `src/lib/reminder.ts` (`REMINDER_MESSAGE`, `readOn`, `amsterdamDay`),
  `src/server/reminders.ts` (sends with web-push, already has `item.books`),
  `readingStreak` in `src/lib/insights.ts` (it reads the day from the clock: pass the Amsterdam
  day, or compute from `today`, so the server's time zone can't shift it),
  `readNextChoices` in `src/lib/readNext.ts`, `detectSeries` / `seriesGroups` in
  `src/lib/series.ts`, `allSeries` in `src/lib/seriesPage.ts` (the "3 of 5" counts),
  `nextInSeries` in `src/lib/seriesChallenge.ts`, `isSleepRead` / `sleepReadIds` in
  `src/lib/sleepSeries.ts`, `listenOnly` in `src/lib/listening.ts`, `progress` (0..1), `pages`
  and `minutes` on `Book` in `src/lib/library.ts`.
- **Opening a book:** `select(id)` in `src/routes/index.tsx`; `openNextBookOn('reading')` in
  `src/components/BookPanel.tsx` (T-0129) opens the panel on a tab. The slider shows on the
  Reading tab for books *reading* or *paused*; a series' next book is *want*, so it opens on its
  Reading tab with the status. The shelf loads from the browser first and then syncs: try
  again when the books change, and give up quietly if the book never appears.
- **Earlier work to read:** T-0129 (opening a book on a tab), T-0132 / D-0100 (series counts),
  #163 / PR #165 (the reminder).
- **Nothing for Sander:** the payload already went through web-push; only its words change. No
  new password, setting, collection or scheduled job. If the build turns out to need anything in
  `deploy/nas/`, `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, `.github/` or Netlify's
  settings, stop and tell Hanna before going on.
- Never test against the real account server (G-0019): the server part is tested with a fake
  `pb` and web-push, like any existing test of `reminders.ts`, or through the pure function only.
- `src/components/CreaturesPage.test.tsx` failed once in CI on PR #292 with "window is not
  defined" during teardown, unrelated to this work. If it fails again, say so in the task and
  don't count a retry as a pass.

# Design

For the UX designer, before the build: the exact title and body of each of the four messages
(short enough for a phone's lock screen, in the app's voice), the streak's book choice when she
reads several, and what she sees when the panel opens from a notification (phone and computer).

# Test

# Log

- 2026-11-28 architect: turned backlog item 1 into this task and recorded D-0101 (message order,
  75% threshold, streak 3+ from the dashboard's count, sleep reads never named, `/?book=<id>`
  opens the book on its Reading tab, the service worker goes to the address); nothing needs
  Sander; size full.
