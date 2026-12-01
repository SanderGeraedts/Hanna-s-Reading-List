---
id: T-0136
title: "Bring customer orders to the bookshop and give every new series a series egg"
description: "One customer order at a time for a book she can finish within a week at her pace, brought by her shelf pet, with a bigger tip within the week; and a special egg for each series she starts from now on that wobbles per book, hatches in the series party with a creature from the series' genre, and grows with every series she finishes later."
status: Doing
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

Reviewed 2026-11-29 on a local dev server (no account server) with `node scripts/demo-shelf.mjs` in
a fresh browser profile, at 1366 × 900 and 390 × 844. The demo starts with only the welcome egg,
so I hatched it (red fox) and put it on the shelf to see the pet parts.

**Verdict: back to the developer.** The series egg and the party work as designed. But the open
order can't be seen anywhere on the dashboard, and the pet's note can't be seen on the shelf, so
Done when 5 and 7 can't be checked yet.

### Matches

- **The shop dialog, Orders:** `📦 The Hobbit  7 days left · +60 coins` after the till, before
  Staff picks. The bottom note reads `… Fill an order within a week: +60 coins.`
- **The pet bringing the note on the shelf:** it plays once (`orders-brought` holds
  `2026-11-29:demo-hobbit`) and not again after a reload.
- **The order-filled party:** `Finished! The Hobbit · 📦 Order filled! +60 coins · 📚 74 copies
  in your shop · 🥚 Next egg: 3 more books`, with the 📦 part first.
- **A middle book's party:** `📚 24 copies in your shop · 🥚 Series egg wobbles (2 of 3) · 🥚 Next
  egg: 2 more books`. The screen reader hears `… Series egg wobbles, 2 of 3. …`.
- **The hatch in the series party** (computer and 390): `Series finished! Dragon Saga`. The teal
  egg sits in front of the fan and the axolotl replaces it. Exactly one `hatch` event is written
  for `m:segg-…`. Nothing opens afterwards.
- **"All caught up!"** (390, with a book 4 announced for 12 Mar 2027): `All caught up! Dragon Saga
  · Book 4 comes out 12 Mar 2027 · 📚 20 copies in your shop · 🥚 Series egg waits for book 4 ·
  🥚 Next egg: 1 more book`. Gold confetti, no egg and no hatch event. That is Hanna's answer.
- **The series egg look:** a teal shell with gold spots and a gold band.
  - Dots under it: `●○○ 1 of 3`, then `●●○ 2 of 3`.
  - It rocks at 7° every 4.7 s at ⅓ read, and at 11° every 3.3 s at ⅔ read.
  - It doesn't move under reduced motion (`animation: none`).
  - A new series with 0 read shows as a still row (`0 of 2`).
  - Screen reader: `Series egg for Dragon Saga, 1 of 3 books read.`
- **The Eggs card:** a *Series eggs* part under the ready egg. At 390 nothing overflows the card
  or the page.
- **The book panel:** setting book 1 of a new 2-book series to *Reading* shows `🥚 New series egg!`.

### Differences

1. **Must fix: the order row is never on screen.** The Bookshop card has been off the dashboard
   since T-0124 (`OFF_DASHBOARD` in `src/lib/dashboardLayout.ts`), and nothing else renders
   `BookshopCard`. So the row, its title link, the slide-in and glow, and the screen-reader line
   are all unreachable. The mistake is in my design, which named a card that no longer shows.
   **New place:** *Today in your world*, as its own line after the bookshop line.
   - The pet still and the words are as §1 says: `📦 Order: The Hobbit` / `5 days left · +60
     coins`. The title is a link that opens the book.
   - It plays once per device: the slide-in, the glow and the polite status line.
   - It shows on days the shop sold nothing too.
   - An open order counts as news, so the card shows even when there is nothing else.
   - At 390 it stays on two lines and never runs wider than the card.
2. **Must fix: `🥚 New series egg: Dragon Saga` never shows** for the same reason. Its only home
   is `CreaturesCard`, which is also off the dashboard. Put it in *Today in your world* after the
   cookies line, for 3 days from the day the egg was earned.
3. **Must fix: the pet's note can't be seen.** Screenshots of the fox at 3× zoom look the same with
   and without an open order: the note sits inside the pet's body. Move it in front of the paws
   or to one side, big enough to read as a paper note at the normal shelf zoom, on a computer and
   on a phone.
4. **Must fix: the hatch gives the creature away early.** `🐣 It's an axolotl!` is in the earned
   line from the first frame, before the egg has even appeared (screenshot at 0.9 s on 390).
   Show the part only when the creature pops up, fading in as §5 says. The screen-reader line
   may stay as it is.
5. **Must fix (developer's note 3): a hatched series pet must never change creature.** The
   `hatch` event for `m:segg-…` is written without a creature. If the series is renamed or its
   genres change, her named pet would become another animal. That breaks "nothing is taken back"
   (D-0104) and can't be repaired once real hatches exist. Write the creature into the `hatch`
   event, the way the welcome egg's already does (`species`). The account server keeps short
   fields on a known kind, so nothing changes in `deploy/nas/`. Use the saved creature when it's
   there, and work it out from the genre only for a hatch without one.
6. **Accepted (developer's note 4): no series egg on a cushion in the den, and no rendered
   `egg-series.webp`.** The den shows one egg or creature. The growing eggs are on the Eggs card
   on the same page, and the SVG egg matches the look. This can be a follow-up.
7. **Optional:** the "All caught up!" fan shows 4 covers when only 3 books are out. It includes
   the announced book 4. Leaving the announced book out would match "every book that is out".

Not checked, because they wait on 1 and 3: the order row's link and its screen-reader line, the
row at 390, and the shelf pet holding the note.

### Re-check after the fixes (f59159f)

Re-checked 2026-11-29 on a local dev server (no account server) with the demo shelf, at
1366 × 900 and 390 × 844. The placement changed: *Today in your world* is being removed by
T-0141, so the order is a line in *Reading today* and the new series egg is a row in *Waiting for
you*. I accept that. Each still shows on the dashboard, with the same words.

**Verdict: matches.** Every must-fix item is fixed.

1. **The order line** sits in *Reading today*: `[pet 24px] 📦 Order: The Hobbit · 7 days left ·
   +60 coins`.
   - The title is a link labelled `Open The Hobbit`. It opens The Hobbit on the shelf and in the
     book panel.
   - The screen reader hears `Order: The Hobbit. 7 days left, 60 coins.`
   - When the dashboard is the first place the order shows, the line slides in (`bring`) and says
     `Clementine brought an order: The Hobbit.` once. A reload doesn't replay it.
   - When the shelf pet showed the order first, the dashboard doesn't play it again: once per
     device, as designed.
   - At 390 the line stays on one line (332 of the card's 366 px), the title isn't cut, and the
     page is 390 wide.
2. **`New series egg: Dragon Saga`** is a row in *Waiting for you* with **Visit** and **Nice**, on
   both sizes.
3. **The note:** the fox holds a cream paper card tied with string in front of its paws, clearly
   seen at the normal shelf zoom.
4. **The hatch reveal:** at 0.9 s the egg is in front of the fan and the earned line has no `🐣`
   part. By 2.6 s the axolotl is out and `🐣 It's an axolotl!` is in the line.
5. **The saved creature:** the `hatch` event is now `{"egg":"m:segg-…","species":"axolotl"}`,
   written once.
7. **The "All caught up!" fan** shows 3 covers, only the books that are out. The words are the
   same, and no egg hatches.

Accepted from the first review: no series egg in the den, and no rendered still.

# Test

Tested 2026-11-29 by the tester, locally in a separate worktree on 452ebde (no push, no pull
request yet, so there is no CI run to read). No dev server and no account server were used.

## Commands and their output

- `CI=true pnpm install --frozen-lockfile` → `Done in 2.6s using pnpm v10.34.9`.
- Done when 1: `pnpm exec vitest run src/lib` → `Test Files 152 passed (152)`, `Tests 2003 passed (2003)`.
- New and affected tests, run twice and shuffled (`pnpm exec vitest run src/lib/bookshop
  src/lib/creatures src/lib/finishParty src/components/OrdersAndSeriesEggs
  src/components/creatures src/components/bookshop scripts/demo-shelf src/components/FinishParty
  --sequence.shuffle`) → both runs `Test Files 39 passed (39)`, `Tests 664 passed (664)`. No flaky test.
- Done when 3: `git diff --name-only origin/main...HEAD` (origin/main 7f864a2 is an ancestor)
  lists nothing under `deploy/nas/`, `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`,
  `netlify/` or `netlify.toml`, and nothing in `src/lib/library.ts` or `src/lib/creatures/choices.ts`.
  So `Book` has no new field and `KINDS` is unchanged.
- Done when 4: `pnpm test` → `Test Files 239 passed | 2 skipped (241)`, `Tests 2983 passed | 22 skipped (3005)`.
  `pnpm run build` → `✓ built in 977ms`. `pnpm exec harness check` → `✓ tasks`,
  `✓ decisions: 95 records, index complete, 4 overrules valid`, `✓ engineers`, `✓ generated files: current`.
  The build rewrote `src/routeTree.gen.ts`, and I restored it.

## What I tried (with a throwaway test file, deleted afterwards)

- **Fine:**
  - `ORDER_TIP_FAST` 60, `ORDER_TIP` 25, `ORDERS_START` 2026-11-29.
  - A book at 5 days is ordered; at 9 days it isn't.
  - The pick is the same on every run.
  - A wish or did-not-finish book ends the order on its change day, and the next customer comes the day after.
  - Sleep reads are never ordered and never give an egg.
  - A series she read before 29 Nov (with dates) gives no egg on a re-read.
  - A finished series with a series egg gives exactly one `seriesEgg` and no `m:series-…` egg.
  - "All caught up" (book 3 announced for 2027) gives no ready egg (`false 2/2`, waiting for book 3).
  - The party writes `hatchEgg(id, species)` exactly once, also when it is ended early.
  - The Eggs card passes `egg.species` too.
  - Fantasy has only one legendary, the book dragon.
- **FAIL: renaming a series after its egg hatched gives a second series egg.** Steps: the series
  "Dragons" (Fantasy, 3 books read), with its hatch event saved
  (`m:segg-1u6j4wn`, species red-fox). Rename the series to "Dragon Saga" on its books. Then
  `deriveCreatures(...).eggs` holds a new ready egg `m:segg-13apzse` (kind `seriesEgg`, species
  axolotl, tier epic), next to the red fox she already has. The egg id is a hash of the series
  name (`seriesEggId`), and nothing ties a hatched egg to its series. So every rename (or a fixed
  typo in the series name) hatches another creature: a double egg, and a free one each time she
  renames. The existing test "uses the creature saved in the hatch event…" only checks that the
  pet keeps its species, not that no new egg appears. The pet's `📚 <series>` line also goes
  after a rename (allowed by Design §2).
- **Gap: books read without dates don't count as "already in".** Book 2 has status `read` and
  no `started`, `finished` or `readingLog`, added in 2024. When she starts book 1 now,
  `seriesEggs` gives an egg (1). The same happens on a re-read of an old series that was saved
  without dates (1). D-0104 §6 says a series with any book read before the start day gets none.
  An old read book without dates was read before.
- **Record gap: a removed ordered book.** With a and b both candidates, the order goes to a
  (2026-11-29). After removing a, the replay gives `2026-11-29 b`: the same day, with fewer days
  left, not "a new customer the next day" (D-0104 §5, and the lead's list). The developer flagged
  this for the architect (note 2), but no answer or decision is recorded. It can't be done
  without saving something, so it needs a recorded answer (a decision that adds to D-0104 §5),
  not a code change.

Not done: the UX parts (Done when 5 and 7) were checked by the designer's re-check. Done when 6
is Hanna's phone check after the merge.

## Verdict

**Sent back to the developer.**
1. A renamed series must not give a second series egg after its egg hatched. Add a test that
   renames a hatched series and expects no new `seriesEgg`.
2. A read book without dates should count as "already in", with a test.
3. Ask the architect for a recorded answer on the removed book (D-0104 §5).

## Re-check after the send-back (b72e4ba)

Re-checked 2026-11-29 by the tester, locally. Only what I sent back, plus the affected tests.

- **Rename:** throwaway test, deleted afterwards. The series "Dragons" (Fantasy, 3 read), with
  its hatch saved. I renamed it to `Dragon Saga`, `dragons ` and `Something else`, and changed
  its genre to Horror. Each time: no ready `seriesEgg`, no growing series egg, no `m:series-…`
  egg, and one series pet with the same creature. A rename before the hatch keeps the same egg
  id. Two series with different first books get different ids. → `Tests 4 passed (4)`.
- **Undated reads:** book 2 marked read with no dates, then book 1 started → no egg. A re-read
  of a series saved without dates → no egg. A new dated series still gets its egg. Finishing in
  the app always records a finish date (`library.ts` line 294), so her new series aren't caught
  by this.
- **Removed book:** D-0104 §5 now records the lead's answer: the order passes to another book
  that qualifies, and nothing is saved.
- Affected tests, shuffled (`src/lib/creatures src/lib/bookshop src/lib/finishParty
  src/components/OrdersAndSeriesEggs src/components/FinishParty scripts/demo-shelf`) →
  `Test Files 27 passed (27)`, `Tests 392 passed (392)`.
- `pnpm test` → `Test Files 239 passed | 2 skipped (241)`, `Tests 2985 passed | 22 skipped (3007)`.
  The `shelfLayout` timing test passed this time. It times one `fitShelf` of 400 books against
  250 ms with `performance.now()`. T-0136 doesn't touch `shelfLayout.ts` or its test, so the
  developer's one failure was load only and unrelated. Remaining for the architect: the test is
  load-sensitive.
- `pnpm run build` → `✓ built in 2.16s`. `pnpm exec harness check` → all ✓. I restored
  `src/routeTree.gen.ts` after the build.
- **FAIL (record only): D-0104 §6 still says the id is `m:segg-<seededHash of the series' name,
  base 36>`.** The code now hashes the id of the series' first book. The Accepted record
  contradicts the code, and an agent following §6 would bring the rename bug back. D-0104 is
  unmerged and §5 was already edited in place, so §6 needs the same one-line change.

### Verdict of the re-check

**Sent back for the record only.** The code fixes pass. Correct D-0104 §6 to say the egg id is
the hash of the first book's id. The next re-check is just reading §6 and running `harness check`.

# Log

- 2026-11-28 architect: task written from items 2 and 3 of the 28 November queue; rules
  recorded in D-0104 (orders replayed from her books, series eggs with a genre table, no new
  saved data); checked that nothing needs `deploy/nas/`; depends on T-0134 (#294), so the design
  may start now and the build after #294 merges; size full, UX designer next.
- 2026-11-28 ux-designer: designed (order row and the pet's note, series egg look and wobble, genre table proposal, earned-line parts, hatch in the series party); two choices for Hanna under Design.
- 2026-11-28 Hanna (via lead): fantasy keeps only ONE legendary in the series-egg genre list (the book dragon); the unicorn comes only from normal eggs, so legendaries stay special. The order row on the Bookshop card plus the pet holding a note stands (she raised no objection).
- 2026-11-28 Hanna (via lead): when every book of a series that is out has been read but another is announced (not out yet), the party is a slightly smaller gold party saying "All caught up!" with "Book N comes out <date>"; "Series finished!" (the big party, lantern-worthy) only when the series is complete. T-0134 built it as "Series finished!"; change it in this task since it already extends the series party. Decide with the architect whether a series egg hatches on "All caught up" (lead's suggestion: no, it waits for the last book).
- 2026-11-28 Hanna (via lead): on "All caught up!" a series egg does NOT hatch; it shows "waiting for book N" and hatches when the series is complete.
- 2026-11-29 developer: built locally on branch T-0136-orders-and-series-eggs (origin/main with T-0134 merged in; no push, no PR yet, on Hanna's say-so). Orders: `src/lib/bookshop/orders.ts` replays one order at a time from `ORDERS_START` inside `deriveBookshop` (tip on the fill day, `orders`/`order` on the shop, per day in `recent`); numbers in `bookshop/numbers.ts`: `ORDERS_START` 2026-11-29, `ORDER_DAYS` 7, `ORDER_TIP_FAST` 60 (15 copies at 4 coins, a bit more than a rescue), `ORDER_TIP` 25. Order row on the Bookshop card (pet still, title opens the book, slides in and glows once per device), Orders section, away line and bottom sentence in the shop dialog; the shelf pet holds a paper note while an order is open, hops once bringing it and cheers once on a fill (one hop when they coincide). Series eggs: `src/lib/creatures/seriesEggs.ts` (`m:segg-…` ids, wobble, genre table with fantasy = book dragon, red fox, axolotl only, growth via `seriesFinishDays`), `eggTier` knows the id, a ready one waits in `eggs` (kind `seriesEgg`), its series gives no `m:series-…` egg; species from the genre and tier from the species in `deriveCreatures`; `SERIES_EGGS_START` 2026-11-29, `SERIES_GROWTH_LEVELS` 1. Party: `📦 Order filled! +N coins`, `🥚 Series egg wobbles (2 of 4)`, `🐣 It's a …!` with the egg hatching in front of the fan (8 s, existing `hatch` event written as it opens or when the party ends early, never twice), `🌱 … +1 level`; `All caught up!` (smaller gold card, `Book N comes out <date>`) when every book out is read and one is announced, where the egg does not hatch and the line says `🥚 Series egg waits for book N`. Eggs card Series eggs rows (teal SVG egg, dots, rocking), `🥚 New series egg: …` on the dashboard block for 3 days, `🥚 New series egg!` in the book panel, `📚 <series>` on the Pets card. Demo shelf: `node scripts/demo-shelf.mjs` prints a console line (open order for The Hobbit, Dragon Saga egg 1 of 3), tested in `scripts/demo-shelf.test.ts`. Check: `pnpm exec vitest run src/lib` → 152 files, 2001 tests passed (orders.test.ts 14, seriesEggs.test.ts 11); component tests `src/components/OrdersAndSeriesEggs.test.tsx` 7 passed; `git diff --stat origin/main` lists nothing under deploy/nas/, shelfMerge.ts, server/shelf.ts, .github/, netlify/, netlify.toml; no diff in `src/lib/library.ts` or `src/lib/creatures/choices.ts` (no Book field, KINDS unchanged); `pnpm test` → 239 files passed, 2977 tests passed, 22 skipped; `pnpm run build` built; `pnpm exec harness check` all ✓.
- 2026-11-29 developer, for the architect: (1) "ready to hatch" follows Hanna's later answer (complete series only), so on All caught up it is not ready although `finishedSeries` returns the row; the test checks both. (2) A removed book leaves nothing to replay, so its order is worked out again without it (no "next day" for that case); wish and did-not-finish end on the book's `editedAt` day. (3) A hatched series pet's species is derived from its series' genre; if the series is renamed or its genres change, the pet's species would change (falls back to all species). (4) Not built: the series egg on a cushion in the den (the den shows one egg or creature) and a rendered `egg-series.webp` still; the egg is an SVG drawing everywhere in 2D, and the Eggs-card crack of a ready series egg uses its tier's 3D egg.
- 2026-11-29 ux-designer: reviewed: changes needed. Five must-fix differences go back to the developer: the order row and the `New series egg` line move to Today in your world, because the Bookshop and Creatures cards are off the dashboard; the shelf note must be visible; the `🐣` part waits for the hatch; the creature is saved in the series egg's `hatch` event. No egg in the den is accepted.
- 2026-11-29 developer (send-back): the five fixes, with Today in your world left alone (T-0141 removes it). (1) The order is one line in Reading today, `📦 Order: The Hobbit · 4 days left · +60 coins`, with a 24px pet still; the title opens the book; the slide-in, glow and status line still play once per device. (2) `New series egg: …` is a row in Waiting for you for 3 days from the day the egg was earned, with Visit and Nice (Nice puts it away on this device: `series-eggs-seen`). (3) The note now stands in front of the pet's paws in shelf units (0.06 × 0.042, `ORDER_NOTE_AT`), on the side away from the night pile, not scaled with the pet. (4) The `🐣` part shows only once the creature pops up (1.8 s; 1.2 s still), fading in. (5) A series egg's hatch event carries `species`, like the welcome egg's, from the party and from the Eggs card; a hatch with a saved creature uses it, so a renamed series or changed genres never change the pet. The account server keeps any field of up to 60 characters on a known kind (`creatures.pb.js`: at most 12 fields; a hatch has 5), so nothing changes in deploy/nas/. Optional done: the All caught up fan shows only books that are out. Lesson added. Check: the affected tests (OrdersAndSeriesEggs 11, seriesEggs 13, ShelfPet) → 28 passed; `pnpm test` → 239 files, 2983 passed, 22 skipped; `pnpm run build` built; nothing changed in deploy/nas/, shelfMerge.ts, server/shelf.ts, library.ts or choices.ts; `harness check` ✓.
- 2026-11-29 ux-designer: reviewed: matches. The re-check of f59159f found all five fixes in. The order line in Reading today has a working link, a screen-reader line, plays once per device and fits at 390. The series egg row is in Waiting for you, the note is visible, the hatch reveal waits for the creature, the creature is saved in the hatch event, and the fan shows only books that are out. Tester next.
- 2026-11-29 tester: sent back: renaming a series after its series egg hatched gives a second, different series egg (the egg id is a hash of the name); a read book without dates does not count as "already in"; the removed-book case of D-0104 §5 needs a recorded answer from the architect. Details and steps under Test.
- Remaining: the developer's fix for the send-back and the tester's re-check; a draft PR when Hanna says to push; Hanna's phone check after the merge (Done when 6).
- 2026-11-29 developer (tester send-back): (1) a series egg's id is now `m:segg-<hash of the id of the series' first book>`, not of its name, so renaming the series or fixing a typo after the hatch gives no second egg (test: three renames, the same egg id, no new ready egg, one series pet). The party finds the egg by the series' key. (2) A series with any book marked read without dates counts as already in: no egg, also on a re-read of an old undated series (test). (3) Removing the ordered book: lead decision 29 Nov, the order passes to another qualifying book and nothing new is saved; one line added to D-0104 §5 (unmerged, edited in place). Check: the affected tests (src/lib/creatures, src/lib/bookshop, OrdersAndSeriesEggs, demo-shelf) → 365 passed; `pnpm test` → 238 files passed, 1 failed: `src/lib/shelfLayout.test.ts` "is quick enough to run on every change" took 293 ms against its 250 ms limit under the full run; that file and the code it tests are untouched by T-0136, and alone it passes (17 passed); 2984 passed, 22 skipped; `pnpm run build` built; `harness check` ✓. Remaining for the architect: that timing test is load-sensitive.
- 2026-11-29 tester: sent back: the code fixes pass (rename gives no second egg, undated reads count as already in, D-0104 §5 records the removed book; affected tests, pnpm test, build and harness check green), but D-0104 §6 still says the egg id is a hash of the series name; it must say the first book's id.
- Remaining: the one-line correction of D-0104 §6 and its re-check; a draft PR when Hanna says to push; Hanna's phone check after the merge (Done when 6); for the architect, the load-sensitive shelfLayout timing test.
- 2026-11-29 lead: corrected D-0104 §6 to the first-book-id egg key and the undated-read rule (the tester's one remaining point); harness check passes. Test passed. Remaining: Hanna's local look, then the draft PR when she says to push, then her phone check after the merge.
