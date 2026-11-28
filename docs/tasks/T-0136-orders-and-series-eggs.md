---
id: T-0136
title: "Bring customer orders to the bookshop and give every new series a series egg"
description: "One customer order at a time for a book she can finish within a week at her pace, brought by her shelf pet, with a bigger tip within the week; and a special egg for each series she starts from now on that wobbles per book, hatches in the series party with a creature from the series' genre, and grows with every series she finishes later."
status: Open
size: full
depends_on: [T-0134]
decisions: [D-0104, D-0102, D-0084, D-0091, D-0033, D-0034, D-0013, D-0002, D-0077, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Group (c) of the queue Hanna agreed on 28 November 2026 ("reasons to read every day and finish
books and series", `docs/backlog.md` on the T-0134 branch, items 2 and 3). Both are games worked
out from her books; the rules are in **D-0104**.

1. **Customer orders in the bookshop.** One order at a time, for a book she is reading or the
   next book of a series she is in, and only one she can realistically finish within a week at
   her pace. Her shelf pet brings the order note, and cheers when the order is filled. Soft
   deadline: a bigger tip within a week; after that the customer still waits and tips normally.
   A new customer comes the day after an order is filled. The finishing party (T-0134) names a
   filled order in its earned line.
2. **Series eggs.** Starting book 1 of a series of 2 or more books, **from now on**, gives a
   special egg; series she is already in don't get one. It wobbles more with each book of the
   series she finishes, and hatches when every book of the series that is out has been read,
   inside T-0134's bigger party for the last book of a series (its wobble is named in that
   party's earned line before then). The creature matches the series' genre. Every series she
   finishes after that gives all her series creatures a small growth step.

Sleep reads never count for any of it (Hanna, 28 November 2026).

# Done when

1. `pnpm exec vitest run src/lib` passes, with tests a reader can find by name for:
   - **orders, choosing:** on `ORDERS_START` with one reading book she would finish in 5 days →
     an order for it; the same book at 9 days → no order that day; the next book of a series on
     her shelf (*want*) whose length fits 7 days at her pace → can be ordered; a sleep read, a
     wish, a did-not-finish book or a book not out yet → never ordered; two candidates → the
     same pick on every run (seeded by the day); no candidate → no customer, tried again the
     next day.
   - **orders, filling:** finished 4 days after the order day → `ORDER_TIP_FAST`; 10 days after
     → `ORDER_TIP`, and no other order in between; the next customer comes the day after the
     fill, not the same day; the book removed, made a wish or marked did-not-finish → the order
     ends with no tip and a customer comes the next day; `deriveBookshop` `earned` is exactly the
     tip higher than the same books without orders, and the tip is visible per order; the
     numbers live in `src/lib/bookshop/numbers.ts`.
   - **series eggs, earning:** book 1 of a 3-book series started on or after `SERIES_EGGS_START`
     → one egg with id `m:segg-…` (at most 60 characters) on that day; a series with any book
     started or finished before that day → none; a 1-book series, a sleep series, or starting
     book 2 first → none; `eggTier` knows the id.
   - **series eggs, wobble and hatch:** wobble is books read ÷ books out (0, ⅓, ⅔); ready to
     hatch exactly when T-0134's `finishedSeries` says the series is finished; a series egg's
     series gives no `m:series-…` egg; the species comes from the genre table (a fantasy series
     → a species from fantasy's list), the same on every run, shiny and duplicate as D-0033.
   - **genre table:** every genre in `GENRES` (`src/lib/genres.ts`) has an entry with known
     species ids.
   - **growth:** a series creature gains exactly `SERIES_GROWTH_LEVELS` level per series finished
     after its hatch day, and none for a series finished before it or a sleep series.
2. Component tests show: the shelf pet brings an order note once (not again after a reload on
   the same device) and cheers when it is filled; finishing the ordered book shows the filled
   order in the party's earned line; finishing the last book of a series with a series egg
   hatches it in the big party and writes one `hatch` event for its id; a middle book's party
   names the egg's wobble.
3. `git diff --stat origin/main` on the pull request lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`;
   `Book` in `src/lib/library.ts` has no new field; `KINDS` in `src/lib/creatures/choices.ts`
   is unchanged.
4. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
5. On the deploy preview, in a computer-sized window and at 390 × 844, with demo data, the
   designer's review confirms: an open order in the bookshop (book, the days left of the week,
   the tip), the pet bringing the note, a filled order in the party; a wobbling series egg with
   the creatures, and its hatch inside the series party.
6. Hanna confirms on her phone, after the merge, that an order and a series egg feel right (a
   human check: it goes on a `Remaining:` line).

7. The designer's review also confirms, on the preview: the order row reads `📦 Order: <title>` with
   `N days left · +N coins` (after the week `Still waiting · +N coins`), and its title opens the
   book; the pet bringing the note plays once and not again after a reload; the shelf pet holds a
   note while the order is open; a series egg is the teal egg with one dot per book out (read ones
   gold), still at 0 read and rocking more as more are read (no movement under reduced motion); the
   earned line shows `📦 Order filled! +N coins`, `🥚 Series egg wobbles (2 of 4)` on a middle book
   and `🐣 It's a …!` in the series party, in the order of Design §4; nothing opens by itself; at
   390 wide nothing overflows its card.

# Notes

- **Waits for T-0134** (draft PR #294, branch `T-0134-finishing-a-book`, in review, not merged).
  The party, its earned line (`src/lib/finishParty.ts`: `earnedParts`, `finishedSeries`),
  `nextInSeries` (`src/lib/nextInSeries.ts`), the rescue bonus in the shop and the shelf pet's
  cheer (`src/components/creatures/useShelfPet.ts`) all come from it. **The design may start
  now from the T-0134 branch; the build starts after #294 merges**, on a branch from `main`.
- **Read:** D-0104 (the rules), D-0102 and `docs/tasks/T-0134-finishing-a-book.md` (the party),
  D-0084 and D-0091 (the shop), D-0033 and D-0034 (eggs, hatches, the choice log), D-0013 (no
  pop-ups).
- **Code:** the shop's derivation `src/lib/bookshop/shop.ts` (`deriveBookshop`) and its numbers
  `src/lib/bookshop/numbers.ts`; `src/lib/finishEstimate.ts` (`daysToFinish`, `PACE_DAYS`) and
  `finishEstimate` in `src/lib/insightsMore.ts` for the pace; eggs in
  `src/lib/creatures/eggs.ts` (`earnedEggs`, `eggTier`, `eggSpecies`), growth and hatches in
  `src/lib/creatures/creature.ts`, numbers in `src/lib/creatures/numbers.ts`, species in
  `src/lib/creatures/species.ts`; `seriesProgress` in `src/lib/insights.ts`; sleep reads in
  `src/lib/sleepSeries.ts`; genres in `src/lib/genres.ts`.
- **Nothing for Sander, checked 28 November 2026.** The account server's creatures route
  (`deploy/nas/pb_hooks/creatures.pb.js`) keeps only the kinds it knows and **drops unknown
  kinds** (not "keeps" them, as the brief said); it keeps any short field in a known kind, and a
  `hatch` event's `egg` may be any string up to 60 characters. Orders save nothing, and a series
  egg's hatch uses the existing `hatch` kind, so no change in `deploy/nas/`. If the design or
  the build turns out to need a new event kind, a new saved field or anything in `deploy/nas/`,
  `shelfMerge.ts` or `server/shelf.ts`: stop and report; that needs Sander.
- **For the designer:** propose the genre → species table (the developer pins it in code with
  the test above), the order note's words and where it shows (no pop-up), the tip wording, how a
  series egg looks and wobbles, and the earned-line parts (`📦 Order filled! +N coins`, the egg's
  wobble or hatch), in the style of T-0134's parts.
- **Edge cases to test:** two devices showing the same order; a Storytel finish arriving at
  night that fills an order (the party plays on load); a series that gains a newly released book
  after its egg hatched (the creature stays; nothing is taken back).
- Never against the real account server (G-0019): demo data and a local PocketBase only.

# Design

Designed 2026-11-28 for D-0104, from T-0134's design (branch `T-0134-finishing-a-book`), with the
few words of T-0122 and no explanations (D-0014). Screens looked at so the new parts fit: the
dashboard Bookshop card (the shop picture, the away sentence, 🪙 coins, the 📌 customer note), the
Your bookshop dialog (till, Staff picks, Best sellers, Notes from customers, While you were away,
T-0134's *Rescued* list and bottom note), the Eggs card and the dashboard creatures block
(`🥚 A rare egg is waiting`, `🥚 Next egg: …`), the egg stills (one colour per tier), the reveal,
the shelf pet (hop, streak sign) and T-0134's party card and earned line.

Nothing here opens by itself or asks her anything (D-0013). Sleep reads never show an order, a
series egg, a wobble or a growth step. Every page stays readable in every look (D-0087).

## 1. The open order

### Dashboard: the Bookshop card

A row right under the shop picture, above the away sentence:

```
[pet]  📦 Order: The Hobbit
       5 days left · +N coins
```

| State | Second line |
| --- | --- |
| Within the week, 2+ days left | `5 days left · +N coins` (N = `ORDER_TIP_FAST`) |
| 1 day left | `1 day left · +N coins` |
| The 7th day after the order day | `Last day · +N coins` |
| After the week | `Still waiting · +N coins` (N = `ORDER_TIP`) |

- **[pet]:** her shelf pet's still (40px), else her current pet's, else no picture (the 📦 stays).
- **The title** is a link that opens the book the way the reminder's link does (T-0133): shelf and
  book panel. One line, cut with "…"; the full title in its label (`Open The Hobbit`).
- **No order** (no candidate today, the day of a fill, before `ORDERS_START`): no row, no words.
- **An order that ends** (book removed, made a wish, did-not-finish): the row is simply gone; the
  next customer comes the next day. No message, no blame.
- Phone (390): the same two lines, never wider than the card.

### The pet brings the note (once per order, per device)

The first time the order is on screen on this device:

- **Dashboard:** the pet's still slides in from the left with the row (0.5 s), then one short hop;
  the row gets T-0134's soft gold glow, fading over 1.5 s.
- **Shelf** (when she is on the shelf before seeing the dashboard): the shelf pet hops once,
  holding the note.
- Then it is remembered on the device (per order: its day and book), like the badge toasts. Two
  devices each show it once; a reload never replays it.
- Screen reader, once, polite: `Pip brought an order: The Hobbit.` (no pet: `An order came in: The Hobbit.`)

### On the shelf, while the order is open

The shelf pet holds a small paper note (a folded paper card tied with string, about the streak
sign's size, drawn in the scene, no text on it). It holds it on every visit until the order is
filled or ends. With no shelf pet, nothing.

### Filled

- The note leaves the pet's hands and it **cheers** (its usual hop and arms up) the first time the
  shelf is shown after the fill, on each device, remembered like the note. If the once-a-day cheer
  or the party's hop would play at the same moment, one hop only. A fill that came in at night from
  Storytel cheers the next time she opens the shelf.
- The dashboard row is gone; the party (§4) names the fill.

### Your bookshop dialog

A section **Orders**, after the till, before Staff picks:

```
Orders
📦 The Hobbit        5 days left · +N coins
✓ Mistborn           +N coins   13 Dec
✓ The Way of Kings   +N coins   2 Dec
```

- The open order first (same words as the card), then the 5 newest filled orders, newest first.
  Before any order, the section isn't there.
- **While you were away:** the day's coins name the tip after them, like T-0134's rescue:
  `13 Dec  8 copies, 72 coins · 📦 Mistborn +N`.
- **The note at the bottom** gains one sentence: `Fill an order within a week: +N coins.`

## 2. The series egg

### How it looks

Its own egg, not a tier colour (the tier follows the creature, so that stays a surprise):

- **Shell:** deep teal (`#3f6f7a`), spots gold (`#f4d68c`), a thin gold band round its middle.
  One new still, `egg-series.webp`, and the same look for the den's 3D egg.
- **Under it, dots:** one per book of the series that is out, read ones gold, the rest hollow
  (`●●○○`). Past 10 books, a thin bar that fills instead of dots.

### How it wobbles

`wobble` = books read ÷ books out (D-0104 §7).

| wobble | Movement |
| --- | --- |
| 0 (book 1 started, none read) | Still. |
| above 0 | Rocks side to side on its base for 0.8 s, then rests. The tilt grows from 4° (just above 0) to 14° (one book left); the rest shrinks from 6 s to 2 s. |
| ready to hatch | Rocks every 1.5 s at 14° until it hatches. |

A newly released book adds a hollow dot, so the egg wobbles a little less. Nothing is taken back.

### Where it shows

- **Eggs card (Creatures page):** a part **Series eggs** under the ready eggs (above *Then:*), one
  row per growing egg, oldest first:

  ```
  Series eggs
  [egg]  Wheel of Time
         ●●○○  2 of 4
  ```

  Ready eggs and their **Hatch** button are unchanged. A series egg that is ready but didn't hatch
  in the party (skipped, or it never played) moves up to the ready eggs with the series still,
  `A series egg`, reason `For finishing Wheel of Time`, **Hatch** and the reveal she knows.
- **The den:** each growing series egg sits on a cushion like a waiting egg, rocking as above.
- **Dashboard creatures block:** after the egg lines it has today, for 3 days from the day the egg
  was earned: `🥚 New series egg: Wheel of Time` (no storage; the date decides). An egg waiting to
  hatch still comes first.
- **Book panel:** when setting book 1 to *Reading* earns the egg, a line under Status:
  `🥚 New series egg!`, while the panel stays on that book. Not saved, not shown again.
- **Pets card:** a series creature gets a small muted line under its level line:
  `📚 Wheel of Time` (left out when the series can no longer be found).

### Names

`A series egg`, whatever its tier. Screen reader: `Series egg for Wheel of Time, 2 of 4 books read.`
The dots, the band and the wobble are hidden from it.

## 3. The genre → creature table (proposal)

A series' genre is the one most of its books have (D-0104 §9); the egg's id picks one creature
from its line. No genre: any creature. Legendaries only where they fit best.

| Genre | Creatures |
| --- | --- |
| Fantasy | book dragon, red fox, axolotl, starlight unicorn |
| Romance | otter, red panda, house cat |
| Science fiction | platypus, axolotl, emperor penguin |
| Dystopian | hedgehog, polar bear, African penguin |
| Mystery | house cat, red fox, library owl |
| Thriller | red fox, hedgehog, ring-tailed lemur |
| Crime | house cat, red panda, ring-tailed lemur |
| Horror | hedgehog, axolotl, ring-tailed lemur |
| Mythology | red fox, ring-tailed lemur, starlight unicorn |
| Historical fiction | red squirrel, hedgehog, koala |
| Adventure | Adélie penguin, polar bear, emperor penguin |
| Young adult | red panda, axolotl, capybara |
| Children's | red squirrel, hedgehog, koala, bookmark fox |
| Classics | house cat, red squirrel, giant panda |
| Humour | capybara, platypus, Adélie penguin |
| Graphic novel | red panda, giant panda, platypus |
| Poetry | otter, giant panda, red panda |
| Biography | koala, giant panda, emperor penguin |
| Self-help | capybara, koala, giant panda |
| Non-fiction | Adélie penguin, platypus, polar bear |

Fantasy has two legendaries (book dragon, starlight unicorn), because a fantasy series is the most
likely one for Hanna: half her fantasy series eggs would be legendary. If she wants them rarer,
take the unicorn off Fantasy. Ids as in `src/lib/creatures/species.ts`.

## 4. The party's earned line (adds to T-0134 §2–3)

Order of all parts: **📦 order · 📚 copies · 🛟 rescue · series egg · 🌱 growth · 🥚 next egg**.

| Part | Words | When |
| --- | --- | --- |
| Order filled | `📦 Order filled! +N coins` | this finish filled the order (its fast or late tip) |
| Series egg wobbles | `🥚 Series egg wobbles (2 of 4)` | a book of a series with a growing egg, not the last |
| Series egg hatches | `🐣 It's a book dragon!` (shiny: `🐣 A shiny book dragon!`; duplicate: `🐣 Another book dragon!`) | the bigger party of a series with a series egg |
| Growth | `🌱 Pip +1 level` (2 or more: `🌱 3 series pets +1 level`) | the bigger party, when she has series creatures that hatched before today |

T-0134's `🥚 Next egg: …` and `🥚 New egg!` stay as they are (a milestone egg is a different egg).

Screen reader adds, in the same order: `Order filled, N coins.` · `Series egg wobbles, 2 of 4.` ·
`It's a book dragon!` · `Pip, plus 1 level.`

## 5. The hatch inside the series party (adds to T-0134 §3)

```
     [cover][cover][cover][cover]        (fanned)
             [egg]  →  [baby creature]
              Series finished!
                Wheel of Time
 📦 Order filled! +N coins · 📚 34 copies in your shop · 🐣 It's a book dragon!
```

- After the covers fan out (0.6 s), the series egg appears in front of the fan's middle (64px, 48px
  on a phone), rocks hard three times (1.2 s), opens with a small gold burst, and the baby
  creature's still pops up in its place (0.4 s). Then the `🐣` part fades into the earned line.
- The party lasts **8 s** instead of 6 when it hatches. Same ways to end it early (tap, click,
  Escape).
- The `hatch` event is written when the egg starts to open, so ending the party early still
  hatches it. Never a second `hatch` for the same egg.
- Afterwards nothing opens (D-0013): a new pet keeps its suggested name; a duplicate waits in the
  Eggs card's existing `Your new … is waiting` row with **Choose**.
- If the party doesn't play, the egg waits as in §2.

## 6. Reduced motion

No sliding pet, hops, wobble, rocking or burst. The order row's glow is still and goes when she
touches the card or leaves the page. In the party the egg is shown, then replaced by the creature
after 1.2 s, without movement. The dots carry the wobble's meaning.

## 7. Keyboard and screen reader

- The order row's title link is in the card's Tab order (`Open The Hobbit`); the row reads
  `Order: The Hobbit. 5 days left, N coins.` (after the week: `Order: The Hobbit. Still waiting, N coins.`)
- The pet bringing the note: one polite status line (§1); focus never moves.
- Series egg rows have nothing to press; they read as in §2. A ready series egg's button:
  `Hatch the series egg`.
- The party: as T-0134 §9, with the parts of §4.

## 8. States

| Situation | What she sees |
| --- | --- |
| Long title or series name | Cut with "…" on one line; the full text in the screen-reader line and the link's label. |
| No pet yet | The order row without a picture; no note on the shelf; series eggs still on the Eggs card. |
| Offline, signed out (demo shelf) | All the same, worked out on the device. The demo shelf needs an open order and a series egg with 1 of 3 read, for the review. |
| Two devices | The same order and eggs on both; the note and the fill cheer play once on each. |
| A series gets a new book after its egg hatched | The creature stays; no new egg. |
| The ordered book is also the last of a series | The bigger party, with the 📦 part first. |
| Sleep read | Never ordered, never fills an order, no egg, no wobble, no growth. |

## For Hanna to decide

1. The genre table (§3): do the creatures fit the genres, and should a fantasy series have two
   legendaries to hope for (book dragon, unicorn)?
2. The order: a row on the dashboard's Bookshop card, and her pet holding a little note on the
   shelf until it is filled. Is that how she pictured the pet bringing it?

## Review after the build

(Written by the UX designer after the build.)

# Test

# Log

- 2026-11-28 architect: task written from items 2 and 3 of the 28 November queue; rules
  recorded in D-0104 (orders replayed from her books, series eggs with a genre table, no new
  saved data); checked that nothing needs `deploy/nas/`; depends on T-0134 (#294), so the design
  may start now and the build after #294 merges; size full, UX designer next.
- 2026-11-28 ux-designer: designed (order row and the pet's note, series egg look and wobble, genre table proposal, earned-line parts, hatch in the series party); two choices for Hanna under Design.
