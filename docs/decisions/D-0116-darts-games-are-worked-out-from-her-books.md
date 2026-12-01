---
id: D-0116
title: "Darts: 501 against The Bookworm and every darts game are worked out from her books from the kick-off day; darts rewards stay in darts"
description: "Pages read (audiobooks by the app's estimate, never sleep reads) count down from 501; a leg is won on the day she finishes a book at or below 0 (no bust); 3 legs a set, 3 sets a match; The Bookworm reads her usual pace every day and adapts slowly; a lost match starts a rematch at 451; big moments, stats and trophies are all worked out, nothing per game is saved; darts gives only darts rewards."
status: Accepted
date: 2026-11-29
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [darts, game, rewards]
---

# Context

Hanna is a big darts fan and asked (backlog item 8, 28 and 29 November 2026, with her answers
given ahead to every open question) for darts in the app, built in three tasks (T-0150,
T-0151, T-0152). Like the garden, the eggs and the Christmas doors (D-0033, D-0113), the
games must be worked out from her books, so that nothing per game is saved and the server at
Sander's home never changes. Her few darts settings ride in the extras entry (D-0117).

# Decision

1. **Darts pages.** A day's darts pages are the pages she read that day in every book that is
   not a sleep read, with a listen-only book counting by the app's own estimate (a minute is a
   page, as everywhere else, #140). Kept days (D-0110) carry no pages, so they score nothing.
   One function gives darts pages per day; every darts game uses it. On a darts night
   (D-0118) pages count **double** in 501 and tournament games only.
2. **Her usual pace.** *Usual reading day* = her average darts pages per reading day over the
   28 days before (at least 10; 30 when she has no history). *Usual calendar day* = her average
   darts pages per calendar day over the same 28 days.
3. **501.** Starts on the kick-off day (D-0117 `k`). Her pages count down from 501; when she is
   at or below 0 the leg is won on the day she finishes a book (no bust; the finished book is
   the **checkout book**). The next leg starts the next day; pages past 0 are not carried.
   3 legs win a set, 3 sets win a match (about 4,500 pages); then a trophy and a new match.
   **Book of the match:** the book that scored the most pages in the match; its cover is on the
   match trophy.
4. **The Bookworm** (renamable, D-0117 `o`) reads every calendar day, also while she is away
   (holiday, ill; no time-out: a break can cost a leg), at her *usual calendar day* times a
   factor that starts at 1, goes up 5 % after each match she wins and down 5 % after each match
   she loses, kept between 0.8 and 1.25. It checks out the day it reaches 0. If both check out
   on the same day, she wins the leg. It talks: friendly banter lines on the Darts page, never
   mean or nagging.
5. **Rematch.** After a lost match the next match starts at once, and her first leg of it
   starts at **451** instead of 501. The Bookworm's match wins become **its own trophies**,
   shown on a shelf of their own beside hers.
6. **Big moments** (each worked out per day or leg):
   - **Ton** (darts pages ≥ 1⅔ × usual reading day), **Ton-forty** (≥ 2⅓ ×), **180** (≥ 3 ×),
     the highest one only;
   - **Nine-darter:** a leg won within 9 days, reading on every day of it;
   - **Big fish:** a checkout book of 170 pages or more;
   - **Bullseye finish:** a leg won on the day she finishes the last book of a series;
   - **Whitewash:** a set won 3–0.
7. **The show is text only, never sound.** The caller's lines use her nickname ("Game shot, and
   the leg, to <nickname>!"); a walk-on screen once per new leg (tap skips), shown on the first
   visit after the leg starts and marked seen on that device.
8. **Stats** are worked out: 3-dart average (her darts pages per reading day), best leg
   average, season (calendar year) average, head-to-head with The Bookworm (matches, sets,
   legs, longest winning run), checkout records (biggest checkout book, 180s, nine-darters).
9. **Checkouts.** One table of darts checkouts from 2 to 170 (the standard finishes; numbers
   with no finish, such as 169, 168, 166, 165, 163, 162 and 159, have none) serves the bookmark
   on a book with 170 pages or fewer left, the "Check out!" saying and the Checkout of the day.
10. **Darts rewards stay in darts.** Trophies, medals, flights and barrels, and nothing else: no
    bookshop coins, cookies, garden statues, creature rewards or entries in `badges.ts`.
    Flights and barrels are **earned only** (never bought; the server drops unknown creature
    event kinds, so buying would need Sander). Before anything is earned her darts are the
    **pastel rainbow** set (each of the three darts a different pastel).
11. **Not doing:** sound, real players' names, a bust rule, dates fetched from a darts
    website, playing against Sander or friends. The 20:00 reminder does not change for darts.

**Note (lead 29 Nov):** The Bookworm's pages for a day count once that day is over, so both
start on 501 on kick-off day and it never takes a lead in the morning before she has read (UX
review of T-0150; recorded in place, the decision is not merged yet).

# Consequences

- Editing an old day in the day editor can change a past leg, like every worked-out reward.
  Accepted: her books are the truth.
- The engine is pure functions in `src/lib/darts/`, tested next to them; the parts of the three
  tasks share it (see T-0150 *Notes*).

# Guidance for agents

- Never save a game, a score, a trophy or an earned flight: work it out from her books, the
  kick-off day and the darts days.
- Never count a sleep read or a kept day's pages, and never give a darts reward outside darts.

## Note (Hanna 29 Nov, T-0153, before this was merged)

On the dartboard every ring counts on its own: the single, double and treble of a number score
1 ×, 2 × and 3 × that number each (20 + 40 + 60 = 120 for all three of 20), and the outer bull
(25) and the bull (50) both count. A board has 62 rings and scores at most 1335. The card counts
"N of 62 hit" and shows one dart per ring hit. A number can still be swapped only while none of
its rings is hit.

## Note (Hanna 29 Nov, T-0153, before this was merged): a perfect board

When a board is full (all 62 rings) there is a party (gold confetti, the caller's "PERFECT
BOARD!") and a "Perfect board" trophy in her cabinet and on the Dartboard card, and a fresh board
with new goals starts that same day: only books finished from that day count on it. Board 1
starts on 1 January; board N starts the day board N−1 was completed, its goals drawn from the
whole lists, seeded by year and board number. Nothing new is saved: swaps (`b`) belong to the
year's first board only. Her score adds up over the year's boards; the card shows the year's
total and "Board N · H of 62 hit".

## Note (Hanna 29 Nov, T-0153, before this was merged): no Shanghai

The Shanghai game is gone: its card on the Darts tab, the "· Shanghai N" bit of the dashboard's
darts line, its code and tests. In its place the Darts tab shows a "Checkout of the day" card: a
finish to read ("121 → T20, 11, Bull"), different each day and the same all day, from the
checkout table (`checkoutOfTheDay`, the same as the darts fact that day). No game, no reward.
