---
id: T-0137
title: "Look back on her week on Sunday, and welcome her back after days without reading"
description: "A Your week card on the Today dashboard on Sundays (reading days, pages, books finished, creatures, shop, one quiet goal for next week, Share my week picture) and a welcome back after missed days (the shelf pet waves after 1–2, a warm card with the easiest way back after 3+)."
status: Open
size: full
depends_on: []
decisions: [D-0105, D-0092, D-0093, D-0013, D-0014, D-0033, D-0084, D-0091, D-0101, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Items 4 and 6 of the queue Hanna agreed on 28 November 2026 ("reasons to read every day",
group (d) in `docs/backlog.md` on the branch of T-0134): both are what the Today dashboard says
about her recent days. The rules are in D-0105; in short:

1. **Your week:** on Sunday only, a card near the top of the Today dashboard looks back on
   Monday to today: reading days, pages read and time listened, books finished (covers that
   open the book), what the creatures and the shop did, and **one** small quiet goal for next
   week worked out from the week (finish the book she can finish within 7 days, else read on one
   more day than this week). The goal is never saved; next Sunday says so briefly when it was
   met and says nothing when it wasn't. A **Share my week** button makes a picture like the
   year wrap-up's.
2. **Welcome back:** after 1 or 2 days without reading, the shelf pet waves once that day with a
   short "Nice to see you" (the line shows in Reading today when there is no shelf pet). After 3
   or more days, a warm welcome card at the top of Today with the easiest way back (the book
   being read with the least left, else the shortest want-to-read book on her shelf), with no
   word about streaks, the number of days or anything lost; the streak line is left out that day.

Sleep reads never count and are never named. Nothing new is saved except the pet's
once-a-day wave flag in the browser. All app code; nothing waits for Sander.

# Done when

1. `pnpm exec vitest run src/lib/yourWeek.test.ts src/lib/welcomeBack.test.ts` (or the files the
   developer names in the log) passes, and a reader can see each of these by name:
   - **week:** for a Sunday, a week with reading on Mon, Wed and Sun → 3 reading days, the
     pages are the days' shares times the books' pages, and a book finished on Wednesday is in
     the week's finished books;
   - a day with only a sleep read is not a reading day, adds no pages, and a sleep read
     finished that week is not in the finished books;
   - the card shows on a Sunday and not on a Saturday or a Monday (a function of the day);
   - **goal:** a reading book `daysToFinish` puts within 7 days → "Finish <title>"; none, with
     3 reading days → read on 4 days; 7 reading days → 7; 0 reading days → 1; a sleep read is
     never the goal's book;
   - last week's goal met → next Sunday's "met" line; not met → no line at all;
   - **welcome:** last non-sleep reading yesterday → no welcome; the day before yesterday → the
     short welcome (1 missed day); 2 missed days → short; 3 or more → full; no reading ever →
     none; only sleep reads in the days between → those days count as missed;
   - the full welcome's book is the reading book with the least left, never a sleep read or a
     paused book; with no reading book, the shortest out-already want-to-read book that is not
     a wish; with neither, no book;
   - none of the welcome texts contains "streak", "missed", "again", "lost" or a number of days.
2. A component test shows the welcome card's button opens its book, the Your week card's
   covers open their book, and on a full-welcome day Reading today has no streak line.
3. The shop and creatures parts come from the existing sums (`tradeSince`, `deriveCreatures`,
   `thisWeek`), each part hidden when it has nothing to show (a test or the tester's check).
4. `git diff --stat origin/main` on the pull request lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`,
   and no new field on `Book` in `src/lib/library.ts`.
5. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
6. The UX designer's review after the build confirms the cards, the wave and the share picture
   match the design, on a phone and a computer, with no pop-up.
7. Hanna confirms after the merge, on a Sunday, that Your week looks right and Share my week
   makes a picture, and once she sees a welcome that it feels kind (a human check: it goes on a
   `Remaining:` line).

# Notes

- **Size full:** two new dashboard cards, a new shelf pet pose and a new share picture. The UX
  designer designs before the build: the Your week card (phone and computer, Sunday), the
  short and full welcome, the wave, the share picture, and whether last week's goal shows as a
  line in Reading today during the week. Few words (T-0122, D-0014).
- **Code to read:** `src/components/Dashboard.tsx` and `src/lib/todayDashboard.ts` (Reading
  today, `weekDots`, `streakLine`); `src/lib/insights.ts` (`readingStreak`);
  `src/lib/readingLog.ts` (`amountText`, a day's share); `src/lib/sleepSeries.ts`
  (`sleepReadIds`); `src/lib/finishEstimate.ts` (`daysToFinish`); `src/lib/reminder.ts`
  (how T-0133 leaves sleep reads out and picks the book with the least left);
  `src/lib/creatures/cookies.ts` (`readingDays`, `thisWeek`), `src/lib/creatures/creature.ts`
  (`hatchDay`); `src/lib/bookshop/shop.ts` (`tradeSince`); `src/lib/shareImage.ts` and
  `src/components/WrapUpCard.tsx` / `YearStory.tsx` (the year wrap-up's share);
  `src/components/creatures/ShelfPet.tsx`, `useShelfPet.ts` and `src/lib/creatures/shelfPet.ts`
  (`cheerKey`, the cheer pose, for the wave).
- **Built at the same time, not on `main`:** T-0134 (finishing party, PR #294), T-0135 (garden
  stepping-stone path), T-0136 (bookshop orders and series eggs). Build what exists now: the
  reading days as coloured marks, the shop's sales and the creatures' week. Whichever of T-0135,
  T-0136 and this task merges last adds the stones and the orders filled to the card (D-0105
  §2); leave a clear place for them.
- **Opening a book:** the app already opens a book from `/?book=<id>` (T-0133, D-0101 §4) and
  from the dashboard; use the same way.
- **Sleep reads and the streak:** the dashboard's streak counts sleep-read days (D-0101 §3) but
  the welcome doesn't (Hanna's rule); that is why the streak line is left out on a welcome day.
- **Doesn't need Sander:** no server change, no new saved field, no change to how the shelf is
  saved. If the design turns out to need one, stop and tell Hanna first.
- Local runs on the browser shelf or a local PocketBase only (G-0019).

# Design

# Test

# Log

- 2026-11-28 architect: task written from backlog items 4 and 6; D-0105 recorded (Sunday look-back with one never-saved goal and Share my week; welcome back after 1–2 and 3+ missed days, no guilt, sleep reads never count); size full, to the UX designer.
