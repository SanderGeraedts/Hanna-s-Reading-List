---
id: T-0137
title: "Look back on her week on Sunday, and welcome her back after days without reading"
description: "A Your week card on the Today dashboard on Sundays (reading days, pages, books finished, creatures, shop, one quiet goal for next week, Share my week picture) and a welcome back after missed days (the shelf pet waves after 1–2, a warm card with the easiest way back after 3+)."
status: Doing
size: full
depends_on: []
decisions: [D-0105, D-0092, D-0093, D-0013, D-0014, D-0033, D-0084, D-0091, D-0101, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/295"]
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
   word about streaks, the number of days or anything lost.

A day with only a sleep read counts as a reading day, for the week and for the welcome, like the
streak (Hanna, 28 November 2026); sleep reads never add pages, finished books or rewards, are
never suggested and are never named. Nothing new is saved except the pet's
once-a-day wave flag in the browser. All app code; nothing waits for Sander.

# Done when

1. `pnpm exec vitest run src/lib/yourWeek.test.ts src/lib/welcomeBack.test.ts` (or the files the
   developer names in the log) passes, and a reader can see each of these by name:
   - **week:** for a Sunday, a week with reading on Mon, Wed and Sun → 3 reading days, the
     pages are the days' shares times the books' pages, and a book finished on Wednesday is in
     the week's finished books;
   - a day with only a sleep read is a reading day (Hanna, 28 November 2026) but adds no pages
     or time and has no book colour, and a sleep read finished that week is not in the finished
     books;
   - the card shows on a Sunday and not on a Saturday or a Monday (a function of the day);
   - **goal:** a reading book `daysToFinish` puts within 7 days → "Finish <title>"; none, with
     3 reading days → read on 4 days; 7 reading days → 7; 0 reading days → 1; a sleep read is
     never the goal's book;
   - last week's goal met → next Sunday's "met" line; not met → no line at all;
   - **welcome:** last non-sleep reading yesterday → no welcome; the day before yesterday → the
     short welcome (1 missed day); 2 missed days → short; 3 or more → full; no reading ever →
     none; a sleep read yesterday (and nothing else) → no welcome, since a sleep-read day is a
     reading day;
   - the full welcome's book is the reading book with the least left, never a sleep read or a
     paused book; with no reading book, the shortest out-already want-to-read book that is not
     a wish; with neither, no book;
   - none of the welcome texts contains "streak", "missed", "again", "lost" or a number of days.
2. A component test shows the welcome card's button opens its book, the Your week card's
   covers open their book, and on a full-welcome day Reading today keeps its streak line
   ("Read a little today to start a streak.") and shows no goal line.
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
8. (UX) Placement and hiding, checked on a phone width (390 px) and a computer width: on a
   Sunday Your week sits directly under Waiting for you on the phone and under Reading today on
   the computer; on a Monday it is not on the page and not named in *Hidden today*; the welcome
   card is above Favourites and Today on both, can't be dragged or hidden, and has no close
   button; nothing takes the focus when the dashboard opens.
9. (UX) A Sunday with no reading day and no finish shows no Your week, and the following week
   shows no goal line; a week with only sleep reads shows Your week with plain marks, the
   reading days counted, no pages and no covers.
10. (UX) Reading today shows `This week: …` Monday to Saturday (with `✓` once met), not on
    Sunday, not on a welcome day — only if Hanna says yes to the goal line (see *Log*); if she
    says no, it shows no goal line on any day.
11. (UX) Without a shelf pet, a short-welcome day shows `👋 Nice to see you` in Reading today;
    with one, it doesn't, and the pet waves once on the shelf that day (reloading the shelf
    the same day doesn't wave again; at night it waits for the morning).
12. (UX) The share picture shows `My week in books`, the dates and numbers, the seven day
    squares and the finished covers, and no goal, den, shop or sleep read.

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
- **Sleep reads and the streak:** the dashboard's streak counts sleep-read days (D-0101 §3), and
  so do the welcome and the week's reading days (Hanna's answer, 28 November 2026). So a welcome
  day is always a day with a broken streak, the two never disagree, and the streak line stays.
- **Doesn't need Sander:** no server change, no new saved field, no change to how the shelf is
  saved. If the design turns out to need one, stop and tell Hanna first.
- Local runs on the browser shelf or a local PocketBase only (G-0019).

# Design

Designed 2026-11-28 for D-0105, in the voice of T-0122 (fewer words), D-0014 (no hint texts)
and D-0013 (nothing opens by itself). Looked at: the Today dashboard and its layout
(`dashboardLayout.ts`: Reading today first, Waiting for you beside it, a phone showing the two
columns taking turns), Reading today (week dots, streak line, book rows), the year wrap-up's
share (`WrapUpCard`, `ShareButton`, `shareImage.ts`), the shelf pet (cheer, point, streak sign,
night pose) and T-0133's wording for "pages left".

Hanna's answer of 28 November 2026 is built in: **a day with only a sleep read is a reading
day**, for the week and for the welcome. Sleep reads still add no pages or time, are never a
finished book, never colour a day, are never suggested and never named.

## Where things sit

| | Phone (one column) | Computer (two columns) |
| --- | --- | --- |
| Welcome card (3+ days) | very top of the dashboard, above Favourites and Today | the same, across both columns |
| Your week (Sunday) | Reading today → Waiting for you → **Your week** → … | left column, under Reading today, beside Waiting for you |

- **Welcome card:** not a dashboard block. It can't be moved or hidden, isn't in arrange mode
  and is never named in *Hidden today*. It is there for a day or two and has to come first.
- **Your week:** a new block, `yourweek`, named **Your week**, placed by default in the left column
  (index 0) straight after `readingtoday`. Because the phone shows the columns taking turns, it lands
  directly under Waiting for you on a phone. On a dashboard arranged earlier it goes in the same
  place, as new blocks already do. She can move it, star it or hide it like any block. Monday to
  Saturday it has nothing to show: it hides and, like Waiting for you, is **never** named in
  *Hidden today* (it would sit there six days a week). In arrange mode on another day it shows
  only its title, so she can place it.
- Nothing opens over the page; there is no close button and no question.

## 1. Your week (Sundays)

On Sunday (her local day) from midnight until the day ends. It covers Monday to today and
updates as she reads on Sunday.

```
Your week                                   [Share]
✓ Last week's goal done
 ●   ○   ●   ○   ○   ○   ●
 M   T   W   T   F   S   S
3 reading days · 142 pages · 2 h 10 min listened
Finished
[cover] [cover]
🥚 1 hatched · 🍪 23 cookies
📚 12 sold · 🪙 40 coins
Next week: finish The Hobbit
```

Each line shows only when it has something; the order is fixed.

| Part | Words and rules |
| --- | --- |
| Head | `Your week` (h2) and the existing **Share** button on the right (`ShareButton`, screen reader: "Share a picture of your week"). |
| Goal met | `✓ Last week's goal done`, only when last week's goal was met. Not met: no line, nothing in its place. |
| Days | Seven marks, Monday to Sunday, letters `M T W T F S S` under them, the same size and look as Reading today's week dots. A reading day is a filled mark in the colour of the book she read most that day (the largest logged amount among books that are not sleep reads; a tie goes to the title, A–Z). A day with only a sleep read is filled in the plain accent colour that Reading today uses, with no book's colour. A day without reading is an empty ring. Today has the same "today" outline as in Reading today. Not a button. **Leave room:** when T-0135's stones are on `main`, the stones take the place of these marks, in the same place. |
| How much | `3 reading days · 142 pages · 2 h 10 min listened`. Reading days count sleep-read days too. Pages = each day's share × the book's pages, for books counted in pages, sleep reads left out, rounded once at the end. Time listened = the same for books she only listens to, written with `formatDuration` (`45 min`, `2 h`, `1 h 20 min`). A part that is 0 is left out (`1 reading day` in the singular, `1 page`). Books with neither pages nor minutes add nothing here. |
| Finished | A small label `Finished`, then the covers of books finished Monday to Sunday (not sleep reads, not re-reads counted twice), in the order she finished them, the same small covers as Reading today, wrapping onto more rows. Each cover is a button that opens its book (`onShowBook`, the way the dashboard opens books). |
| Den | `🥚 1 hatched · 🍪 23 cookies`: eggs whose hatch day is this week, and cookies from `thisWeek(…).total` (on a Sunday the last 7 days are exactly Monday to Sunday). `2 hatched`; `1 cookie`. Each part only when more than 0; no line when both are 0 or she has no creatures yet. |
| Shop | `📚 12 sold · 🪙 40 coins`, from `tradeSince(shop, Monday)`. `1 sold`, `1 coin`. No line when nothing sold or she has no shop. **Leave room:** when T-0136's orders are on `main`, `· 3 orders` goes between sold and coins. |
| Goal | `Next week: finish The Hobbit` or `Next week: read on 4 days` (`read on 1 day`, `read on 7 days`), from the rule in D-0105 §4. "Next week:" in bold. |

**When the card hides on a Sunday:** when the week has no reading day and no finished book. An
empty week then never gets a look-back of empty rings; the welcome card does the talking. Such a
week also gives **no goal**: no goal line during the next week, and no "goal done" line next
Sunday. (The goal function itself still returns `read on 1 day` for 0 days, as *Done when* 1
tests; the screen just doesn't show it.)

**Goal met, next Sunday:** "finish *Title*" is met when that book has a finish day this week;
"read on N days" when this week's reading days (sleep-read days included) are N or more.

**Long titles:** in the goal line a title longer than 40 characters is cut at the last space
before 40 and ends in `…` (as in T-0133). Covers carry no text.

## 2. Next week's goal in Reading today (Monday to Saturday)

**Yes, as one quiet line**, under the streak line, in the same small muted text:

- `This week: finish The Hobbit` or `This week: read on 4 days`;
- once met, the line starts with `✓` (`✓ This week: read on 4 days`) and stays;
- no counter ("2 of 4"), no reminder, no colour change while not met;
- not shown on Sunday (Your week shows it), when last week gave no goal, or on a welcome day.

Reason: a goal seen only on Sunday is forgotten by Tuesday; one line keeps it in view without
asking for anything. Hanna is asked; if she says no, this part is simply not built.

## 3. Welcome back

Missed days = the days between the last day before today with any reading in a book's log
(sleep reads count) and today. 0 → nothing. 1 or 2 → the short welcome. 3 or more → the full
welcome. Never read at all → nothing. Both go as soon as anything is logged today. While the
shelf is still loading, neither shows (an empty shelf means "never read" until it has loaded, so
nothing flashes up and away).

The streak line in Reading today stays as it is on a welcome day; it already reads `Read a
little today to start a streak.`, which mentions nothing lost.

### Short welcome (1 or 2 days)

- **With a shelf pet:** the pet waves once that day, on the shelf (the screen the app opens
  on). The right paw comes up and swings side to side three times, about 1.5 seconds in all,
  with the head tipped a little, then it sits as before. It plays the first time the shelf is
  drawn that day while the pet is awake; at night (the asleep pose) it waits until the morning,
  and the day's flag (`hrl:shelf-wave:<day>`, like `cheerKey`) is set only after it has played.
  A finish day's cheer comes first if both apply. With *reduce motion* on, the paw comes up and
  stays up for a second, without swinging. No words on the shelf: the pet's sign is too small
  for text.
- **Without a shelf pet:** `👋 Nice to see you` as a line in Reading today, just above the
  streak line, in normal (not muted) small text.

### Full welcome (3 or more days)

The pet waves as above, and this card sits at the top of the dashboard:

```
Welcome back 👋
Nice to see you.
[cover]  The Hobbit                      [Open]
         38 pages left
```

| Case | Book line under the title |
| --- | --- |
| A book she is reading (not paused, not a sleep read) | the one with the least left; under the title `38 pages left`, `1 h 20 min left` or `8% left`, worked out exactly as T-0133 does (pages, then time for listen-only books, else the percentage) |
| No such book: a want-to-read book that is out, on her shelf (not a wish), not a sleep read | the shortest (by pages, then minutes; books with no length last); under the title its length: `190 pages` or `4 h 20 min` |
| Neither | no book line: only the title and `Nice to see you.` |

- **Open** (a normal button, right of the book) opens that book, the same way the dashboard
  does. The cover is also a button that opens it. Screen reader: "Open The Hobbit".
- Title as an h2. Book title in bold, wrapping to two lines at most, then `…`.
- On a phone the button stays on the right of the cover and title; on a very narrow screen
  (under 360 px) it drops under the text, left-aligned.
- Never in any welcome text: "streak", "missed", "again", "lost", a number of days, or any
  sleep read.

## 4. Share my week (the picture)

The **Share** button on Your week draws a picture with `shareImage.ts` and shares or downloads
it like the year wrap-up (the button shows `Drawing…`, then `Saved ✓` after a download, or `Try
again` if it fails, as now).

- **Title:** `My week in books`.
- **Under it:** the dates and the numbers: `23–29 November · 3 reading days · 142 pages · 2 h 10 min listened`
  (`30 November – 6 December` across two months; parts that are 0 left out, as on the card).
- **A row of seven squares** `M T W T F S S`: filled in the day's book colour on a reading day,
  in the plain accent colour on a sleep-read-only day, dim when she didn't read. This needs a
  small addition to `shareImage.ts` (a strip of day squares above the tiles); the developer
  decides how.
- **Below:** the finished covers, as the wrap-up draws them (3 across, 4 when there are more
  than 6). No finished books: just the strip.
- Not on the picture: the goal (it's hers), the den and the shop, any sleep read's title or cover.
- A cover that doesn't load is drawn in the book's colour, as now. Works offline for the same reason.

## Keyboard and screen reader

- Your week is a `section` labelled by its h2. The day marks are one element with
  `role="img"` and the label "Read on 3 days this week". The covers are buttons in the tab
  order, each "Open *Title*"; Share, in the head, comes before them, as in other cards.
- The welcome card is a `section` labelled by its h2 and comes first in the tab order; nothing
  takes the focus by itself when the dashboard opens.
- The goal line and the short welcome line are plain text in Reading today and are read with
  it.
- The wave is 3D only; with a pet there are no words for it, which D-0105 accepts.

## States

| State | What she sees |
| --- | --- |
| Monday–Saturday | no Your week; maybe the goal line in Reading today |
| Sunday, nothing read this week | no Your week (and, after 3+ days, the welcome card) |
| Sunday, only sleep reads this week | Your week with plain filled marks and `2 reading days`, no pages, no covers; goal `read on 3 days` |
| Shelf loading | neither card, no wave |
| Offline | the same: everything is worked out on the device |
| Long text | titles wrap to two lines, goal title cut at 40 characters |
| Phone | one column, Your week under Waiting for you, the welcome card on top |

## Review after the build (2026-11-28)

Looked at the deploy preview of PR #295 in Chromium at 1280 px (computer), 390 px (phone),
844 × 390 (phone sideways) and 340 px (very narrow), on test shelves in the browser, with the
browser clock set to Sunday 29 November, Monday 30 November, Tuesday 1, Wednesday 2, Saturday 5
and Sunday 6 December 2026 (and 23:15 for night). The shelf pet was hatched on the preview and put
on the shelf for the wave.

**Verdict: one difference to fix (1 below); the rest matches.**

### What matches

- **Your week, Sunday (Done when 6, 8):** on the computer in the left column straight under Reading
  today, beside Waiting for you; on the phone and sideways straight under Waiting for you. Lines in
  the designed order: `✓ Last week's goal done`, seven marks `M T W T F S S` like Reading today's
  dots (book colours; Saturday's sleep-read-only day in the plain accent colour; today outlined),
  `5 reading days · 253 pages · 1 h listened` (the sums check out by hand), `Finished` with two
  covers and no text, `📚 3 sold · 🪙 12 coins`, **Next week:** `finish The Hobbit`. The marks are
  one image, "Read on 5 days this week"; Share is labelled "Share a picture of your week" and comes
  before the covers; a cover ("Open Circe") opens that book the way the dashboard does. No pop-up,
  no close button, nothing takes the focus.
- **Monday (8):** no Your week on the page, and *Hidden today* lists only the other quiet blocks. In
  arrange mode it shows only its title, with the usual move, star and hide buttons.
- **Empty and sleep-only weeks (9):** a Sunday with nothing read this week shows no Your week (the
  welcome card does the talking); a Tuesday after that week, having read on Monday, shows no welcome
  and no goal line. A week with only sleep reads shows Your week with two plain marks,
  `2 reading days`, no pages, no covers, and **Next week:** `read on 3 days`.
- **Goal line (10):** Wednesday `This week: finish The Hobbit` in small muted text under the streak
  line; Saturday, after the finish, `✓ This week: finish The Hobbit`; Monday the same line; on
  Sunday the line is not in Reading today; on welcome days it isn't shown. The next Sunday's Your
  week opens with `✓ Last week's goal done`.
- **Full welcome (8):** after 3+ days `Welcome back 👋`, `Nice to see you.`, the reading book with
  the least left (`The Hobbit`, `47 pages left`; never the paused or sleep-read book) and **Open**;
  with no reading book the shortest want-to-read book that is not a wish (`150 pages`); a long
  title stops at two lines with `…`. Above Favourites and Today on every size, gone in arrange
  mode, only the cover and Open as buttons (the cover is out of the tab order, so Open is the one
  tab stop, first after the header). Open goes to that book. Reading today keeps `Read a little
  today to start a streak.` No word about streaks, days or anything lost.
- **Short welcome (11):** without a shelf pet `👋 Nice to see you` sits above the streak line in
  normal small text; once a pet is on the shelf the line is gone. Drawing the shelf that day sets
  the wave flag after the wave has played; reloading doesn't play it again; at 23:15 no flag is set
  (it waits for the morning).
- **Share picture (12):** `My week in books`, `23–29 November · 5 reading days · 253 pages · 1 h
  listened`, seven squares (book colours, Saturday in the accent colour, Tuesday and Thursday dim)
  and the two finished covers; no goal, den, shop or sleep read. The button shows `Saved ✓` after
  the download.
- No sideways scrolling at any size.

### Differences

1. **Must fix: the welcome card is wider than the dashboard on a computer.** At 1280 px it runs
   from 24 px to 1256 px, the whole window, while the dashboard (Arrange bar, both columns) is
   68rem wide in the middle (96–1184 px). The design says "across both columns": it should line up
   with the two columns' outer edges, like `.dashboard-bar` and `.dashboard-grid` (`max-width:
   68rem; margin: 0 auto`, keeping its gap below). Phone and sideways line up already.
2. *Doesn't block:* under 360 px (checked at 340 px) **Open** stays to the right instead of dropping
   under the text, so the title gets only two short lines (`Small Book / With A…`). The `flex-wrap`
   in the narrow rule never takes effect because the text block shrinks first. Worth fixing when
   item 1 is fixed; most phones are 360 px or wider.
3. *Doesn't block, and older than this task:* a screen reader reads Reading today's week dots as
   "This week: read on 0 of 4 days. Open the calendar", right before the new `This week: read on
   4 days`. Together they sound like the "2 of 4" counter the design left out. A later task could
   reword the dots' label (for example "Read on 0 days so far this week. Open the calendar").
4. *Not seen, goes to Hanna's check:* this computer draws the 3D shelf in software at a few frames
   a second, so the paw's three swings can't be seen here. What could be checked matches: the wave
   finishes (the flag is set only after it), it doesn't play again on reload, it waits at night,
   and with a pet the words stay off the shelf. Hanna sees the wave itself on her phone with
   Done when 7.

# Test

# Log

- 2026-11-28 architect: task written from backlog items 4 and 6; D-0105 recorded (Sunday look-back with one never-saved goal and Share my week; welcome back after 1–2 and 3+ missed days, no guilt, sleep reads never count); size full, to the UX designer.
- 2026-11-28 ux-designer: Hanna answered (28 Nov 2026) that a day with only a sleep read counts as a reading day for the welcome and for Your week, like her streak; sleep reads still add no pages, finished books or rewards and are never suggested. D-0105 (not yet on `main`) updated to match; the streak line no longer hides on a welcome day; *Done when* 1 and 2 adjusted.
- 2026-11-28 ux-designer: designed (Your week block on Sundays, welcome card on top, the pet's wave, the share picture, the goal as one line in Reading today pending Hanna's yes); to the developer.
- 2026-11-28 developer: Hanna decided (28 Nov 2026): **yes** to the quiet goal line in Reading today Monday to Saturday (`This week: read on 4 days`, `✓` once met, hidden on a welcome day and on Sunday); the "Share" and "Open" wordings stand.
- 2026-11-28 developer: built. `src/lib/yourWeek.ts` (the week Monday–today, sleep-read days counted but no pages, colour or finishes; `weekGoal` from the week alone, with `bookAsOf` so last week's goal is worked out again during the week; `goalLine`, `lastGoalMet`, `denLine`, `shopLine` with a slot for T-0136's orders, `weekShareSpec`) and `src/lib/welcomeBack.ts` (`missedDays`, `welcomeKind`, `welcomeBook`, the three texts); `YourWeekCard` as the new `yourweek` block (left column after Reading today, hidden and never in *Hidden today* Monday–Saturday, title only while arranging; the day marks are where T-0135's stones go); `WelcomeCard` above everything, not a block, not while the shelf loads; Reading today's welcome line (no shelf pet) and goal line; the shelf pet's once-a-day wave (`waveKey`, `wavePose`, held still with reduce motion, waits at night); a row of day squares in `shareImage.ts`. Nothing saved but the wave flag; no new `Book` field. Check: `pnpm exec vitest run src/lib/yourWeek.test.ts src/lib/welcomeBack.test.ts src/components/Dashboard.yourWeek.test.tsx src/lib/creatures/shelfPet.test.ts src/lib/shareImage.test.ts` → `Test Files 5 passed (5)`, `Tests 48 passed (48)`. `pnpm test` → `Test Files 234 passed | 2 skipped`, `Tests 2929 passed | 22 skipped`; `pnpm run build` → built; `git diff --stat origin/main` lists nothing under `deploy/nas/`, `shelfMerge.ts`, `server/shelf.ts`, `.github/`, `netlify/`, `netlify.toml`, and `library.ts` is unchanged. To the UX designer for the review after the build.
- 2026-11-28 ux-designer: reviewed: changes needed. The welcome card must line up with the dashboard's width on a computer (Design, review item 1). Items 2–3 don't block; the wave's motion goes to Hanna's check (item 4). Back to the developer.
- 2026-11-28 developer: send-back fixed. The welcome card now has `max-width: 68rem; margin: 0 auto 1rem`, like the dashboard's bar and grid. Under 360 px the text gets a `flex-basis`, so **Open** drops under it, left-aligned with the text. Measured in Chromium: at 1280 px the card is 1088 px wide, the same as the grid; at 340 px Open is under the text with the same left edge. The week dots' screen-reader label now says only the days read (`Read on 2 days so far this week`, `No reading yet this week`), with no "of N days" right before the goal line. Tests: `Dashboard.yourWeek.test.tsx` (the two rules in the stylesheet, `dotsLabel`) and `Dashboard.today.test.tsx` (the new label) → `Tests 12 passed (12)`. `pnpm test` → `Test Files 234 passed | 2 skipped`, `Tests 2931 passed | 22 skipped`; `pnpm run build` → built; `pnpm exec harness check` → all passed. Lesson added. Back to the UX designer.
