---
id: T-0133
title: "Make the 20:00 reminder talk about her books, and open the book it names"
description: "The reading reminder picks the strongest personal message (a book nearly done, a streak in danger, the next book of a series, else the friendly text) and tapping it opens that book's panel with the page slider."
status: Doing
size: full
depends_on: []
decisions: [D-0101, D-0075, D-0025, D-0100, D-0089, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/293"]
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
7. `src/lib/reminder.test.ts` checks the exact words of *Design*: title `📖 Almost done` with
   `38 pages left in <title>. Finish it tonight?`, `1 page left in …`, the time form
   (`1 h 20 min left in …`) and the percentage form (`8% left in …`); title `🔥 <N> days in a row`
   with `Read a little of <title> to make it <N+1>.` and, with no book to name,
   `Read a little today to make it <N+1>.` and url `/`; title `📚 <series>` with
   `3 of 5 read. Book 4 is waiting.` and, without a number, `3 of 5 read. <title> is waiting.`;
   a book title over 40 characters (and a series name over 30) cut at a space with `…`.
8. A test shows the streak's book when two *reading* books were read: the one read on the later
   day, and on the same day the one with more progress; a paused or sleep-read book is never it.
9. On the deploy preview, opening `/?book=<id>` of a *reading* book: in a computer-sized window
   and at 390 × 844 the panel is on the Reading tab with the Progress slider visible without
   scrolling and focused (arrow keys move it); the address then shows no `book`; Back doesn't
   reopen the panel and a reload shows the shelf with no panel. A *want* book opens with focus
   on Status. An unknown id shows the shelf with no message.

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

Designed 2026-11-28 for D-0101, in the voice of T-0122 ("fewer words") and D-0014 (no
explanations). Looked at: the current reminder (`REMINDER_MESSAGE`), the dashboard's streak line
(`streakLine`, "read today to make it N"), the Today strip, and the book panel on computer (side
panel) and phone (bottom sheet, its height remembered, T-0037).

## The notification

A phone's lock screen shows about 30 characters of title and one or two lines of body, and cuts
the rest. So the title is short, the number comes first in the body, and the book's title sits
where a cut costs least. Every title starts with an emoji, as the live one does.

**Long names.** A book title longer than 40 characters is cut at the last space before 40 and
ends in "…"; a series name longer than 30 the same way. The title used is the one on her shelf
(`book.title`, so a title she shortened stays short). No quotes or italics around titles:
notifications show plain text.

### 1. A book nearly done

| | Words |
| --- | --- |
| Title | `📖 Almost done` |
| Body, pages | `38 pages left in The Hobbit. Finish it tonight?` (1 page: `1 page left in …`) |
| Body, listened, with a length | `1 h 20 min left in The Hobbit. Finish it tonight?` |
| Body, neither | `8% left in The Hobbit. Finish it tonight?` |
| Opens | `/?book=<id>` |

- **Pages left** = pages × (1 − progress), rounded up, at least 1 (80% of 190 → 38).
- **Time left** = minutes × (1 − progress), rounded up to a whole minute, written as the app
  writes durations everywhere (`formatDuration`: `45 min`, `2 h`, `1 h 20 min`).
- **Percentage left** = (1 − progress) × 100, rounded up, at least 1, no decimals.
- Which one: a book she only listens to (`listenOnly`) with `minutes` → time; otherwise a book
  with `pages` → pages; otherwise the percentage. A listen-only book without minutes uses the
  percentage, not its pages.
- "Only" from the first draft is dropped: the number says it.

### 2. A streak in danger

| | Words |
| --- | --- |
| Title | `🔥 5 days in a row` |
| Body, with a book | `Read a little of The Hobbit to make it 6.` |
| Body, no book to name | `Read a little today to make it 6.` |
| Opens | `/?book=<id>`, or `/` with no book |

The number is always 3 or more, so "days" is always plural. The words echo the dashboard's line
("🔥 5 days in a row, read today to make it 6"), so the two read as the same streak.

**Which book, when she reads several.** Among books with status *reading* (not paused, not a
sleep read): the one with the latest day in its reading log before today. On a tie (two books
read that day), the one with the most progress, then the title in alphabetical order, so the
choice never wobbles between two sends. When no *reading* book has anything in its log, the
*reading* book with the most progress. When she has no *reading* book that isn't a sleep read,
the body without a book, and the shelf.

**The open question (sleep reads in the number).** The message shows one number, N, from one
place. If Hanna keeps D-0101 as it is, N is the dashboard's `readingStreak` count up to
yesterday. If she decides days with only a sleep read don't count, N is the same count with those
days left out, and the 3-day threshold applies to that N. The words, the book choice and the link
don't change either way; the developer keeps the count in one small function so the answer is a
one-line change. (If the answer is "don't count", the dashboard's number would differ from the
message unless it changes too; that is the architect's to record.)

### 3. The next book of a series

| | Words |
| --- | --- |
| Title | `📚 Wheel of Time` (the series' name as on the Series page) |
| Body, the book's number known | `3 of 5 read. Book 4 is waiting.` |
| Body, no number | `3 of 5 read. The Eye of the World is waiting.` |
| Opens | `/?book=<id of that book>` |

"3 of 5" are the counts on the Series page (`allSeries`): books read, books of the series on her
shelf. "Book 4" is the book's number in the series (as the Series page shows it); a book without
one is named by its title instead.

### 4. Otherwise

Exactly the live text, unchanged: title `📖 A little reading?`, body
`Nothing logged for today yet. Even a few pages count.`, opens `/`.

## Tapping it: the book opens

The same as tapping the book on the shelf, with three differences: the panel opens on its
**Reading** tab, the **Progress slider** is in view, and keyboard focus is on it. Nothing new is
added to the screen: no banner, no "from your reminder" line, no toast.

**Computer.** The shelf, the book pulled out as when clicked, and the panel on the right as now.
Reading tab selected; Status and Progress (slider plus the percentage / page / listening time
fields) visible without scrolling. Focus on the slider, so the arrow keys move it straight away.

**Phone (upright).** The shelf with the bottom sheet at the height she last left it (this does not
change or save the sheet's height). Reading tab selected. If the Progress slider is below the
sheet's visible part, the sheet's content scrolls just far enough to show it; the title stays at
the top as it always does. Focus on the slider (a range control brings up no keyboard).

**Phone (sideways)** and small windows: the same, at the sheet height the app already uses there.

**A series' next book** (status *want*) has no slider: the Reading tab shows Status (Want to read)
at the top, and focus goes to the Status choice, so changing it to Reading is one step away. On a
phone this only places focus; it doesn't open the list by itself.

**Screen reader.** Focus lands inside the panel "Details for <title>", on "Progress, slider, 80%"
(or the Status choice, "Want to read"), so the book and the next step are read out without
hunting. The tabs work as they do now.

**The address.** `?book=<id>` is taken off with a replace, not a new history step: Back goes where
it went before the tap (or leaves the app), and a reload shows the shelf with no panel open.

**States.**

| Situation | What she sees |
| --- | --- |
| App closed | The app starts, the shelf shows from the phone's copy, then the panel opens as above. |
| App open on another page (Stats, Series, a challenge…) | That window goes to the shelf and opens the panel. |
| Another book's panel open | It switches to the named book, as tapping another spine does (what she typed is saved first). |
| A filter or search hides the book's spine | The panel still opens; the filter stays as it was. |
| The book only arrives with the sync | The shelf shows first; the panel opens as soon as the book is there. |
| The book never arrives (removed, other account, not synced) | The shelf, no panel, no message, no error. It stops waiting once the first sync has finished. |
| Offline | The phone's copy of the shelf is used; if the book is in it, it opens as usual. |
| Signed out | The shelf as a signed-out visitor sees it; the id isn't found, so no panel. |
| The friendly text (`/`) | The shelf, as tapping the reminder does now. |

## Review after the build

Reviewed 2026-11-28 on the deploy preview of PR #293 (commit 909a278), with a local shelf in the
browser (no account server on the preview): *The Hobbit* reading at 80% of 190 pages, *The Eye of
the World* want (Wheel of Time, book 1), *Dune* read. Checked in a headless browser at 1366 × 800,
390 × 844 (phone, touch) and 844 × 390 (phone sideways), with screenshots of each state.

**The words** (read in `src/lib/reminder.ts`, not seen on a phone: the preview sends no push).
All four messages match *Design* word for word: `📖 Almost done` with pages / `1 page` / time
(`formatDuration`) / percentage, the listen-only book without minutes falling to the percentage;
`🔥 N days in a row` with and without a book; `📚 <series>` with `Book N` or the title; the friendly
text unchanged. Rounding up with the float guard (80% of 190 → 38), titles cut at 40 and series
names at 30 with `…`, the streak's book chosen by latest day, then progress, then title. Matches.

**Done when 9, on the preview.**

| Check | Computer 1366 × 800 | Phone 390 × 844 |
| --- | --- | --- |
| `/?book=<reading book>`: panel "Details for The Hobbit", Reading tab | yes | yes |
| Progress slider visible without scrolling | yes (side panel) | yes (bottom sheet, default height) |
| Focus on the slider; ArrowRight moves it | yes, 80 → 81 | yes, 80 → 81 |
| Address afterwards | `/` | `/` |
| History: one entry, Back leaves the app | yes (Back → the page before) | yes |
| Reload | shelf, no panel | shelf, no panel |
| `/?book=<want book>` | Reading tab, focus on Status "Want to read" | the same, focus ring visible |
| `/?book=<unknown id>` | shelf, no panel, no message, address `/` | the same |
| Page errors or console errors | none | none |

Nothing extra appears on screen (no banner, no toast), as designed.

**Differences.**

1. *Phone sideways (844 × 390), not required by Done when 9:* the panel scrolls just far enough
   that the slider sits on its bottom edge, so the percentage and page fields under it are out of
   view and the book's title is partly cut at the top. The slider is visible and focused, which is
   what the design asks ("just far enough"). **Not a blocker.** A possible later polish: scroll the
   slider to the middle of the panel instead of its edge, so its number fields show too.
2. Not checkable on a preview: the tap on a real notification (service worker navigating an open
   window), the app-on-another-page and book-only-after-sync states. The service worker change and
   the waiting-for-sync logic are covered by tests; the phone check after the merge (Done when 6)
   stays with Hanna.

**Verdict:** matches the design; passes to the tester.

# Test

Tested 2026-11-28 by the tester on commit 390d5bb, in a separate worktree after
`pnpm install --frozen-lockfile` ("Done in 17s").

**CI** (`gh run view 46178336375`): attempt 1, conclusion success; `checks / checks` pass
(1m36s), "Test Files 231 passed | 2 skipped (233)", "Tests 2890 passed | 22 skipped (2912)",
build "✓ built", `harness check` green. No retry anywhere in the log (no "retry", "flaky" or the
CreaturesPage "window is not defined" teardown failure). `checks / shards` and `checks / e2e` are
skipped as on every pull request here (no e2e shards configured; the same on merged PR #291);
Netlify's header, redirect and pages rows are informational skips. Deploy preview: ready.

**Done when, run here:**

1. `pnpm exec vitest run src/lib/reminder.test.ts` → "Test Files 1 passed (1), Tests 32 passed
   (32)". With `--reporter=verbose` every case shows by name: "a reading book at 80% of 190
   pages: 38 pages left, opening that book", "two nearly-done books: the one with the least
   left", "a paused book at 90% is not named", "a book she only listens to, with minutes: the
   time left, not pages", "reading on the 3 days before today and none today: the streak
   message with the book", "only 2 days: not the streak message", "books 1–3 of 5 read and book
   4 want", "book 4 not out yet: no series message", "book 3 unread: book 4 is never named",
   the sleep-read case in each rule, "an empty shelf: exactly the friendly text, opening the
   shelf".
2. `src/components/useBookFromLink.test.tsx` → 5 passed, among them "a book being read: its panel
   on the Reading tab, the Progress slider focused, and book taken off the address" and "an
   unknown id: the shelf, no panel, no error, and the id dropped once the sync has finished".
3. `src/lib/offline.test.ts` → "tapping the reminder > goes to the notification's address in a
   window that is already open" passes.
4. `git diff --stat origin/main -- deploy/nas src/lib/shelfMerge.ts src/server/shelf.ts .github
   netlify netlify.toml` → empty.
5. `pnpm exec harness check` → "✓ tasks: 98 tasks, index in step", "✓ decisions: 93 records,
   index complete, 4 overrules valid", "✓ engineers: 2 listed", "✓ generated files: current".
   `pnpm test` and `pnpm run build`: green in CI (above), not repeated.
6. Not runnable by the tester: Hanna's phone after the merge (on the `Remaining:` line).
7. and 8. Among the 32 reminder tests by name: "one page left says "1 page"", "neither pages
   nor a length (or a listen-only book without minutes): the percentage", "no book to name
   (only a finished one was read): the words without a book, and the shelf", "without a number:
   the title instead", "a book title over 40 characters is cut at a space with "…"", "a series
   name over 30 characters the same way", "the one read on the later day", "read on the same
   day: the one with more progress", "a paused or sleep-read book is never it".
9. On the deploy preview with Playwright (a local shelf in the browser: *The Hobbit* reading 80%
   of 190, *The Eye of the World* want, a reading book with a 67-character title), at 1366 × 800
   and 390 × 844 (touch): `/?book=hob` → panel "Details for The Hobbit", tab Reading, focus on
   the slider at 80, slider inside the window, ArrowRight → 81, address `/`; reload → no panel;
   from `?view=dashboard`, then `/?book=hob`, Back → `?view=dashboard` with no panel;
   `/?book=eye` → focus on the Status select ("want"); unknown id → shelf, no panel, address
   `/`. No page or console errors at either size.

**Repeated:** the new and affected tests (`reminder`, `useBookFromLink`, `offline`,
`server/reminders`, the four `BookPanel.*` tests, `insights`, `inspectPlacement`, `PriceField`,
`SpineColourField`, `didNotFinish`), 5 runs with `--maxWorkers=4` → "Test Files 13 passed (13),
Tests 247 passed (247)" every time. `reminder.test.ts` also under `TZ=UTC`,
`America/Los_Angeles`, `Pacific/Kiritimati` and `Europe/Amsterdam` → all passed (the streak's
day doesn't shift with the server's time zone).

**Tried to break it** (a throwaway test file, deleted afterwards, and the preview):

- Sleep reads: a whole series ticked as a sleep series, plus a sleep read at 90% that also holds
  the 3-day streak → `🔥 3 days in a row` / `Read a little today to make it 4.` / `/`: nothing
  named (the days count, as Hanna decided).
- Book 4 before book 3: book 3 *reading* at 20% → the friendly text; book 3 *paused* → the
  friendly text; book 3 *want* → "2 of 5 read. Book 3 is waiting."; book 4 read but book 3 not
  → "Book 3 is waiting.". Book 4 is never named ahead of book 3, book 5 never.
- Empty shelf, `null`, `undefined` → exactly `REMINDER_MESSAGE`; changing the returned object
  doesn't change the constant. Empty shelf on the preview with `/?book=hob` → shelf, no panel.
- Long names: 60 characters without a space → cut at 40 with "…"; exactly 40 → unchanged; a
  long series → `📚 A Song of Ice and Fire and…`. A long-titled book opens from its link with
  the slider in view on the phone.
- Odd progress (NaN, -1, 1, 1.5, 0.7499999) → never "Almost done", no "NaN" in the words;
  99.9% of 1000 pages → "1 page left"; an id with spaces, `&` and `/` → encoded in the url.
- A streak across the year's end (29–31 December, today 1 January) → `🔥 3 days in a row`.
- Tap with the app open: the service worker test covers focus, then navigating to the url, and
  a new window when navigating fails. Two links in a row: the second book replaces the first.
  `?book=` empty or a 5000-character id → shelf, no panel, no error.

**Observations, not blockers:**

- A cut title ends in "…." before "Finish it tonight?" (`… Long Title Of A…. Finish it
  tonight?`), as the design's rules give; for the UX designer to look at some time.
- `/?view=dashboard&book=hob` (not a link the app makes) goes to the shelf with the book open,
  although `validateSearch` means to drop `book` when a view is set. Harmless; for the developer.
- `/?book=` with an empty value stays in the address (no panel).

**Verdict: passed.** What remains is Hanna's check on her phone (Done when 6).

# Log

- 2026-11-28 architect: turned backlog item 1 into this task and recorded D-0101 (message order,
  75% threshold, streak 3+ from the dashboard's count, sleep reads never named, `/?book=<id>`
  opens the book on its Reading tab, the service worker goes to the address); nothing needs
  Sander; size full.
- 2026-11-28 ux-designer: designed (the four messages' exact words, the streak's book choice,
  the panel on arrival from the link on computer and phone; works either way on the open
  sleep-read question); Done when 7-9 added.
- 2026-11-28 Hanna (via the coordinator): approved the wording as designed; days with only a
  sleep read **do** count toward the streak number, the same as the dashboard (as D-0101 §3
  already says). The open question in *Design* is closed: N is the dashboard's count.
- 2026-11-28 developer: built `reminderMessage(books, today)` in `src/lib/reminder.ts` (nearly
  done → streak 3+ → series' next book → the friendly text; sleep reads and wishes never named;
  the streak in one function, `streakBefore`, from `readingStreak` up to yesterday;
  `streakBook`; `shorten` for long names); `src/server/reminders.ts` sends it.
  `/?book=<id>` in `validateSearch` and `useBookFromLink` (`src/components/useBookFromLink.ts`)
  open the book on its Reading tab, waiting for the sync and dropping an unknown id quietly,
  then take `book` off the address with a replace; `BookPanel` takes `focusStart` and focuses
  the Progress slider (Status for a book without one), scrolled into view. `public/sw.js`
  `notificationclick` focuses an open window and navigates it to the address (a new window
  when none is open or it can't be navigated). Check: `pnpm exec vitest run
  src/lib/reminder.test.ts src/components/useBookFromLink.test.tsx src/lib/offline.test.ts
  src/server/reminders.test.ts` → "Test Files 4 passed (4), Tests 51 passed (51)";
  `pnpm test` → "Test Files 231 passed | 2 skipped (233), Tests 2890 passed | 22 skipped";
  `pnpm run build` → "built"; `tsc --noEmit` clean; `git diff --stat origin/main --
  deploy/nas src/lib/shelfMerge.ts src/server/shelf.ts .github netlify netlify.toml` → empty.
  This branch also carries the backlog addition from PR #292 (closed). For the architect: in
  `BookPanel`, `takeWantedTab()` is taken in the `useState` initializer and again by the
  `[book.id]` effect on mount, which looks like it resets a wanted tab (T-0129's Missing
  details) to Reading; not changed here.
- 2026-11-28 ux-designer: reviewed: matches (Done when 9 checked on the deploy preview at
  1366 × 800 and 390 × 844, all rows yes; one non-blocking note for phone sideways).
- 2026-11-28 tester: passed (Done when 1-5 and 7-9 run, CI green on attempt 1, no sleep read
  ever named, book 4 never before book 3).
- Remaining: Hanna confirms on her phone after the merge that an evening reminder names one of
  her books and tapping it opens that book with the slider (Done when 6).
