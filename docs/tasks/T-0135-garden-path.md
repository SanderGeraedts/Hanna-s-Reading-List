---
id: T-0135
title: "Lay a stepping-stone path through each year's garden: a stone per reading day, gold for a finish, lanterns for series, benches for streaks"
description: "Every day she read (a sleep read counts, a wish doesn't) becomes a stone in the colour of that book, winding through that year's garden on the phone and the computer; gold on a finish day (tap shows the book), a lantern on a series-finished day, a bench for every 7 days in a row; missed days are grass and nothing is saved."
status: Open
size: full
depends_on: [T-0134]
decisions: [D-0103, D-0050, D-0051, D-0052, D-0071, D-0083, D-0102, D-0027, D-0025, D-0020, D-0087, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Group (b) of the queue Hanna agreed on 28 November 2026 (`docs/backlog.md` item 1, "reasons to
read every day and finish books and series"). The rules are in **D-0103**; in short:

- **One stone per reading day**, in the colour of the book she read (most) that day, winding
  through that year's garden. One path per reading year; old years keep theirs.
- **A missed day is grass.** Nothing wilts, nothing greys, nothing counts the misses.
- **Gold stone** on a day a book was finished; tapping it shows the book.
- **A lantern** by the stone of the day a series was finished.
- **A bench** after every 7 days in a row.
- **A sleep read counts as a reading day** (a stone, and part of a run for a bench), so the path
  matches her dashboard streak, **but never earns a reward**: no gold stone, no lantern (Hanna,
  28 November 2026, answering the designer's question). Wishes never count.
- Drawn in **both** gardens: the flat phone garden and the 3D computer garden (D-0051).
- **Room for later marks** on a stone (a golden music note on combo days, a dog walking the
  path): the stone carries a list of marks; build no new mark beyond gold, lantern and bench.
- Once T-0134 is on `main`, the finishing party's earned line names the gold stone (and the
  lantern for a finished series), D-0103 §9.

Everything is worked out from her books; nothing new is saved.

# Done when

1. `pnpm exec vitest run src/lib/garden` passes, with tests a reader can find by name for:
   - **stone days:** reading on 1, 2 and 4 March in a normal book → stones on 1, 2 and 4 March,
     grass on 3 March; a day with only a sleep read (`sleepRead` or its series ticked) → a stone in the sleep
     read's colour; a sleep read and a normal book on one day → the normal book's colour;
     a day with only a wish read → no stone; a finish day with no log entry → a stone.
   - **colour:** two books read on one day → the stone has the colour of the one with the larger
     log amount; a tie → the one finished that day, then by title.
   - **gold:** a finish (also a re-read's finish) makes that day's stone gold and lists the book;
     two finishes on one day list both; a sleep read's finish and a did-not-finish make no gold.
   - **lantern:** finishing the last out book of a 3-book series puts a lantern on that day; a
     middle book doesn't; a sleep series doesn't; a book of the series not out yet doesn't block it.
   - **bench:** 7 stone days in a row → one bench after the 7th; 14 → two; 6, a gap, 6 → none; a
     sleep-read-only day in the middle keeps the run going (6, a sleep-read-only day, then more
     stone days → a bench after the 7th).
   - **years:** stones in 2025 and 2026 → two paths, each in its own year garden; the "Earlier"
     garden has none; a year with stones but no finished book still has a garden with its path.
   - **marks:** a stone's marks are a list (`gold`, `lantern`, `bench`), so a test can add an
     unknown mark kind without changing the stone's shape.
   - **nothing saved:** deriving the garden with a path writes no choice-log event and reads no
     new field.
2. `src/components/garden/gardenBudget.test.ts` passes with a full year of stones (366, with gold
   stones, lanterns and benches) in every season and weather: still at or under 60 draw calls and
   20,000 triangles.
3. A component test (`GardenPage.test.tsx` or next to the flat view) shows: the phone garden draws
   one stone per stone day of the year being looked at; pressing a gold stone shows the finished
   book's cover and title; a missed day has no stone and nothing marks it.
4. `git diff --stat origin/main` on the branch lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`, and
   `Book` in `src/lib/library.ts` has no new field.
5. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
6. On the deploy preview with demo data, at 390 × 844 and in a computer-sized window, the designer's
   review confirms: the path winds through this year's garden without covering plants or their
   buttons; stones show the books' colours; gold stones, lanterns and benches are recognisable;
   tapping a gold stone shows the book; switching to last year shows last year's path; the page
   stays readable in lavender, midnight and night mode (D-0087).
7. If T-0134 is on `main`: marking a book *Read* in the demo shows a gold-stone part in the
   finishing party's earned line (and a lantern part for the last book of a series), with a test.
8. Hanna confirms on her phone, after the merge, that her real path looks right (a human check:
   it goes on a `Remaining:` line).
9. (UX) A test of the path's layout (a pure function next to `src/lib/garden/view.ts`) shows, for
   1, 3, 6 and 12 beds, one column (phone) and the 3D view's columns, with a full year of stone
   days: no stone, lantern or bench lies on a bed's earth, in the hedge band at the top or in the
   item strip; no two stones overlap; every stone is at least 0.14 garden units across; and a
   stone's place doesn't change when a later day is added (yesterday's path is today's path).
10. (UX) Only gold stones are buttons. Each is at least 36 × 36 px, never overlaps a plant's
    button, and gold stones whose buttons would overlap share one button that shows all their
    books. Its name for a screen reader is in Design §6; the path's buttons are one tab stop,
    stepped with the arrow keys, and Escape closes the card and puts focus back on the stone.
11. (UX) A year with stones but no plants shows its garden with the path (not the empty line); a
    year with neither still shows the empty line. Looking closer at one bed shows no path.
12. (UX) The dashboard's garden block is unchanged (no path); the Share picture shows the path
    as drawn, without buttons or an open card.

# Notes

- **Derived like the rest of the garden:** `src/lib/garden/garden.ts` (`deriveGarden`,
  `readingDayList`, which includes sleep reads, so the path needs its own day list),
  `src/lib/sleepSeries.ts` (`sleepReadIds`, `isSleepRead`), `src/lib/wishlist.ts`
  (`shelfBooks`), `src/lib/stats.ts` (`allFinishes`), `src/lib/seriesPage.ts` (`allSeries`),
  `src/lib/upcoming.ts` (`notOutYet`). The views are `src/components/GardenPage.tsx`,
  `src/components/garden/GardenFlat.tsx` (phone, SVG) and `GardenScene.tsx` (3D), fed by
  `useGarden.ts`; the cover peek is `PlantPeek.tsx`; the spot buttons are `SpotLayer.tsx`.
- **Dependency on T-0134** (finishing a book, draft PR #294, not merged yet): its
  `finishedSeries` in `src/lib/finishParty.ts` is the series-finished rule the lantern uses, and
  its `earnedParts` is where the gold-stone part goes. Design and the path itself can start now;
  rebase on `main` once #294 is merged and reuse `finishedSeries` instead of writing a second
  rule. If #294 is still open when the rest is ready, deliver without check 7 and leave it on a
  `Remaining:` line for a follow-up.
- **3D budget** (D-0051): the den's 60 draw calls and 20,000 triangles. Draw the stones as one
  instanced mesh per material (plain, gold), and keep lanterns and benches instanced too.
- **Looks** (D-0083): season, weather and night are looks; the path is drawn in each of them (snow
  on the stones is fine). The dashboard's garden block (`GardenCard.tsx`) and the share picture
  (`GardenShare.tsx`) may show the path or not, as the designer decides; neither is required.
- **Not now:** the golden music note, the dog, any count of missed days, any saving.
- **Item 4 (Your week)** will later show "the week's stones"; keep a per-day lookup of stones easy
  to call from outside the garden.
- Nothing here needs Sander: no server change, no new saved data, no new service.

# Design

UX designer, 28 November 2026, before the build. Fits the Garden tab as it is (T-0061 to T-0066,
D-0071, D-0083): the path is part of the drawing, under the plants, and words stay few (T-0122).
Nothing on the path greys, wilts or counts missed days, and nothing asks her to do anything.

## 1. Where the path runs

- **Through the grass only:** down the grass border beside a bed, across the grass between two
  beds, down the other side beside the next bed, and so on: a gentle S through the garden. It
  never lies on a bed's earth, never in the hedge band along the top, never in the garden-item
  strip along the bottom, and stays clear of the scenery in the corners (D-0083 §2).
- **January starts at the top left, by the first bed; the path ends at the bottom**, by the last
  bed. That matches the plants, which stand in the order she finished the books, first bed first.
- **Drawn under the plants and garden items, over the grass.** A tall plant that leans over the
  grass simply stands in front of the stones. Plant buttons stay where they are; the path sits at
  least 1.4 garden units from any spot's middle, so no stone's button reaches a plant's button.
- **A stone never moves.** The route is shared out for the whole year (366 places) the day the
  garden is drawn, so tomorrow's stone is added at the end and nothing shifts. The rest of the
  route ahead is just grass: no outline of stones to come, no "to do".
- **A missed day or a missed run is one stone's width of grass,** whether it was one day or a
  month. That way a long break shows as a little patch of grass, not a long empty stretch.
- **When the garden is small** (few beds, many reading days) the path winds tighter: stones sit
  in a soft zig-zag inside the grass, like real stepping stones, and if that still doesn't fit at
  the smallest stone size (0.14 units), the garden gets extra grass below its last bed, as much as
  the path needs. The beds and their buttons keep their places.
- **A year with stones but no finished book** shows its garden with one empty bed and the path,
  instead of the "nothing planted" line. The "Earlier" garden has no path.
- **Looking closer at one bed** ("Bed 3") shows that bed only, without the path; "Whole year"
  brings it back.

## 2. What the stones look like

- **A plain stone** is a soft round stone in the book's spine colour, about a third of a plant's
  width (0.34 units at most, 0.14 at least), with a thin darker edge of its own colour and a small
  shadow, so a pale stone shows on snow and a dark one on night grass.
- **A gold stone** is a little bigger (one and a quarter times), warm gold with a light rim and a
  tiny four-point sparkle drawn on it (it doesn't move). It must not be mistaken for a yellow
  book's stone: bigger, the rim and the sparkle are what tell them apart.
- **A lantern** is a small post with a warm glowing top, standing beside the gold stone of the day
  a series was finished, on the side away from the nearest plant. It is single and smaller than
  the garden item "Lanterns" (a pair, in the strip), so the two are not confused.
- **A bench** is a small wooden bench beside the path, after the 7th, 14th, 21st … stone of a run,
  facing the path. Smaller than the garden item "Bench" in the strip.
- **Marks sit beside a stone, never on it,** within the grass (at most 0.45 units from the path's
  middle). If a stone has both, the lantern goes on one side and the bench on the other. Later
  marks (a music note, a dog) get the same rule.
- **Phone (flat):** drawn into the same SVG. **Computer (3D):** the same places, stones as low
  flat discs a hair above the grass, gold with a soft metal shine, lanterns and benches as small
  models, everything instanced to stay inside the budget. If the 3D view can't start, the flat
  garden shows, with the path.

## 3. Looks (D-0083, D-0087)

- **Seasons:** in winter each stone has a thin pale cap of snow on its top edge, with the colour
  still showing in the middle. Autumn and spring change nothing on the stones.
- **Weather:** drawn over the path like everything else; rain may give stones a faint shine. Mist
  and snowfall must leave the gold stones recognisable.
- **Night:** the path darkens with the garden, but gold stones keep a soft glow and lanterns glow
  warm, like the night-bloomers. Nothing else changes.
- **Lavender, midnight and night mode:** the garden's drawing has its own colours, so only the
  card and its words change; they must stay readable as they are now.
- **Reduced motion:** nothing on the path moves anyway.

## 4. Pressing a gold stone

- **Tap or click a gold stone:** a small card opens beside it, the same card a plant opens:
  the cover (or a block in the book's colour if there is none), the title, the author, a line
  `Finished 3 March` and the button `Open book`. On the right half of the garden it opens to the
  left, as for plants.
- **A series finished that day** (a lantern stands there): one more line under the date,
  `🏮 Series finished: <series name>`.
- **Two or more books that day,** or gold stones so close their buttons share one: the card lists
  each book (small cover, title, its date line, its own `Open book`), latest first; with more than
  three it scrolls inside the card.
- **Long title:** wraps up to three lines, then "…"; the whole title is in the button's name.
- **Close:** × in the card, Escape, tapping the same stone again, or tapping elsewhere in the
  garden. Opening a plant closes a stone's card and the other way round: one card at a time.
- Plain stones, lanterns and benches are not buttons: nothing happens on tapping them.

## 5. Words (few, T-0122)

- **The counts line** under the garden gets one part: `48 plants · 30 in bloom · 212 stones`
  (`1 stone` for one). A year with no plants yet: `212 stones` alone. No count of missed days,
  no "days in a row", no streak number anywhere on the path.
- **What a screen reader hears** in the garden's hidden sentence (after the plants): `A path of
  212 stones, 31 gold, 2 lanterns and 9 benches.` (parts with none are left out).
- **No other new words** on the page: no heading, no explainer, no pop-up when a stone is added.
- **The finishing party** (check 7, once T-0134 is on `main`): earned parts `✨ A gold stone`
  (read aloud: `A gold stone in your garden`) and, for the big party, `🏮 A lantern` (read aloud:
  `A lantern in your garden`).

## 6. Keyboard and screen reader

- The gold stones are buttons in a group named `Path`, after the beds' groups, in date order.
- **One tab stop for the whole path** (the last stone she was on, else the latest): the arrow
  keys step to the previous (← ↑) or next (→ ↓) gold stone, Home and End to the first and last,
  Enter or Space opens and closes its card, Escape closes it and focus stays on the stone.
- **A gold stone's name:** `Gold stone, 3 March: The Hobbit`; several books: `Gold stone, 3 March:
  The Hobbit and Dune`; shared button: `Gold stones, 3 to 4 March: The Hobbit and Dune`; with a
  lantern: `…, series finished: Middle-earth`. The drawing itself stays hidden from screen readers.
- Focus shows the same ring as a plant's button. Buttons are at least 36 × 36 px.

## 7. States

- **Loading:** as now; the path appears with the garden, never on its own.
- **Offline:** drawn from the shelf already on the device; a cover that can't load shows the
  colour block in the card.
- **No reading at all this year:** no path, the garden as it is now.
- **The first stone of a year:** a single stone at the top left. Fine as it is: no hint text.
- **Small screens (320 px wide):** the same drawing, smaller; stones may be a few pixels across,
  but every gold stone's button stays 36 px and the card fits on screen.
- **Year chips:** switching year shows that year's path; a year with only stones has a chip too.

## 8. Dashboard block and share picture

- **Dashboard garden block: no path.** At that size 300+ stones would be noise, and the block is a
  glance at the plants. It stays as it is.
- **Share picture: the path as drawn,** because the picture is what she sees (whole year or one
  bed, with the path or without). Buttons and an open card are never in it.

## For Hanna

In plain words: a little stepping-stone path winds between the flower beds, one stone for each
day she read, in that book's colour; gold stones for finished books (tap one to see the book), a
small lantern where she finished a series, and a bench after every week in a row. A day she
didn't read is just grass. On her phone it's in the flat garden, on the computer in the 3D one.
The dashboard's small garden stays as it is.

# Test

(Tester.)

# Log

- 2026-11-28 architect: wrote the task from backlog item 1 (group b) and recorded D-0103 (what
  makes a stone, its colour, gold, lantern, bench, one path per year, derived and never saved,
  room for later marks); depends on T-0134 (#294) only for the lantern rule and the party line;
  size full, to the UX designer.
- 2026-11-28 ux-designer: Hanna answered (28 November 2026) that a day with only a sleep read
  counts for the path (a stone, and part of a run for a bench) so it matches her dashboard streak,
  but a sleep read never earns a gold stone or a lantern; D-0103 §1, §2 and its guidance and
  checks 1 (stone days, bench) updated to match.
- 2026-11-28 ux-designer: designed (route through the grass, stones fixed in place, gold-stone
  card, words, keyboard, looks; no path on the dashboard block, path in the share picture);
  checks 9-12 added; to the developer.
