---
id: D-0105
title: "On Sunday the Today dashboard looks back on her week and offers one quiet goal; after days without reading she gets a welcome, never a telling-off"
description: "A Your week card on Sundays only (reading days, pages, books finished, creatures and shop, one goal for next week worked out from the week and never saved, Share my week as a picture), and a welcome back after missed days (the shelf pet waves after 1–2, a warm card with the easiest way back after 3+); a day with only a sleep read counts as a reading day, like the streak, but sleep reads never add pages, finished books or rewards and are never suggested; nothing is saved, nothing waits for Sander."
status: Accepted
date: 2026-11-28
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [dashboard, week, welcome, share, creatures, bookshop]
---

# Context

On 28 November 2026 Hanna agreed two more "reasons to read every day" in a feature chat
(`docs/backlog.md` items 4 and 6): a look-back on her week on Sunday, ending in one small goal
for next week, with a picture to share; and a welcome back after days without reading, with no
guilt. D-0092 moved looking-back blocks off the dashboard to Stats, and D-0093 says every
dashboard card shows only its today part and hides when it has nothing to say. A week's
look-back on Sunday is Sunday's today part, so it fits D-0093, but it needs saying where it
sits next to D-0092. The garden's stepping-stone path (T-0135) and the bookshop's orders and
series eggs (T-0136) are being built at the same time and are not on `main` yet.

# Decision

## Your week

1. **When and where:** on a Sunday (her local day) only, as one card near the top of the Today
   dashboard, below Waiting for you. Monday to Saturday it is not there. It covers Monday to
   today, and updates if she reads on Sunday. This is the one looking-back card D-0092 allows
   on the dashboard, because on Sunday it is about today.
2. **What it shows**, each part only when it has something to show:
   - **reading days:** the seven days, a read day marked in the colour of the book she read
     most that day; once the garden path (T-0135) is on `main`, these are its stones;
   - **how much:** pages read that week (each day's share of a book times its pages) and time
     listened for books she only listens to, in the words the app already uses (`amountText`);
   - **books finished** that week, as covers that open their book;
   - **creatures:** what happened in the den that week, from what the app already works out
     (eggs hatched, cookies earned: `deriveCreatures`, `thisWeek`);
   - **shop:** copies sold and coins earned since Monday (`tradeSince`); once customer orders
     (T-0136) are on `main`, orders filled.
3. **Sleep reads** (Hanna, 28 November 2026, both answers): a day with only a sleep read
   **is** a reading day, as it is for the dashboard's streak (D-0101 §3), so it counts in the
   reading days and in "Read on N days". Sleep reads never add pages or time, are never a
   finished book, never give the day a book's colour, never give a reward and are never named.
4. **One quiet goal for next week**, the first that applies, worked out from the week alone:
   1. a book she is reading (not a sleep read, not paused) that `daysToFinish` says she can
      finish within 7 days: "Finish *Title*" (the one with the least left);
   2. otherwise "Read on N days", N being this week's reading days plus one, at least 1 and
      at most 7.
   It is a pure function of the week just ended, so it is **never saved**: during the week it
   is worked out again from last week's days, and both devices agree. Next Sunday's card says
   so in one short line when it was met, and says nothing when it was not. No penalty, no
   count of goals missed, no separate page. During the week it may show as one short line in
   Reading today (the UX designer decides).
5. **Share my week:** a button on the card makes a picture of the week (the days, the numbers,
   the finished covers), built with `src/lib/shareImage.ts` like the year wrap-up, and shared or
   downloaded the same way. No sleep read is named or shown on it.

## Welcome back

6. **Missed days** are the days between the last day before today with any reading (a sleep
   read counts, Hanna's answer of 28 November 2026, so a sleep read yesterday means no
   welcome), and today. Someone who has never read (no such day at all) gets no welcome.
7. **1 or 2 missed days:** the shelf pet waves once that day (a new pose next to the cheer,
   remembered for the day in this device's storage like `cheerKey`) with a short "Nice to see
   you". Without a shelf pet, the same short line shows in Reading today instead.
8. **3 or more missed days:** a full, warm welcome card at the top of the Today dashboard (and
   the pet waves), with the easiest way back and a button that opens that book: the book being
   read, not a sleep read, with the least left (pages or time); if there is none, the shortest
   want-to-read book that is out, on her shelf (not a wish) and not a sleep read; if there is
   none of those either, just the welcome.
9. **No guilt:** the welcome never mentions a streak, the number of days, "missed", "again" or
   anything lost. A welcome day and a broken streak are now the same thing, so the streak
   line in Reading today stays as it is ("Read a little today to start a streak.").
   The welcome goes once she has read today.
10. **No pop-ups** (D-0013): both are cards or lines on the dashboard and a pose on the shelf;
    nothing opens over the page.

## For both

11. **Nothing is saved** apart from the pet's once-a-day wave flag in the browser: no new field
    on `Book`, no new place on the server, no change to how the shelf is saved. The sums live in
    `src/lib/` as pure functions with tests next to them.

# Rationale

Working it out from her books and the date, like the creatures, the shop and the garden, keeps
it free, testable and the same on every device, and nothing can be lost. A goal that is never
saved can never be "failed" in a list. Counting a sleep-read day as a reading day, as the
streak does (D-0101 §3), means the welcome and the streak never disagree, so nothing has to be
hidden. This decision was first written with those days left out; Hanna answered on 28
November 2026, before it reached `main`, that they count.

# Consequences

The Sunday card and the welcome card are new on the Today dashboard; D-0092 and D-0093 stay as
they are. When T-0135 and T-0136 land, whichever of them or this task merges last adds the
stones and the orders to the card. Correcting a past day's reading may change last week's goal;
that is accepted. Nothing in `deploy/nas/`, `src/lib/shelfMerge.ts`, `src/server/shelf.ts`,
`.github/` or Netlify's settings changes.

# Guidance for agents

- Keep the week's sums and the welcome's sums in `src/lib/` (for example `src/lib/yourWeek.ts`
  and `src/lib/welcomeBack.ts`), with sleep reads taken out of pages, finished books and suggestions through `sleepReadIds`
  (but a sleep-read day still counts as a reading day).
- Don't save the goal, and don't add a field to `Book` for any of this.
- Don't add words about streaks, missed days or losing anything to the welcome.
- If the design ever needs the server or how the shelf is saved, stop: it needs Sander.
