---
id: T-0156
title: "Music: a daily practice tick, a music corner in the book room, golden notes and a bandstand in the garden, an orchestra of finished series, and calm reading sounds"
description: "Three parts delivered in order: (A) the 🎵 practice tick in Reading today, Your week and the Calendar, the Fable-made music corner that ticks it, golden notes on garden stones and the bandstand; (B) a cute musician per finished series in the garden, silent concerts, the year-end concert and programme leaflet in the wrap-up; (C) calm reading sounds behind a switch, off by default."
status: Done
size: full
depends_on: [T-0135, T-0137, T-0139, T-0141, T-0143]
decisions: [D-0125, D-0126, D-0127, D-0128, D-0107, D-0110, D-0103, D-0105, D-0102, D-0061, D-0051, D-0045, D-0106, D-0112, D-0013, D-0002, G-0019, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Backlog item "Music" (after the dog), with Hanna's answers of 28 and 29 November 2026, all
recorded in D-0125 to D-0128. Hanna plays the clarinet and the oboe. Nothing here needs Sander:
everything saved goes in one small key of the extras entry (D-0125), the rest is worked out
from her books or kept per device.

The work is in three parts, each its own local commit stage and each usable alone, built in
this order. Part B shows its musicians on the grass even when no bandstand exists yet, and part C
depends on neither.

**Part A: practice, the music corner, golden notes and the bandstand** (D-0125, D-0126)

1. **The tick.** "🎵 Practised today" as one line inside the existing Reading today card, a toggle
   for today only (D-0125 §3, §4). No new dashboard card, no streak, no missed-day count.
2. **Storage.** The `practice` key in the extras entry (D-0125 §2): the D-0110 bitmap, cleaner
   `cleanPractice`, newest 5 years, under 400 bytes; a write sets or clears only today's bit.
   **Treats cap at 10** (Hanna, 29 November): T-0154 (the dog) changes `MAX_TREATS` from 20 to
   10 with its worst-case tests and the D-0107 note. If T-0154 is not in the branch this is built
   on, this part makes that same change; whoever comes second only checks it. Leave about 1.3 kB
   of the 5 kB extras budget for the dog.
3. **Your week** (Sunday card, D-0105): "Practised N of 7 days", left out when N is 0.
4. **Calendar page:** a small 🎵 on practised days.
5. **The music corner** in the book room: a clarinet and an oboe on an instrument stand, and a
   music stand (models by the Fable model, see Notes). Tapping it ticks today with a floating
   note; if already ticked it shows the note only. Silent. One more cosy extra in the 🎨 room
   panel, on by default, per device. At most 3 draw calls and 3,000 triangles (budget test).
6. **Golden notes:** a combo day (practised, and a non-sleep book on her shelf read or finished
   that day; a kept day alone doesn't count) adds a golden-note mark to that day's stone on the
   garden path (D-0103 §8), in both garden views.
7. **The bandstand:** the 7th combo day in a row in a reading year earns that year's garden a
   bandstand beside the path, which stays (D-0126 §3). Made by the normal team, both views.

**Part B: the orchestra and its concerts** (D-0127)

8. **Musicians:** one cute, round, plush musician (big friendly eyes, a tiny bow tie, tinted in
   her pastels) per series finished in that year (the lantern rule), playing the instrument for
   the series' genre from the D-0127 §3 table. Her lilac **oboe seat** at the front from the
   year's first musician; she plays the "A" first in every concert.
9. **Where:** in the bandstand when the year has one, else on the grass by the path with their
   instruments; both garden views; at most 16 drawn in the bandstand in 3D, more wait on the
   grass around it; inside D-0051's budget (budget test with a full orchestra).
10. **Join concert:** the first time the garden opens after a new musician joined, a short silent
    concert (the A, notes floating, a bow); once per musician per device; reduce motion shows a
    still with one line.
11. **Year-end concert** in the wrap-up story (D-0061), for a year with at least one musician:
    the orchestra in the bandstand at night with lanterns (on the grass without one), the series
    they came from and "N practice days" underneath (left out when 0), drawn in 2D. Then the
    **programme leaflet** slide: pieces = her finished series in finishing order, musicians by
    instrument with her oboe first, savable as a picture like the wrap-up's share picture.
12. **A note at a finish:** in the finishing party her shelf companion lets a few notes float up
    on one finish in three (chosen from the book's id). Silent.

**Part C: calm reading sounds** (D-0128)

13. A "Calm reading sounds" switch in the 🎨 room panel, per device, **off by default**. When on
    and the app is visible (and after a tap): soft woodwind notes generated with the Web Audio
    API, plus one quiet mood loop chosen by the room's season and day or night (spring birds,
    summer crickets in the evening, autumn soft rain, winter soft wind) from CC0 recordings
    bundled in `public/` with a credits file (source, author, licence for each); at most 1 MB,
    fetched only when the switch is on; fades out when the tab is hidden. A hint that an iPhone in
    silent mode may stay quiet.

Throughout: **sleep reads never count** toward a combo day, a golden note, the bandstand or a
musician. The concerts and the music corner make no sound. Phone rules (D-0045, D-0051) hold.

# Done when

Run in the worktree, on seeded demo data or a throwaway local backend only (G-0019), never the
live server:

1. `pnpm test` passes, including new tests that show:
   - `cleanPractice` round-trips a bitmap, drops bad keys, all-zero years and wrong lengths,
     keeps the newest 5 years, and stays under 400 bytes when full;
   - ticking and unticking change only today's bit, and a tick merged onto newer extras from
     another device keeps that device's bits;
   - the D-0107 worst-case test (49 challenges, `MAX_TREATS` = 10 full treats, 10 full years of
     kept days, a full `darts` key, a full `practice` key) keeps the extras entry under 3.8 kB
     and the whole field under 20 kB, and a pre-practice list round-trips byte for byte;
   - combo days: practice + non-sleep shelf reading is one; practice + only a sleep read, practice
     + only a kept day, practice + only a wish, and reading without practice are not;
   - the bandstand appears on the 7th combo day in a row and not after 6, stays after a missed day,
     and is per year;
   - the orchestra has one musician per finished series of the year (not for a sleep series, not
     for a series with an unread book), every genre in `GENRES` and "no genre" has an instrument,
     her oboe seat comes with the first musician, and musicians stand on the grass without a
     bandstand;
   - Your week shows "Practised N of 7 days" for N ≥ 1 and nothing for 0; the Calendar marks 🎵
     on practised days only;
   - the music corner and the full-orchestra garden stay inside their draw-call and triangle
     budgets;
   - the sounds switch is off on a fresh device and creates no audio context while off.
2. `pnpm run build` passes, and `pnpm exec harness check` passes.
3. The credits file lists every bundled recording with a CC0 licence, and the recordings add up
   to at most 1 MB (`du` on the folder, output in the Test section).
4. `git diff --stat` against the base shows no change in `src/server/shelf.ts`,
   `src/lib/shelfMerge.ts` or `deploy/nas/`.
5. **Hanna confirms locally** (phone and computer): she ticks "🎵 Practised today" in Reading
   today and by tapping the music corner (a note floats up, no sound); the Calendar shows 🎵 on
   that day; on Sunday Your week shows her practice days; a demo year with a week of reading and
   practice shows golden notes on its stones and a bandstand; finished series show cute musicians
   with fitting instruments (she checks the instrument choices) in the bandstand, or on the grass
   before one is earned, with a silent concert when one joins; the wrap-up ends with the night
   concert and the programme leaflet; the calm sounds are off until she turns them on, then play
   soft woodwinds and the season's sound.

6. The Reading today line reads exactly "🎵 Practised today", is one button with
   `aria-pressed`, toggles with Space or Enter, and is reached by Tab after the streak line.
7. Tapping the music corner when already ticked changes nothing but shows the note; the corner
   has a keyboard button "Music corner: tick today's practice"; with reduce motion the note
   doesn't move.
8. On a fresh device the 🎨 panel shows `Music corner` (on) under *Your room* and `Calm reading
   sounds` (off) under *Sounds*, with the iPhone hint.
9. No pop-up, dialog or message about a missed practice day appears anywhere; Your week shows
   no practice line for a week with 0.
10. The join concert and the year-end concert have a still version with reduce motion, and the
    programme leaflet lists her oboe first and saves as a picture.

# Notes

- **Read first:** D-0125 to D-0128; D-0107 and D-0110 (the extras entry and the bitmap format);
  D-0117 (the latest budget numbers); D-0103 (the path and its marks, §8); D-0105 (Your week);
  D-0061 (the wrap-up); D-0051 (garden views and budget); D-0045 and D-0106 (per-device room
  switches); D-0112 (pastels, lilac first); D-0102 (the finishing party).
- **Earlier tasks this builds on** (all in the local combined branch `combined-2026-11-30`, which
  this worktree is based on): T-0135 (the garden path, `src/lib/garden/path.ts`), T-0137 (Your
  week, `src/lib/yourWeek.ts`), T-0139 (treats, `src/lib/extras.ts`, `MAX_TREATS`), T-0141
  (Reading today, `src/components/ReadingTodayCard.tsx`), T-0143 (kept days,
  `src/lib/keptDays.test.ts`, the reading-days function). T-0150 (darts) puts a darts line in
  Reading today the same way. T-0154 (the dog) changes the treats cap to 10 and takes the room
  left in the extras; don't use it.
- **Storage fits without Sander:** about 3.7 kB of the 5 kB extras budget in the worst case after
  practice, before the dog; nothing in `deploy/nas/`, `shelf.ts` or `shelfMerge.ts`.
- **Fable** (Hanna's wish, usage low): the Fable model (Agent model "fable") makes **only** the
  3D models, in **one** batch: the twelve instruments of D-0127 §3 (the clarinet and oboe shared
  with the music corner), the instrument stand, the music stand, and the one round plush musician
  figure. Everything else (bandstand, placement, concerts, flat drawings, slides, sounds, tests)
  by the normal team. No repeated Fable runs without Hanna's word.
- **Usage:** keep runs few (at most two agents at once, few builds).
- **Local only:** commit locally; nothing is pushed until Hanna says so.
- **Split:** the three parts can each be delivered alone. If the lead wants them as separate
  tasks, give B and C their own numbers (after checking the dog task's) and move items 8 to 13
  over; the decisions don't change.

# Design

Fits what is there: the darts line in Reading today (T-0150), the week dots and day marks
(✓ ✎ 🌙) on the Calendar, the stone buttons and marks on the garden path (T-0135), the cosy
extras and switches in the 🎨 panel (D-0045, D-0106), the wrap-up story and its share button
(D-0061). Pastels with lilac first (D-0112), few words, nothing that asks or nags (D-0013): no
pop-ups, no "you missed", no streak. Everything is silent except part C. All words in English,
as the rest of the app. Every screen fits a 320 px phone.

### Part A

**A1. The line in Reading today.** One line right under the streak line (above the darts line
when both are there), never a block:

- Not ticked: an empty round tick, then `🎵 Practised today`, in the card's normal text colour.
- Ticked: the same words, the tick filled lilac with a white ✓; the 🎵 gives one small hop
  (none with reduce motion). Nothing else changes, no count.
- The whole line is one toggle button, at least 44 px tall on the phone, one line at 320 px.
  Tapping again unticks (today only).
- Keyboard and screen reader: a button with `aria-pressed`, name "Practised today"; Tab
  reaches it after the streak line; Space or Enter toggles; focus ring as other dashboard
  buttons. A polite status says "Practised today, ticked" or "Practised today, not ticked".
- Loading (shelf not loaded yet): shown unticked and disabled. Offline: the tick works on the
  device copy like other extras writes; no error on the line (the app's usual quiet save note,
  if any, is enough).

**A2. Your week (Sunday).** One small line under the reading amount: `🎵 Practised 5 of 7 days`
(also `🎵 Practised 1 of 7 days`). Left out when 0. The share picture keeps its look; the line
goes in only if the picture already carries text lines like the amount.

**A3. Calendar page.** In the month view a 🎵 joins the day marks (order ✓ ✎ 🌙 🎵), same size,
only on practised days (today once ticked). The day button's name ends in ", practised". The
picked day's details get one line `🎵 Practised`. Not in the year view's mini months. Nothing
on days without practice.

**A4. The music corner in the book room** (the 3D room on the computer and the room's phone
view, the same way the reading corner shows on each):

- Beside the bookcase, on the side away from the reading corner, never in front of books: an
  instrument stand holding a clarinet and an oboe (dark wood, silver keys, a lilac ribbon on
  the stand), and a music stand with a small sheet of notes.
- Tap or click the corner: if today isn't ticked it ticks, and one lilac ♪ floats up from the
  music stand and fades in about 1.5 s; the dashboard line then shows ticked. Already ticked:
  the same note, nothing changes. No sound, no bubble, no dialog. A tap never starts a pan.
- Reduce motion: the note appears above the stand for 1.5 s, still.
- Computer hover: pointer cursor and the soft highlight other tappable room things get.
- Keyboard and screen reader: the room's existing tappable-things buttons get one more:
  "Music corner: tick today's practice" (once ticked: "Music corner: practised today"), same
  effect and the same polite status as A1.
- 🎨 panel, *Your room* group: one more switch `Music corner`, after `Seasonal decorations`,
  on by default, per device. Off hides the corner and its keyboard button.

**A5. Golden notes on the garden path** (both views):

- A combo day's stone gets a small golden ♪ resting on it, beside gold, lantern and bench; it
  never covers the gold mark. Gold like the gold mark, with a thin darker outline so it reads
  on light stones.
- The stone's button name gains ", golden note"; the stone's details gain one line
  `♪ Read and practised`.
- No count and no message about days without one.

**A6. The bandstand** (both views):

- A small round pastel bandstand (lilac roof, cream posts, mint steps, a tiny gold note on
  top) beside the path near the stone that completed the first 7-day run that year, clear of
  the beds and their spot buttons. It stays for that year.
- The first time she opens that year's garden after it was earned, it rises gently into place
  once (per year, per device; reduce motion: simply there), and the garden's status spot shows
  one line: `A bandstand for your music! 🎵`. No pop-up.
- Screen reader: the garden's summary lists "a bandstand"; the polite status reads the line
  once.
- No hint like "4 more days" in a year without one.

### Part B

**B1. Musicians.** One round plush figure per finished series, the same softness, big friendly
eyes and proportions as her creatures, with a tiny bow tie, tinted by instrument family:
strings rose, woodwinds mint, brass butter yellow, percussion sky blue. Her seat: a lilac
musician with an oboe and a small lilac cushion, front and centre from the year's first
musician.

- **No bandstand yet:** they stand in a loose row on the grass beside the path, lilac oboe
  first, holding their instruments, swaying gently (still with reduce motion). Phone flat view:
  the same row drawn flat, each about a lantern's size.
- **In the bandstand:** seated in a half circle by family (strings left, woodwinds in the
  middle behind her oboe, brass and percussion at the back). At most 16 inside in 3D; the rest
  stand on the grass around it.
- Tap or click a musician, or (keyboard) a `Musicians` button at the end of the path's button
  group: a small label like the stone details, `Violin · Pride and Prejudice`, her seat
  `Oboe · your seat`. Screen reader names the same.
- The garden's summary adds "8 musicians" ("1 musician"); nothing when there are none.

**B2. The join concert** (first garden opening after a new musician, once per musician per
device): about 6 s, in the garden itself, nothing covering the screen. The lilac oboe lifts and
a floating "A" rises; the others raise their instruments and small pastel ♪ float up; all bow;
the new musician gets a tiny sparkle. Status line: `A new musician joined: Harp 🎵`; several:
one concert, `3 new musicians joined 🎵`. A tap anywhere ends it early. Reduce motion: the
orchestra shown bowing, still, with the same line. Silent.

**B3. A note at a finish.** In the finishing party, on one finish in three, after the confetti
her shelf companion lets three small lilac ♪ float up. No words. Nothing with reduce motion.

**B4. Year-end concert slide** (wrap-up story, before the closing share slide; only for a year
with at least one musician): a 2D night scene, deep lilac-blue sky with stars, the bandstand
glowing with lanterns (without one: the orchestra on the grass by lantern light), her oboe at
the front, a few ♪ drifting (still with reduce motion). Under it:

- `The year's concert`
- `From: The Hobbit, Throne of Glass, Pride and Prejudice` (series in finishing order; more
  than 4: the first 3 and `and 5 more`)
- `42 practice days` (`1 practice day`; left out when 0)
- Screen reader name: "The year's concert: 8 musicians, from …, 42 practice days".

**B5. Programme leaflet slide** (right after): a cream card with a lilac border, like a printed
concert programme.

- `Concert programme` and the year (`2026`).
- `Pieces`: numbered finished series in finishing order (`1. The Hobbit`); long names wrap;
  more than 12: the first 11 and `and 4 more`.
- `Orchestra`: `Oboe · you` first, then each instrument with a count (`Violin × 2`, `Harp`).
- The existing share button under it, labelled `Save the programme`; the saved picture is the
  leaflet. Text at least 14 px; on a small phone it scrolls inside the slide instead of
  shrinking.

### Part C

**C1. The switch.** A new group *Sounds* in the 🎨 panel, after *Your room*:

- `Calm reading sounds`, off on a fresh device, per device.
- Under it, muted: `On an iPhone in silent mode it may stay quiet.`
- When on, a row of choices appears: `Both` · `Woodwinds` · `Nature` (default Both), and a
  `Volume` slider (default low).
- A small `Sound credits` link opens the credits list in the panel (source, author, CC0 for
  each recording).
- Screen reader: the switch a checkbox with its label, the hint as its description; the
  choices a radio group "Sounds to play"; the slider "Volume".

**C2. How it behaves.** Switching on fades in over about 3 s (that tap is the tap browsers need).
After a reload it starts on her first tap anywhere; nothing tells her to tap. Hidden tab or
locked phone: fades out; back: fades in. Off: fades out in 1 s. The nature loop follows the
room: spring birds by day, summer birds by day and crickets in the evening and at night, autumn
soft rain, winter soft wind. If a recording can't load (or offline), only the woodwinds play,
with no error text.

### Empty states

A new reader with no practice and no finished series sees only the A1 line; no empty
bandstand, no "no musicians yet", no concert slides.

### Review after the build (2026-11-29)

Looked at the local build (dev server on a spare port, no `POCKETBASE_URL`, a seeded demo
shelf in a throwaway browser: 18 finished series with a genre each, 13 days of reading and
practice in a row up to yesterday; and a second shelf with 3 series and no practice), at 390 px
(phone, touch) and 1280 px, with and without reduce motion.

**Matches the design**

- A1: `🎵 Practised today` sits right under the streak line, above the darts line; empty round
  tick, then filled lilac with a white ✓; 44 px tall, one line at 390; `aria-pressed` flips and
  the status says "Practised today, ticked".
- A2: `🎵 Practised 7 of 7 days` under the reading amount in Your week.
- A3: 🎵 on practised days only in the month view (14 day buttons named ", practised").
- A4, keyboard: "Music corner: tick today's practice" ticks today, turns into "Music corner:
  practised today", the status reads the same as A1, and a second press changes nothing; the
  dashboard line then shows ticked. 🎨 *Your room* has `Music corner` (on) after `Seasonal
  decorations`.
- A5: golden ♪ on the combo days' stones, next to the stones' own marks, in both views.
- A6: the status line `A bandstand for your music! 🎵`; the summary ends "With a bandstand and
  18 musicians."; once settled, the flat bandstand (lilac roof over the back, cream posts, mint
  steps, gold ♪ on top) looks as designed.
- B1: labels as designed (`Oboe · your seat`, `Harp · The Hobbit`, …), one Musicians group;
  without a bandstand the row on the grass starts with her lilac oboe. Instruments match the
  D-0127 §3 table.
- B2: `18 new musicians joined 🎵` (with the bandstand line) and `3 new musicians joined 🎵`;
  with reduce motion the orchestra stands still with the same line.
- B4: night sky, stars, lanterns, her oboe in front, `From: The Hobbit, Pride and Prejudice,
  Dune and 15 more`, `15 practice days`.
- B5: cream card with a lilac border, `Concert programme` 2026, 11 pieces and `and 7 more`,
  `Oboe · you` first, then `Harp`, `Violin × 2`…; `Save the programme` under it; it scrolls inside
  the card on the phone.
- C1: *Sounds* group after *Your room*, `Calm reading sounds` off on a fresh device, the iPhone
  hint, then `Both` · `Woodwinds` · `Nature`, `Volume`, and `Sound credits` listing each recording
  with its author, CC0 and a source link, plus "Woodwinds and winter wind: made in the app".
- Empty states and Done when 9: nothing about missed practice anywhere; no bandstand or
  musicians on the shelf without them.

**Must be fixed before this can pass**

1. **The 3D bandstand's roof hides the orchestra** (1280 px). Seen from the garden camera the
   lilac cone covers the seats: only her oboe and the two outermost musicians show. Make the
   orchestra visible from the camera, like the flat view does (a roof over the back only, or a
   higher, smaller or see-through-front roof), keeping the posts and the gold note.
2. **The flat bandstand rises in the wrong place** (phone, first visit). The rise animation's
   CSS `transform` replaces the group's `translate(...)`, so during and after the rise the
   bandstand sits in the garden's top-left corner and the orchestra plays on bare grass. It is
   right only from the second visit. Rise an inner group (or animate with an SVG-safe property)
   so the bandstand rises where it stands.
3. **The 3D musicians are not cute enough.** They read as faceted, flat-shaded heads with
   pointed, horn-like ears, not round plush figures with the softness of her creatures. The
   flat ones (phone, concert slide) are right: round, soft, big eyes, bow tie. Bring the 3D
   figure close to the flat one: smooth shading, a rounder body, small rounded ears, inside the
   garden budget (smooth normals cost no triangles).
4. **The music stand is off screen at 1280 px.** The instrument stand shows at the right of
   the bookcase, but the music stand is cut by the window's edge and sits behind the zoom
   buttons, so the note that floats up from it after a tap is not seen. Bring the corner in so
   both stands and the note are fully in view at 1280 × 900 (still clear of the books).
5. **The programme leaflet is cut off on the computer** (1280 × 900): it stops at a fixed
   height in the middle of a line (`Trumpet × 2`) with empty space above and below. Let it use
   the slide's height on a large screen; scrolling inside stays for the small phone (Design B5).

**Not blocking (polish, the developer's choice)**

- On the phone the golden ♪ are only a few pixels across; a slightly bigger note would read
  better. The programme repeats `Concert programme` (slide heading and card title).
- In the bandstand 16 seats overlap a lot in both views; it is charming in the flat view.

**The developer's 7 departures**

1. Bandstand and musicians on a music lawn below the beds instead of beside the completing
   stone: **accepted**; clear of beds, path and spot buttons, and still in the garden.
2. 3D draws at most the 16 in the bandstand, the flat view all: **accepted** for D-0051's
   budget (musicians 17 and on can't be labelled on the computer; rare in a year).
3. Winter's soft wind made in the browser instead of a recording: **accepted**; the credits
   say so. It differs from D-0128 §4's wording, so the architect notes it (no new promise).
4. A stone's details are the Calendar day, showing `🎵 Practised` instead of `♪ Read and
   practised`; the gold stone's button gains ", golden note": **accepted**.
5. The notes at a finish rise from the bottom of the screen, not from the shelf companion:
   **accepted** (silent, no words, as designed).
6. The music corner is not drawn on an upright phone, like the reading corner (D-0045); its
   keyboard button still ticks: **accepted**, checked at 390 px.
7. The Your week share picture is unchanged: **accepted**; the design allowed it.

Verdict: **changes needed** (items 1 to 5), back to the developer. Hanna's own check (Done
when 5) follows after the tester.

### Recheck after the fixes (2026-11-29, local `10cc882`)

Same demo shelf, same widths (390 and 1280 px).

- 1, 3D bandstand roof: **fixed.** The orchestra shows under the half roof at the back.
- 2, flat bandstand rise: **fixed.** On the first visit it rises in place, with the concert
  notes, the A and the gold ♪.
- 3, 3D musicians: **fixed.** They are rounder and smoothly shaded now, with small round ears,
  eyes and bow ties: close enough to the flat ones to read as her plush orchestra. Arms are
  gone (budget); the instruments still sit in front of each figure.
- 5, programme leaflet: **fixed.** At 1280 × 900 it shows everything down to `Clarinet`, with
  `Save the programme` under it.
- Bigger golden notes on the phone and wider seats: fine.
- 4, the music corner: **still to fix**, two points:
  a. Mirroring brought the music stand fully into view, but now the **instrument stand (the
     clarinet and the oboe) is at the window's edge, behind the zoom buttons**, and cut off at
     the bottom right. At 1280 × 900 both stands must be fully in view, clear of the zoom
     buttons and the 🎨 button (for example a smaller corner, or both stands closer together
     between the plant and the buttons).
  b. **No note was seen after a tap.** Checked 150, 350 and 450 ms after both the keyboard
     button and a click on the 3D music stand: the tick works (the button turns into "Music
     corner: practised today"), but no lilac ♪ appeared above the stand. Make the note show
     (Design A4, Done when 7), or, if it does show in a normal browser, add a screenshot of it
     to the Log and I take that as the check.

Verdict: **changes needed** (4a and 4b only), back to the developer. The rest passes.

### Second recheck, music corner only (2026-11-29, local `8feeb8a`)

- 4a: **fixed.** At 1280 × 900 the music stand and the clarinet and oboe stand are both fully
  in view beside the case, clear of the zoom and 🎨 buttons (the developer's shots and my own run).
- 4b: **not yet.** The lilac ♪ is right when it shows: above the music stand, a clear shape. But
  it doesn't stay up for about 1.5 s. In the developer's shots it shows at 200 ms and is gone at
  450 and 800 ms. In my run (a click on the 3D music stand itself, which did tick) it wasn't
  there at 250, 700 or 1,150 ms. The room only draws on demand, so the note probably drops out
  when frames stop. Keep the frames going for the note's whole 1.5 s, so it rises and fades
  visibly (still with reduce motion), and show it with shots at about 200, 700 and 1,200 ms.

Verdict: **changes needed** (4b only), back to the developer.

### Third recheck, the tap note (2026-11-29, local `074b148`, from the developer's shots)

- 4b: **fixed.** After a click on the music stand and after the keyboard button, the lilac ♪
  is above the stand at 200 and 700 ms, and at 1,200 ms it has risen a little and is fading.

Verdict: **matches the design.** All five review points pass; to the tester. Hanna's own check
(Done when 5) follows.

# Test

Tester, 2026-11-29, worktree `hrl-t0156` at `8724d2d` (branch `T-0156-music`). Everything is local:
no pull request, so there is no CI run to read. Nothing ran against a server: unit tests only, no
dev server, no `POCKETBASE_URL`.

**Verdict: sent back to the developer.** One failure: a practice tick made while the save fails
(no signal) is gone after the next reload with signal. Everything else passes.

## Commands and their output

- `CI=true pnpm install --frozen-lockfile`: `Done in 37.1s using pnpm v10.34.9`. (This worktree's
  `node_modules` links to the main checkout's; the two lockfiles are the same file byte for byte.)
- Done when 1, `pnpm test` (the developer's suite, before my tests were added):
  `Test Files 278 passed | 2 skipped (280)`, `Tests 3658 passed | 22 skipped (3680)`. No retries are
  set up in `vitest.config.ts`.
- Music and affected tests (music, practice, garden, extras, own challenges, room, Your week,
  Calendar, wrap-up, finishing party, treats, kept days, Reading today, plus my three tester
  files), run twice with 6 workers, the second run in shuffled order: both times
  `Test Files 1 failed | 51 passed (52)`, `Tests 1 failed | 759 passed (760)`. The one failure
  is my offline reload test (below), the same both times. Nothing flaky.
- Done when 2, `pnpm run build`: exit 0, `✓ built in 1.30s`. `pnpm exec harness check`: exit 0
  (`✓ tasks: 116 tasks, index in step`, `✓ decisions: 111 records, index complete, 4 overrules valid`,
  `✓ engineers: 2 listed`, `✓ generated files: current`). The build rewrote `src/routeTree.gen.ts`
  (line endings only), which I restored.
- Done when 3, `du -b public/sounds/*.wav`: `242594` each for `autumn-rain.wav`, `spring-birds.wav`
  and `summer-evening.wav` (727,782 bytes in all); `du -sh public/sounds`: `728K`, under 1 MB.
  `CREDITS.md` lists all three with source, author and `CC0 1.0`. The licences are taken from the
  credits file; I did not check them against the source pages.
- Done when 4, `git diff --stat combined-2026-11-30...HEAD -- src/server/shelf.ts src/lib/shelfMerge.ts deploy/nas/`:
  empty. Against the merge base, 67 files change and none is deleted. (A two-dot diff against
  `combined-2026-11-30` shows deletions only because that branch has moved on since this worktree
  was made: it must be merged in before this goes anywhere.)
- Storage: the developer's D-0107 worst case passes (10 full treats, 10 kept years, full darts
  and practice: extras under 3.8 kB, field under 20 kB); `MAX_TREATS` is 10. My test: a full
  5-year practice key next to 15 long treats keeps all 5 practice years (the treats are trimmed).
- Garden budget, the developer's test: `with 366 golden notes: 40 / 18028; with the bandstand and a full orchestra: 42 / 19929`.
  My worst case (`gardenBudget.music.tester.test.ts`: the fullest garden, every weather and season,
  366 stones each with a note, and 30 musicians who all hold the heaviest instrument, the violin):
  `41 calls / 19953 triangles` with the bandstand, `40 calls / 19797` on the grass. Inside 60 /
  20,000, but only 47 triangles to spare. A concert adds at most 6 small sprites while it plays.
- Only today is written: `setPractised` is called in one place only (`src/routes/index.tsx:269`),
  always with `todayLocal()`; the music corner calls the same tick (`:466`).

## What I tried (my tests: `src/lib/music.tester.test.ts`, `src/components/music/music.tester.test.tsx`, `src/components/garden/gardenBudget.music.tester.test.ts`; 43 + 12 tests)

- **Only today:** 200 random five-year bitmaps: ticking or unticking any day changes that bit
  and nothing else. Ticking twice is the same as once, and so is unticking twice. 31 December of a
  leap year and the next 1 January are separate bits, and a stray bit 365 in a 365-day year is not
  read as New Year. A sixth year pushes out the oldest, never the current one. Passed.
- **Practice survives a reload:** signed out, the tick and the untick are both still there after a
  remount; signed in, the tick reaches the server and comes back after a reload with local storage
  cleared; the save path through JSON and `cleanChallenges` keeps it, and with 50 challenges the
  device copy does. Passed. **But:** signed in, tick while `saveChallenges` fails, then reload with
  signal: **the tick is gone** (`expected false to be true`, both runs). See *Failed*.
- **Golden notes:** a shelf book read that day gives a note. These give none: only a sleep read,
  a kept day alone, a book removed from the shelf, a zero amount, a wish, a future day, practice
  without reading, a finished sleep book. A sleep read and a real read on the same day give a note,
  and the note never replaces the gold mark. Passed.
- **Bandstand:** it comes on the 7th combo day in a row, dated that day, and not after 6. It stays
  after missed days, after a later run (still dated by the first run) and on 31 December. A
  sleep-only day or a kept day in the middle breaks the run; so do 6 days, a gap and 6 more. It is
  per year (2027 needs its own run). Unticking the 7th day while it is still today takes it away
  again, which is right. Passed.
- **Musicians = lanterns:** on 40 random shelves (sleep series, single-book series, unread books,
  no genre, two years) the musicians of each year are exactly the series with a lantern. None for a
  series of one book, a sleep series or one finished after today. With 40 musicians, with and
  without a bandstand, at most 16 are drawn in 3D, her oboe first, and all 41 seats are placed.
  Passed.
- **Year-end concert and programme:** only that year's series, in finishing order. Only that
  year's practice up to today is counted (`3 practice days`); the screen-reader name is checked. No
  practice: no practice line. 4 series are all named, 5 give `and 2 more`; 13 pieces give the first
  11 and `and 2 more`; a 200-character name is kept whole. `Oboe · you` comes first, a repeated
  instrument shows `× 2`, and the saved picture holds the pieces. On screen the slide shows
  `2 practice days` from her ticks. A year whose series were all finished the year before has no
  concert slides. Passed.
- **Calm sounds:** off in a fresh room. Off with taps and keys: no audio context, no fetch. On
  then off: no new context after off, and woodwinds alone never fetch. Nature in October fetches
  exactly one bundled file. No service worker or preload brings in `/sounds/` (the built JS has
  only the path string). Passed.
- **Sound credits:** every file in `public/sounds/` has a credits row with a source, an author and
  CC0; the 🎨 panel's list has the same source and author for each; there are no extra rows; the app
  asks only for files that exist. Passed.
- **No missed-practice messages:** a Your week with practice only in other weeks shows no practice
  line and no 🎵. The week and concert lines are null at 0 and never use telling-off words. The
  only "missed"/"streak" words in the new code are in comments. Passed.
- Record: status *Doing*, the Log is current, D-0125 to D-0128 exist (with the D-0128 note on the
  generated wind), and the UX review and its three rechecks are there.

## Failed

**A tick made without a signal is lost on the next reload.** How to see it: signed in, the save
of her challenges fails (no signal, or the server doesn't answer), she ticks "🎵 Practised today"
(it shows ticked, on the device copy), then she reloads once the signal is back. The server's list
(without the tick) wins in `useOwnChallenges`' load (`extrasFrom(remote, …)`), and the day is no
longer ticked. With it go that day's golden note, possibly the bandstand's 7th day, and a Your week
day. The test is
`src/components/music/music.tester.test.tsx` › *practice survives a reload* › *signed in: a tick
made while the save fails (no signal) is still there after a reload with signal*. Run it with
`pnpm exec vitest run src/components/music/music.tester.test.tsx`.

This is the T-0143 kept-days bug again (see `docs/lessons.md`), and D-0125 §3 points at D-0110 §3
for exactly this rule. Kept days got an OR-and-save-back on load (`keptToSaveBack`). Practice needs
the same for **today's tick**: a tick on the device copy that the server's list lacks is kept and
saved back. It must stay correct for an untick (D-0125 §3: a write changes only today's bit): a
blind OR of every bit would bring back an untick made offline, or a day unticked on another
device. How to do it is the developer's choice; the test above must pass, plus one for the
offline untick.

## Re-check after the send-back (2026-11-29, `bbde3ae`)

I re-checked only what changed: the offline fix (`3af0c56`), the merge of the latest combined
branch (`c952679`) and the music corner moved beside the reading chair (`bbde3ae`). My tester
files are unchanged since `5d9e366`.

- The fix: a tick or untick made on this device is remembered (`practice-pending`, per account)
  until a save succeeds. On load it is laid on the server's practice for that one day only and
  saved back. So an offline untick isn't revived, and another device's untick isn't undone once
  this device's tick was saved (the developer's `practicePending.test.tsx` checks both).
- Reload and practice tests (`music.tester.test.tsx`, `practicePending.test.tsx`,
  `OwnChallenges.kept.test.tsx`, `practice.test.ts`, `music.tester.test.ts`) run 3 times with 5
  workers, the third shuffled: `Test Files 5 passed (5)`, `Tests 61 passed (61)` each time. My
  failing test now passes.
- Affected tests (music, practice, garden, extras, own challenges, room, Your week, Calendar,
  wrap-up, Reading today, bookshelf scene), shuffled, 6 workers: `Test Files 49 passed (49)`,
  `Tests 691 passed (691)`.
- `pnpm test` once: `Test Files 303 passed | 2 skipped (305)`, `Tests 3949 passed | 22 skipped (3971)`.
- `pnpm run build`: exit 0, `✓ built in 7.23s` (the regenerated `src/routeTree.gen.ts` restored).
  `pnpm exec harness check`: exit 0, `✓ tasks: 118 tasks, index in step`,
  `✓ decisions: 113 records, index complete, 4 overrules valid`, `✓ engineers: 2 listed`,
  `✓ generated files: current`.
- Protected files after the merge, `git diff --stat 5d9e366 HEAD -- src/server/shelf.ts src/lib/shelfMerge.ts deploy/nas/`
  and the same against the merged combined branch: both empty.
- The shot `t0156-left5-after-450.png` (1280 × 900): the music stand with its sheet and the
  clarinet and oboe stand are beside the reading chair, in front of the floor lamp, fully in view
  and clear of the books and the zoom and 🎨 buttons. The lilac ♪ floats above the music stand
  450 ms after the tap. Not blocking: in that shot the focused keyboard button `Music corner:
  practised today` sits under the round 📖 button, which covers its first word. It only shows
  with keyboard focus, and its name is unaffected; for the UX designer to look at.

Verdict: **passed.** Hanna's own check (Done when 5) remains, so the task stays *Doing*.

# Log

- 2026-11-29 architect: wrote the task from Hanna's music answers (28 and 29 November); recorded D-0125 (practice tick, a 5-year bitmap in extras under 400 bytes, treats at 10), D-0126 (golden notes, bandstand), D-0127 (orchestra, concerts, wrap-up leaflet, Fable for models only), D-0128 (calm sounds, off by default); storage fits without Sander; no question raised; size full, three parts; to the UX designer.
- 2026-11-29 ux-designer: designed (parts A, B and C; five checks added to Done when); to the developer.
- 2026-11-29 developer: built parts A, B and C locally (branch T-0156-music, three commits; nothing pushed). A: the `practice` key (`src/lib/practice.ts`, D-0110 bitmap, newest 5 years), "🎵 Practised today" toggle in Reading today, "Practised N of 7 days" in Your week, 🎵 on the Calendar, the music corner in the book room (🎨 *Your room* switch, keyboard button "Music corner: tick today's practice"), golden notes as a `note` mark on combo days (both views), the bandstand (`src/lib/garden/music.ts`); treats capped at 10 here (T-0154 had only docs), with the D-0107 note in the dog task's exact words. B: orchestra (instruments table `src/lib/music/instruments.ts`, lantern rule shared via `seriesFinishes`), join concert and bandstand rise once per device, musician labels, year's concert and programme slides in the wrap-up (`Save the programme`), notes at one finish in three. C: `Calm reading sounds` under *Sounds* in 🎨 (off by default, Both/Woodwinds/Nature, Volume, Sound credits), woodwinds made with Web Audio, mood loops from three CC0 Wikimedia Commons recordings in `public/sounds/` with `CREDITS.md`. The 3D instruments, stands and plush musician were made by one Fable sub-agent (`src/components/music/musicModels.ts`, 60 triangles a musician, at most 36 an instrument, 2,384 the corner). Check: `pnpm test` 278 files passed, 3,658 tests passed (22 skipped); `pnpm run build` passed; `pnpm exec harness check` passed; garden budget with 366 golden notes, the bandstand and a full orchestra: 42 draw calls, 19,705 triangles (limit 60 / 20,000); music corner ≤ 3 draw calls, 2,386 triangles; `du -b public/sounds/*.wav`: 242,594 × 3 = 727,782 bytes (720K); `git diff --stat combined-2026-11-30 -- src/server/shelf.ts src/lib/shelfMerge.ts deploy/nas/`: empty. For the architect and the UX reviewer: (1) the grass lanes are full of the year's route, so the bandstand and the musicians stand on a "music lawn" added below the beds (clear of beds, path and spot buttons), not beside the stone that completed the run; (2) to keep D-0051's budget with a full year of stones, the 3D view draws at most the 16 in the bandstand, the flat view draws them all; (3) no CC0 wind recording small enough was found, so winter's soft wind is made in the browser like the woodwinds (D-0128 §4 says a recording); (4) a stone's details are the Calendar day, which shows "🎵 Practised" rather than "♪ Read and practised"; the gold stone's button gains ", golden note"; (5) the notes at a finish rise from the bottom of the screen, not from the 3D shelf companion; (6) the music corner follows the reading corner's rule and is not drawn on an upright phone (its keyboard button still works); (7) the Your week share picture is unchanged. Not heard or seen by eye: the recordings' excerpts and the models' look.
- 2026-11-29 ux-designer: reviewed: changes needed (local build at 390 and 1280): (1) the 3D bandstand roof hides the orchestra, (2) the flat bandstand rises in the garden's top-left corner on the first visit, (3) the 3D musicians are faceted with pointed ears, not round plush like the flat ones, (4) the music stand is off screen at 1280 so the tap note is not seen, (5) the programme leaflet is cut off on the computer; the 7 departures accepted (3 noted for the architect against D-0128 §4); back to the developer.
- Remaining: fixes 1 to 5 from the UX review, then the UX recheck, the tester, and Hanna's local check (Done when 5: phone and computer; she checks the instrument choices and the sounds).
- 2026-11-29 developer: fixed the UX review's five points: (1) the 3D bandstand roof is now a half cone over the back only, lifted on taller posts, so the camera sees the seats; (2) the flat bandstand's rise animates an inner group, so it rises in its own place; (3) the 3D musician is rounder and softer (smooth 7 × 5 body, small rounded ears instead of pointed ones, eyes and bow tie on the round front; arms dropped to pay for it; 74 triangles, 86 on a cushion; changed by the developer, no new Fable run); (4) the music corner is mirrored and moved in (`side + 0.4`, `front + 0.3`) so the music stand and its note are the half nearest the case; (5) the programme card has no fixed height above 720 px, only a small phone scrolls inside it. Also: bigger golden notes in the flat view, the bandstand's seats spread a little wider. Not checked on screen by me (no dev server run). Check: `pnpm test` 278 files passed, 3,658 tests passed (22 skipped); `pnpm run build` passed; `pnpm exec harness check` passed; garden budget with 366 golden notes, the bandstand and a full orchestra: 42 draw calls, 19,929 triangles (limit 60 / 20,000). Lesson added. Back to the UX designer.
- 2026-11-29 ux-designer: reviewed: changes needed (recheck of 10cc882 at 390 and 1280): fixes 1, 2, 3 and 5 pass; the music corner still fails: (4a) the clarinet and oboe stand is now at the window edge behind the zoom buttons, (4b) no floating note seen after a tap (keyboard or 3D click), though the tick works; back to the developer.
- Remaining: music corner fixes 4a and 4b, a short UX look at them, the tester, and Hanna's local check (Done when 5).
- 2026-11-29 developer: fixed the recheck's 4a and 4b. 4a: the music corner now stands back beside the case (`side + 0.3`, `front − 0.22`, a little smaller, music stand nearest the case), so both stands are in view at 1280 × 900, clear of the zoom and 🎨 buttons. 4b: the note was never drawn in time: a hidden object's shader was only built on its first visible frame, which a headless browser didn't show within 1.5 s (and a sprite under the mirrored corner was culled). The ♪ is now a small flat lilac shape (no texture or font), always drawn and see-through until a tap, turned to the camera, shown for 1.5 s by React state. Checked with a headless Chromium screenshot at 1280 × 900 (dev server on port 3301, no `POCKETBASE_URL`, a local demo shelf; server stopped): before the tap no note, 200 ms after the keyboard button the lilac ♪ above the music stand. Screenshots: `C:\Users\User\AppData\Local\Temp\claude\1d545a3b662ece43\4cabfaa1-9323-45fc-81f4-b16b1a10cd08\scratchpad\shots\t0156-corner-before.png` and `…\t0156-corner-after-200.png` (also `-after-450`, `-after-800`). Check: `pnpm test` 278 files passed, 3,658 tests passed (22 skipped); `pnpm run build` passed; `pnpm exec harness check` passed. Back to the UX designer.
- 2026-11-29 ux-designer: reviewed: changes needed (second recheck of 8feeb8a, music corner only): 4a passes (both stands in view at 1280 x 900); 4b the tap note shows only briefly (seen at 200 ms, gone by 450 ms; not seen at 250/700/1150 ms after a click on the stand), it must stay about 1.5 s; back to the developer.
- Remaining: 4b (the tap note lasting 1.5 s) with shots, the tester, and Hanna's local check (Done when 5).
- 2026-11-29 developer: the tap note now lasts its whole 1.5 s of drawn time: its age grows with the frames the room actually draws (each counted at most 0.1 s), and every frame redraws it rising and fading (with reduce motion it stays still and fades). So a slow screen shows the whole note instead of skipping it; on a normal screen nothing changes. Headless Chromium at 1280 × 900 (port 3301, no `POCKETBASE_URL`, demo shelf; server stopped). Shots taken at about 200, 700 and 1,200 ms; the software renderer needs about 2 s per shot, so they were really taken 2 to 7 s after the tap. The ♪ is above the music stand, rising and fading, both after the keyboard button and after a click on the music stand: `C:\Users\User\AppData\Local\Temp\claude\1d545a3b662ece43\4cabfaa1-9323-45fc-81f4-b16b1a10cd08\scratchpad\shots\t0156-note-key-200.png`, `…-key-700.png`, `…-key-1200.png`, `C:\Users\User\AppData\Local\Temp\claude\1d545a3b662ece43\4cabfaa1-9323-45fc-81f4-b16b1a10cd08\scratchpad\shots\t0156-note-click-200.png`, `…-click-700.png`, `…-click-1200.png`. Check: affected tests (`src/components/music`, `RoomExtras.test.tsx`) 61 passed; `pnpm run build` passed; `pnpm exec harness check` passed. Back to the UX designer.
- 2026-11-29 ux-designer: reviewed: matches (third recheck of 074b148 from the shots: the tap note stays and fades over about 1.5 s after a click or the keyboard button); all review points pass; to the tester.
- Remaining: the tester, and Hanna's local check (Done when 5: phone and computer; she checks the instrument choices and the sounds).
- 2026-11-29 tester: sent back: a practice tick made while the save fails (no signal) is lost on the next reload with signal: the server's list wins and today's tick is gone, and with it the golden note, the bandstand day and the Your week day (the T-0143 kept-days bug again; D-0125 §3 points at D-0110 §3). Failing test: `src/components/music/music.tester.test.tsx` › practice survives a reload › "signed in: a tick made while the save fails…". All else passes: `pnpm test` 3,658 passed; music and affected tests twice (the second run shuffled), only that test failing; build and `harness check` pass; sounds 728K with CC0 credits for all 3 files; protected files untouched; worst-case garden 41 calls / 19,953 triangles. Back to the developer.
- Remaining: the developer's fix for the offline tick (keep and save back today's tick, and handle an offline untick correctly), the tester's recheck of that fix, then Hanna's local check (Done when 5).
- 2026-11-29 developer: fixed the send-back: signed in, a practice tick or untick is kept on the device as one pending change (`{ day, on }`, `…:practice-pending`) until a save reaches the server; on load the server's list still wins, the pending change is laid on its practice (only that day) and saved back once, then cleared. So a tick made without a signal survives a reload, an offline untick isn't revived, and another device's untick is never undone. Tests: the tester's `src/components/music/music.tester.test.tsx` now passes; new `src/components/music/practicePending.test.tsx` (offline untick, other device's untick) and pure tests in `src/lib/practice.test.ts`. Affected tests 94 passed.
- 2026-11-29 developer: merged the latest `combined-2026-11-30` (T-0144 cosy room, T-0146 Christmas, T-0152 darts part 3, the demo shelf) into T-0156-music. Conflicts resolved by hand: `RoomExtras` and `BookshelfScene` take both `christmas` and `music`; `ROOM_EXTRAS` keeps `Music corner` after `Seasonal decorations`, before the cosy room's four; the 🎨 groups are now Your room, Mug colour, Sounds, Shelf nudges; the year story keeps both the year in darts and the concert slides; the Calendar keeps the darts and the practice marks; both blocks kept at the end of `styles.css`; lessons both kept; task index regenerated. Check: `pnpm test` 303 files passed, 3,949 tests passed (22 skipped). A first full run had 4 heavy tests time out under load (creature builds, path benches, the atlas, creatures fixes); they all passed on the rerun and touch nothing here. `pnpm run build` passed; `pnpm exec harness check` passed. **For the UX designer:** in the merged room (screenshot `C:\Users\User\AppData\Local\Temp\claude\1d545a3b662ece43\4cabfaa1-9323-45fc-81f4-b16b1a10cd08\scratchpad\shots\t0156-merged-after-450.png`) the cosy room's fireplace and the Advent/Christmas tree now stand at the case's right side, where the music corner was placed: the clarinet and the oboe stand in front of the fireplace and the music stand is behind the tree. The note still shows. The corner needs a new place in the cosy room; that is a layout call for the designer.
- Remaining: the music corner's place in the merged cosy room (UX), the tester's re-check, and Hanna's local check (Done when 5).
- 2026-11-29 developer (Hanna 29 Nov): the music corner moved to the left, next to the reading chair: a practice-and-reading corner between the chair and the bookcase, in front of the floor lamp, under the weather window (`MUSIC_AT` in `RoomExtras.tsx`: `-side - 0.2`, `front + 0.28`, a bit smaller, mirrored so both stands face into view). Right behind the chair, against the wall, the chair hid it; that's why it stands at the chair's side. It is clear of the lamp, the window, and the dog's basket's place in front of the case's left foot (the instrument stand's base ends just left of that foot). Like the reading corner, it isn't drawn on an upright phone; the keyboard button still works there. Headless Chromium at 1280 × 900 (port 3301, demo shelf; server stopped): both stands fully in view, clear of the zoom and 🎨 buttons and of the 📖 button, the lilac ♪ above the music stand after a tap: `C:\Users\User\AppData\Local\Temp\claude\1d545a3b662ece43\4cabfaa1-9323-45fc-81f4-b16b1a10cd08\scratchpad\shots\t0156-left5-after-450.png`. Check: affected tests (music, room extras, room panel) 101 passed; `pnpm run build` passed; `pnpm exec harness check` passed. To the tester for the re-check.
- Remaining: the tester's re-check, then Hanna's local check (Done when 5); when the dog branch is combined, check the basket and the instrument stand side by side.
- 2026-11-29 tester: passed (re-check of `bbde3ae`): the offline tick and untick survive a reload (my failing test passes; reload and practice tests 61 passed, 3 runs, one shuffled); affected tests 691 passed; `pnpm test` 3,949 passed; build and `harness check` pass; protected files untouched after the merge; the music corner beside the reading chair is in view with its note at 450 ms. Not blocking: the 📖 button covers the start of the focused "Music corner" keyboard button (for the UX designer).
- Remaining: Hanna's local check (Done when 5: phone and computer; she checks the instrument choices and the sounds); when the dog branch is combined, check the basket and the instrument stand side by side.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
