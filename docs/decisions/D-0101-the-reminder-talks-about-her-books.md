---
id: D-0101
title: "The 20:00 reminder names her strongest reason to read, worked out from her books, and opens that book"
description: "On days without reading the reminder still comes at 20:00, but its words are chosen from her books in a fixed order (a book nearly done, a streak of 3+ days in danger, the next book of a series she is in, else the friendly text), never naming a sleep read; tapping opens that book on its Reading tab through /?book=<id>."
status: Accepted
date: 2026-11-28
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [reminder, notifications, series, navigation]
---

# Context

The reading reminder (#163, D-0075) has been live since 24 November 2026 with one fixed text. On
28 November 2026 Hanna agreed in a feature chat that it should talk about her own books, in an
order she chose, and that tapping it should open the book it names with the page slider ready.
The server already has each person's books when it decides whether to send (`readOn`), so the
words can be worked out there, from the books alone, with nothing new saved and nothing on the
server at Sander's home or on Netlify changed. The app had no way to open a book from an
address, and the service worker only focused an open window without going to the address.

# Decision

1. **When:** unchanged. One reminder at 20:00 Amsterdam time, only on a day without reading
   (`readOn`). No extra times (she declined them).
2. **Which words**, the first that applies:
   1. **A book nearly done:** a book with status *reading* (not paused) and at least 75%
      progress but not finished. The one with the least left wins. Paper or e-book with a page
      count: "Only 38 pages left in *Title*. Finish it tonight?"; a book she only listens to,
      with a length: the time left ("Only 1 h 20 min left in *Title* …"); neither: the
      percentage.
   2. **A streak in danger:** the streak she sees on the dashboard (`readingStreak`, counted up
      to yesterday because today has no reading) is 3 days or more. Names the number of days;
      opens the book she read most recently that is still being read, or the shelf when there
      is none.
   3. **The next book of a series she is in:** a book from `readNextChoices` (so series in
      order, nothing not out yet, no sleep reads, D-0025) whose series has at least one book
      read. "*Series*: 3 of 5 read. Book 4 is waiting." with the counts of the Series page
      (`allSeries`). When several qualify, the series she finished a book of most recently.
   4. **Otherwise** the text that is live now.
3. **Sleep reads are never named** (Hanna, 28 November 2026): a sleep read is never the nearly
   done book, the streak's book or the series' next book. The streak number itself is the one
   on her dashboard, so the two never disagree.
4. **Tapping opens the book:** the notification's address is `/?book=<id>` (the shelf, `/`, for
   the friendly text). The app opens that book's panel on its Reading tab, which shows the
   page slider for a book being read, and then drops `book` from the address so Back and a
   reload don't open it again. An id that isn't on her shelf just shows the shelf. The service
   worker goes to the address in an open window too, instead of only focusing it.
5. All of this is a pure function in `src/lib/reminder.ts` (books, today) → {title, body, url},
   tested there; `src/server/reminders.ts` only calls it.

# Rationale

The order is Hanna's. Working it out from the books keeps it free, safe and testable, like the
shop and the garden; nothing about how the shelf is saved changes. A search parameter on `/` is
how every other page of the app is opened (`?view=`), so the deep link follows that.

# Consequences

The book's title and series appear on her lock screen; that is what she asked for. A device whose
copy of the shelf hasn't synced yet may not find the book, and then shows the shelf. Nothing in
`deploy/nas/`, `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/` or Netlify's settings
changes, so this needs nothing from Sander.

# Guidance for agents

`reminderMessage` (or similar) in `src/lib/reminder.ts`; `REMINDER_MESSAGE` stays as the
fallback. Pass the Amsterdam day (`amsterdamDay`) into the streak, not the server's clock.
`book` in `validateSearch` in `src/routes/index.tsx`, opened with `select` and
`openNextBookOn('reading')`; `notificationclick` in `public/sw.js`.
