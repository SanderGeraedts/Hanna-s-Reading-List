---
id: T-0135
title: "Lay a stepping-stone path through each year's garden: a stone per reading day, gold for a finish, lanterns for series, benches for streaks"
description: "Every day she read (a sleep read counts, a wish doesn't) becomes a stone in the colour of that book, winding through that year's garden on the phone and the computer; gold on a finish day (tap shows the book), a lantern on a series-finished day, a bench for every 7 days in a row; missed days are grass and nothing is saved."
status: Doing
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
   one stone per stone day of the year being looked at; pressing a gold stone opens the Calendar
   page on that day (Hanna, 29 November 2026; it showed a card before); a missed day has no stone and nothing marks it.
4. `git diff --stat origin/main` on the branch lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`, and
   `Book` in `src/lib/library.ts` has no new field.
5. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
6. On the deploy preview with demo data, at 390 × 844 and in a computer-sized window, the designer's
   review confirms: the path winds through this year's garden without covering plants or their
   buttons; stones show the books' colours; gold stones, lanterns and benches are recognisable;
   tapping a gold stone opens the Calendar on its day; switching to last year shows last year's path; the page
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
    button, and gold stones whose buttons would overlap share one button, which opens the
    earliest of their days. Its name for a screen reader is in Design §6; the path's buttons are
    one tab stop, stepped with the arrow keys, and Enter or Space opens the stone's day.
11. (UX) A year with stones but no plants shows its garden with the path (not the empty line); a
    year with neither still shows the empty line. Looking closer at one bed shows no path.
12. (UX) The dashboard's garden block is unchanged (no path); the Share picture shows the path
    as drawn, without buttons.
13. (UX, added after the first review; revised 29 November 2026 for the calendar link) At 320 × 700,
    390 × 844, 900 × 700 and 1280 × 860, no gold-stone button overlaps a plant's button or another
    gold-stone button by even 1 px (measured on the buttons' boxes in the browser); and pressing the
    first, a middle and the last gold stone (by tap or click, and by Enter) opens the Calendar on
    that stone's month with its day picked and that day's books shown, and leaves nothing of the
    garden open behind it.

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

**Revised 29 November 2026 (Hanna, after testing it locally): a gold stone opens the Calendar
page on its day.** The address is `?view=calendar&month=yyyy-mm&day=yyyy-mm-dd`: the month of the
stone, the day picked (its ring), and under the month that day's books (what she read and
finished). A button shared by close stones opens the earliest of their days. Browser back returns
to the garden. There is no card on a gold stone any more. The original card design is kept below,
struck by this revision, for the record.

- ~~**Tap or click a gold stone:**~~ (replaced, see above) a small card opens beside it, the same card a plant opens:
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
  Enter or Space opens the stone's day on the Calendar (revised 29 November 2026; no card).
- **A gold stone's name:** `Gold stone, 3 March: The Hobbit`; several books: `Gold stone, 3 March:
  The Hobbit and Dune`; shared button: `Gold stones, 3 to 4 March: The Hobbit and Dune`; with a
  lantern: `…, series finished: Middle-earth`. The drawing itself stays hidden from screen readers.
- Focus shows the same ring as a plant's button. Buttons are at least 36 × 36 px.

## 7. States

- **Loading:** as now; the path appears with the garden, never on its own.
- **Offline:** drawn from the shelf already on the device; the Calendar opens offline too.
- **No reading at all this year:** no path, the garden as it is now.
- **The first stone of a year:** a single stone at the top left. Fine as it is: no hint text.
- **Small screens (320 px wide):** the same drawing, smaller; stones may be a few pixels across,
  but every gold stone's button stays 36 px.
- **Year chips:** switching year shows that year's path; a year with only stones has a chip too.

## 8. Dashboard block and share picture

- **Dashboard garden block: no path.** At that size 300+ stones would be noise, and the block is a
  glance at the plants. It stays as it is.
- **Share picture: the path as drawn,** because the picture is what she sees (whole year or one
  bed, with the path or without). Buttons are never in it.

## For Hanna

In plain words: a little stepping-stone path winds between the flower beds, one stone for each
day she read, in that book's colour; gold stones for finished books (tap one to see the book), a
small lantern where she finished a series, and a bench after every week in a row. A day she
didn't read is just grass. On her phone it's in the flat garden, on the computer in the 3D one.
The dashboard's small garden stays as it is.

## Review after the build (28 November 2026)

UX designer, on a local dev server from the worktree at `fffbae6` (no `POCKETBASE_URL`, signed
out), with a demo shelf in the browser: 2025 and 2026 read almost every day, about 150 finishes,
short breaks, a sleep read and a wish. Looked at 390 × 844 and 320 × 700 (flat), 680 × 800 (still
flat), 900 × 700 and 1280 × 860 (3D), at midday and at night, in autumn rain and winter snow, and in
midnight. Note: the demo's titles end in a number ("The River of Letters 146"), which the app
reads as series, so this shelf has more lanterns than a real one would.

**Matches**

- *Route (§1):* on the phone the path is a clear S: down the grass beside bed 1, across under it,
  down the other side beside bed 2, and so on to the last bed; never on earth, the hedge band or
  the item strip. A long shelf packs the cross-overs into a three-row zig-zag, as §1 allows.
  "Bed 2" on its own shows no path and no stone buttons; "Whole year" brings it back.
- *Stones (§2):* plain stones show the books' colours; breaks are a stone's width of grass; on the
  phone a gold stone is clearly bigger, with its rim and sparkle, and never reads as a yellow book.
- *Looks (§3):* winter puts a pale cap on the stones with the colour showing; at night gold stones
  glow and lanterns glow warm, on both views.
- *Words (§5, §6):* counts line `71 plants · 1 in bloom · 302 stones`; hidden sentence `A path of
  302 stones, 60 gold, 9 lanterns and 36 benches.`; names such as `Gold stones, 15 to 20 January:
  The Fox of Shadow 80 and The Island of Salt 81`. The `Path` group is one tab stop; →, End and
  Enter work; Escape closes the card and focus stays on the stone. Buttons are 36 × 36 px.
- *Card (§4):* list latest first, `Finished 20 January`, `Open book`, a `🏮 Series finished:` line
  on a lantern day, ×. Readable in midnight.
- *Years:* the 2026 and 2025 chips each show their own path (2025: `78 plants · 0 in bloom · 333
  stones`).
- *Share (§8):* the phone's picture has the whole path, without buttons or the card.
- *Dashboard:* the garden block is off the dashboard since T-0121; this change only keeps a
  stones-only year out of it and its counts without stones. Unchanged for her.
- *Developer's point (a)* (plant buttons at most one spot wide): accepted; no plant moved, and a
  button one spot wide is still at least 44 px at 1280 wide.
- *Party words (§5, check 7):* `✨ A gold stone` / `🏮 A lantern`, said `A gold stone in your
  garden` / `A lantern in your garden`, exactly as designed (`finishParty.test.ts`). I did not see
  the party itself in the browser this round; I will at the re-review.

**Differs, must be fixed before the task can pass**

1. **The card falls off the left edge** (phone and computer). A stone in the left half gets
   `translate(-50%)`, and path stones sit much nearer the edge than plants: at 390 wide the card
   for 15–20 January starts off screen and the titles are cut; at 320 even the last stone's card
   starts at -11 px; at 1280 the first gold stone's card is cut in half. Place the card with
   `left`/`right` inside the garden (open to the right of a stone in the left third, centred
   only where it fits), as T-0134's lesson says. Check 13.
2. **Gold-stone buttons overlap plant buttons in the 3D view** (check 10). At 1280 × 860 one
   (21–25 November) overlaps two plants by about 5 px; at 900 × 700 the grass between the bed rows
   is about 32 px high, so 12 of the 13 buttons overlap plants by up to 37 px. The "join the
   nearest free button" rule has to be tried against the buttons' real sizes, and where the band
   is too narrow the stone joins a button in a free place (the side lanes have room). Fewer
   shared buttons are fine (point b); overlapping ones are not. Also merge buttons that touch
   by 1–2 px (seen on both views). Check 13.
3. **In 3D a gold stone can't be told from a yellow book's stone** (§2). At 1280 wide (and zoomed
   2.5 ×) by day the gold discs are the same size and tone as the yellow and mustard ones, with
   no rim or sparkle. Give them what §2 asks for in 3D too: noticeably bigger (about 1.4 × in 3D),
   a light rim (one more instanced ring is one draw call) and a soft warm glow by day as well.
4. **Benches and lanterns lie on stones** in the three-row cross-overs (both views; §2 "beside a
   stone, never on it"): the mark is put beside its own stone, which is on top of the next row's
   stones. Either keep a free place for a mark (the place after a bench's stone, or beside a
   lantern's gold stone, stays grass, which moves no stone that is already drawn), or set the mark
   outside the outer row within the grass. Either is fine as long as no mark covers a stone.

**Differs, not blocking (fix if cheap)**

- The `🏮 Series finished:` line names every series finished that day under each book of the day;
  it should name only the series that book finished.
- A shared button can span dates around another button (`28 January to 19 February` shares one
  while `6 February` has its own), so → jumps back in time. Fixing 2 may cure it; ideally a shared
  button holds only neighbouring gold stones.
- The garden sentence still names the old scenery item "stepping stones" just before "A path of
  302 stones"; for the architect to rename one day.
- The computer's Share picture came out with an empty garden in my headless browser. That part
  of `gardenShare.ts` reads the 3D canvas and is unchanged by this task; the tester should check it on
  a real computer, and if it's empty there too, it's a new task.

**Developer's point (c)** (lanterns via T-0134's `finishedSeries`): done, fine.

**Verdict:** back to the developer for fixes 1–4; then a re-review with the same shelf and sizes.

## Re-review (28 November 2026, at `8e6c483`)

Same local dev server setup and the same demo shelf as the first review, measured with my own script (not the
developer's), at 1280 × 860 (2.5 × zoom) and 900 × 700 (3D), and at 390 × 844 and 320 × 700 (flat).

1. **Card inside the garden: fixed.** For the first, a middle and the last gold stone at all four
   sizes the card lies wholly inside the garden (e.g. 390: card 35–267 px in a garden of 29–361;
   320: 35–218 in 29–291; 1280 first stone: 83–343 in 77–1203). It opens to the right of a stone
   near the left edge; the colour block shows when there is no cover.
2. **No button overlaps: fixed.** Gold-stone buttons on a plant's button / on each other: 1280 → 0 / 0
   (29 buttons); 900 → 0 / 0 (10 buttons); 390 → 0 / 0 (39); 320 → 0 / 0 (30). Smallest button 36
   px everywhere. Check 13 passes.
3. **3D gold stones: fixed.** Bigger, with a pale rim and a warm sheen; next to yellow and mustard
   book stones they are easy to pick out at 1280 wide.
4. **Marks: fixed.** Benches and lanterns now have places of their own in the path. None lies on
   a stone in the three-row cross-overs, on the phone or in 3D. A small garden (3 books of a
   series) shows its three gold stones with the lantern beside the last.
- **Series line: fixed.** Each book now names only its own series (`🏮 Series finished: The River
  of Letters`).
- **Party parts:** words as designed and tested (`finishParty.test.ts`). With a seeded shelf the
  party didn't play in my browser: the dashboard showed the "Waiting for you" rating cards instead,
  as T-0134 does with finishes already on the shelf. Seeing `✨ A gold stone` / `🏮 A lantern` live is
  part of the tester's check 7 (mark a book *Read* in the demo).

Not blocking, unchanged: a shared button can still span dates around another one; the
"stepping stones" scenery name; the 3D Share picture (pre-existing, for the tester to check on a
real computer).

**Verdict:** matches the design; to the tester.

## Check of the calendar link (29 November 2026, at `f933696`)

Local dev server from the worktree (no `POCKETBASE_URL`), same demo shelf, at 390 × 844 and
1280 × 860 (3D).

- Tap or click a gold stone: phone `Gold stone, 15 January: …` → `?view=calendar&month=2026-01&day=2026-01-15`,
  January 2026 with 15 ringed and "15 January · The Fox of Shadow 80 · You read 75 pages and
  finished it" under the month; computer 28 January → January 2026, 28 picked, its book shown.
- Enter on the focused last button (`Gold stones, 21 to 25 November: …`, shared) → November 2026,
  21 picked (the earliest day), its books shown. Same on both sizes. Browser back returns to the garden.
- Nothing left of the card: no card element, no `aria-expanded` on the buttons, its CSS gone.
- Not blocking: on the phone the day's books start just above the bottom bar, so she scrolls a
  little to read them all; the stone's button name doesn't say it opens the Calendar (the page
  change makes that clear).

Design §4, §6, §7, §8 and checks 3, 6, 10, 12 and 13 are revised to the calendar link.

**Verdict:** matches; to the tester.

# Test

Tester, 28–29 November 2026, at `3df24e9` in the local worktree. **Partial result:** testing
was stopped on purpose when Hanna asked for a change (every gold stone gets its own button, no
shared buttons). That changes check 10 and the button and card code, so the button, card and
keyboard results below have to be run again on the new build. No CI has run on this code
(local only, Hanna's rule), so I ran everything myself.

**Commands (actual output)**

- `CI=true pnpm install --frozen-lockfile` → `Done in 2.9s`. A plain run stopped with
  `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`, which is a pnpm prompt, not a problem with the lockfile.
- Check 1: `pnpm exec vitest run src/lib/garden` → `Test Files 17 passed (17)`, `Tests 296
  passed (296)`. Every case in check 1 has a test you can find by its name in `path.test.ts`
  (stone days, including a finish day with no log entry; colour; gold, including two on one day;
  lanterns; benches, including a sleep-read-only day; years; marks; nothing saved).
- New and affected tests, 3 runs in a row (`src/lib/garden`, `gardenBudget.test.ts`,
  `GardenPage.test.tsx`, `finishParty.test.ts`, `FinishParty*`): `21 passed (21)`, `404 passed
  (404)` on all 3 runs. No flaky tests.
- `pnpm test` → `Test Files 239 passed | 2 skipped (241)`, `Tests 3102 passed | 22 skipped (3124)`.
- `pnpm run build` → `✓ built in 964ms`.
- `pnpm exec harness check` → tasks, decisions, engineers and generated files all `✓`.
- Check 4: `git diff --stat origin/main` on the paths deploy/nas, shelfMerge, server/shelf,
  .github, netlify and netlify.toml → empty. `src/lib/library.ts` is unchanged, so `Book` has
  no new field. The branch is based on `origin/main` (`7f864a2`).

**In the browser** (my own local dev server on a free port, no `POCKETBASE_URL`, signed out; my
own demo shelf of 46 made-up books with my own measuring script, not the developer's or the
designer's)

- Rules on real pages: counts `39 plants · 3 in bloom · 124 stones`, which matches what I worked
  out by hand from the shelf. The hidden sentence was `A path of 124 stones, 36 gold, 1 lantern
  and 2 benches.`
  - A day with only a sleep read (15 April) and a sleep read that was finished gave a stone but
    no gold.
  - A wish read on 20 April gave no stone.
  - A sleep series with every book finished got no lantern. A 3-book series got exactly 1
    lantern. A 2-book series with its last book still being read got none.
  - Benches: 1–7 May gave 1. 6 days, a gap and 6 more gave none. The 20–28 July run, with a
    sleep-read-only day on 26 July, gave the 2nd bench, which would not exist if the sleep day
    broke the run.
- Years and beds (1280): 2025 `1 plant · 0 in bloom · 10 stones` with 1 gold button. Earlier `2
  plants · 0 in bloom` with no path. Bed 1 had no stones and 0 stone buttons; "Whole year"
  brought back 124 stones and 12 buttons.
- Check 13, cards, for the first, a middle and the last gold stone: the card lay wholly inside
  the garden at 390 × 844, 320 × 700, 900 × 700 (3D) and 1280 × 860 (3D). Examples: 390 card
  35–267 in a garden of 29–361; 320 card 35–218 in 29–291; 1280 card 83–343 in 77–1203.
- Check 13, buttons: at all four sizes no gold-stone button overlapped a plant's button or
  another gold-stone button (0 / 0). The smallest button was 36 px. There was 1 tab stop.
- Keyboard (1280): the tab stop is the latest stone. Home, →, End and ↑ step as designed; Enter
  opens the card; Escape closes it and focus stays on the stone.
  - Opening a plant closes the stone's card.
  - × closes the card, and tapping the same stone twice closes it.
  - No page errors.
- Breaking it:
  - A 120-character title works: the card wraps it and its button name has it in full.
  - Several finishes close together go into one shared button: up to 4 books at 390.
  - At 1280 I first saw a stone card stay open after a plant click. That was my script
    force-clicking through the card itself; a normal click on a plant the card doesn't cover
    closes it.
- 3D budget: covered by check 2 (`gardenBudget.test.ts` passed in all 3 runs).
- Share picture on the computer (1280, 3D): it came out **empty** (only the title, the counts
  line `39 plants · 3 in bloom · 124 stones` and the footer). This happened in a headless
  browser. In a headed Chrome the system share sheet took the picture, so I could not save it.
  This task does not change the 3D renderer or `gardenShare.ts`, so the empty picture was there
  before this task. It should be a new task, not a reason to stop this one.

**Not done (testing stopped):**
- Check 7 live: mark a demo book *Read* and look for `✨ A gold stone`, and `🏮 A lantern` for
  the last book of a series. The words are tested in `finishParty.test.ts`.
- Lavender, midnight and night mode at 390. My run broke off and I did not retry it.
- The phone's Share picture.

**Verdict:** not passed yet, and nothing failed. Every check I ran passed. Sent back to the
developer for Hanna's change (every gold stone gets its own button, no shared buttons). After
that I re-check:
- check 10 and 13 on the new buttons at 320, 390, 900 and 1280, including overlaps with plants
  when nothing may be shared any more;
- the card and keyboard;
- check 7 live, the theme and night-mode readability, and the phone Share picture;
- the task checks, the affected tests repeated, `pnpm test`, `pnpm run build` and `harness check`.

## Final test (29 November 2026, at `af8a647`)

This is the re-check after Hanna's change: a gold stone opens the Calendar on its day, a shared
button opens the earliest of its days, and the card is gone. Check 10 and check 13 were revised
to match. I did not run again what the change could not affect (the rules for stones, years and
beds). I used the same local dev server setup and the same demo shelf of my own as above.

**Commands (actual output)**

- New and affected tests, 3 runs in a row (`src/lib/garden`, `src/components/garden`,
  `GardenPage.test.tsx`, `CalendarPage*`, `finishParty.test.ts`, `FinishParty*`): `Test Files 24
  passed (24)`, `Tests 409 passed (409)` on all 3 runs. No flaky tests.
- `pnpm test` → `Test Files 240 passed | 2 skipped (242)`, `Tests 3102 passed | 22 skipped (3124)`.
- `pnpm run build` → `✓ built in 1.04s`.
- `pnpm exec harness check` → tasks, decisions, engineers and generated files all `✓`.
- Check 4 again: `git diff --stat origin/main` on deploy/nas, shelfMerge, server/shelf,
  .github, netlify, netlify.toml and `src/lib/library.ts` → empty.

**Check 13 in the browser** (my own script; the buttons' boxes are measured in the page):

| Size | View | Gold buttons | Smallest | On a plant's button | On each other |
|---|---|---|---|---|---|
| 320 × 700 | flat | 10 | 36 px | 0 | 0 |
| 390 × 844 | flat | 11 | 36 px | 0 | 0 |
| 900 × 700 | 3D | 12 | 36 px | 0 | 0 |
| 1280 × 860 | 3D | 12 | 36 px | 0 | 0 |

For the first, a middle and the last gold stone, at every size:
- I pressed each by click, by Home or End then Enter, and by the arrow keys then Space.
- Each opened `?view=calendar&month=yyyy-mm&day=yyyy-mm-dd` on the stone's month (the earliest
  day for a shared button), with that day picked and that day's books shown under the month.
  Examples: the 1–4 March button → `day=2026-03-01`, picked `1 March: Lantern Tale, you read
  20% and finished it`; at 1280 the 19–27 November button → `day=2026-11-19`.
- Nothing of the garden stayed on the page behind it.
- Browser Back went back to `?view=garden` with the garden and its buttons there.
- No page errors.

**Check 7 live** (a demo book marked *Read* in the book panel):
- `Plain Finish Me` (not in a series) → `Finished!`, line `📚 34 copies in your shop · 🥚
  Next egg: 12 min more reading · ✨ A gold stone`. Read aloud: `… A gold stone in your garden.`
- `Duo Second` (the last book of a 2-book series) → `Series finished!` `Duo Saga`, line `📚 34
  copies in your shop · 🥚 New egg! · ✨ A gold stone · 🏮 A lantern`. Read aloud: `… A gold
  stone in your garden. A lantern in your garden.`

**Looks at 390 × 844:** lavender by day, midnight by day, and night mode on. In all three the
counts line `39 plants · 3 in bloom · 124 stones` is light tan (rgb 188,169,143) on the dark
garden card (rgb 38,29,23), so it reads well. The garden's own drawing is unchanged by the theme.

**Phone Share picture (390, flat):** it shows the whole path as drawn: coloured stones, gold
stones with their sparkle, the lantern and the benches. The title is `2026 garden` with `39
plants · 3 in bloom · 124 stones`, and there are no buttons in it. Check 12 passes.

**Computer Share picture (3D):** still empty (only the title, the counts line and the footer, no
garden), as I found in the first round. This task doesn't touch the 3D drawing or
`gardenShare.ts`, so the problem was there before this task. It should be a new task.

**Worth knowing:** a shared button opens only its earliest day, so in a crowded part of the
garden the other finishes behind that button are one or more days further on in the Calendar.
That is what Hanna chose and what check 10 now says.

**Verdict: passed.** Checks 1–7 and 9–13 ran and passed. Check 8 (Hanna looks at her real path
on her phone after the merge) is a human check, so the task stays *Doing* with a `Remaining:`
line. Nothing is pushed and there is no pull request yet (Hanna's rule: local first).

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
- 2026-11-28 developer: built the path, worked out from her books and never saved. `src/lib/garden/path.ts`
  works out which days get a stone, its colour, gold, lanterns and benches, gives each year one path,
  and has `stonesByDay` for item 4. `pathView.ts` works out the route through the grass (366 places
  per year, stones from 0.34 down to 0.14, and extra grass below the last bed when even those don't
  fit). `pathButtons.ts` places the gold stones' buttons (36 px; buttons that would overlap share
  one; a button is nudged off a plant's button, and one with no free place near its stone joins
  the nearest free button). The phone drawing is in `GardenFlat.tsx`: a plain stone is one circle,
  and stones that share a colour are one shape. The 3D path in `pathModel.ts` takes 4 instanced
  meshes at most. `PathButtons.tsx` and `StonePeek.tsx` give the one-tab-stop "Path" group and the
  card. A year with only stones gets its own garden. One bed on its own and the dashboard block
  show no path. Tests: path, pathView, pathButtons, pathWords, budget, GardenPage. Checks 1, 2, 4
  and 9 to 12: `pnpm exec vitest run src/lib/garden src/components/garden/gardenBudget.test.ts` →
  18 files, 301 tests passed. Budget, fullest garden in winter snow with a full year (92 gold, 13
  lanterns, 52 benches, every instance counted): 34 → 38 draw calls, 10,526 → 15,638 triangles.
  `pnpm test` → 235 files, 3012 passed (22 skipped). `pnpm run build` ✓. `harness check` ✓. `git diff
  --stat origin/main` lists nothing under deploy/nas, shelfMerge, server/shelf, .github or netlify,
  and `Book` has no new field.
  For the architect and designer: (a) to make check 10 possible in 3D, a plant's button is now
  `min(11 %, one spot)` wide (CSS `--spot-w`); in a wide 3D garden 11 % was two spots. Plants keep
  their places. (b) In a small 3D window (680 px) with 6+ beds and many gold stones, many stones
  share one button (6 buttons for 92 gold stones): the rows are too close for more. (c) The lantern
  rule copies T-0134's `finishedSeries` for now (`seriesFinished` in path.ts); once #294 is on main
  it switches to theirs, and check 7 (the party line) waits for that.
- 2026-11-28 developer: rebased onto main now that T-0134 (#294) is merged. The lanterns now use
  T-0134's `finishedSeries`, and the copy in path.ts is gone. Check 7: the finishing party's earned
  line gets `✨ A gold stone` (read aloud as "A gold stone in your garden") for a finish with a day,
  and `🏮 A lantern` ("A lantern in your garden") for the big party, tested in `finishParty.test.ts`.
  The gold-stone buttons now merge in sweeps instead of starting over after each merge (they were
  slow on a busy machine). `pnpm test` → 239 files, 3065 passed (22 skipped). `pnpm run build` ✓.
  `harness check` ✓. The check-4 diff is still clean.
  Remaining: on Hanna's rule (28 Nov 2026), built and checked locally only. Nothing is pushed and
  there is no PR until she says so. Still to do after that: the designer's review (check 6, on a
  local dev server) and Hanna's phone check after the merge (check 8).
- 2026-11-28 ux-designer: reviewed: fixes needed. Looked at it on a local dev server (demo shelf, 390,
  320, 680, 900 and 1280 wide, day, night, winter, midnight). Back to the developer for: the gold
  stone's card going off the left edge; gold-stone buttons overlapping plant buttons in 3D (badly at
  900 × 700); gold stones looking like yellow ones in 3D; benches and lanterns lying on stones in the
  crowded cross-overs. Check 13 added. Not pushed (Hanna's rule, 28 Nov 2026).
- 2026-11-28 developer: fixed what the UX review sent back.
  (1) The card is placed by `cardBox` (in pathButtons.ts) wholly inside the garden: above its stone
  where there's room, else below; centred where that fits, else pushed in from the edge.
  (2) Gold-stone buttons are now measured on their square boxes with 1 px to spare. In date order,
  each goes on its stone or in the nearest free spot within 40 px. A stone whose button would
  overlap the one just before shares it, and a stone with no free spot nearby joins the button
  before or after it. So a shared button holds neighbouring days only, and → never jumps back.
  (3) A 3D gold stone is 1.4× as big as a plain one (both views), with a light rim (same mesh), a
  soft warm glow by day as well as at night, and a faint halo. That makes 5 draw calls for the path.
  (4) Marks stand in a place of their own on the route, scaled to fit it: the place after a bench's
  stone, and the place after a gold stone of a series book (where a lantern stands now or may
  later). These places depend only on that day and the days before it, so no stone moves. The
  route now has 480 places.
  Also: the card's series line names only the series that book finished.
  Tests: box metric at 3D stage widths from 620 to 1240 px, neighbouring days only, cards inside
  the garden, marks never on a stone, places kept free for marks, and the per-book series line.
  Budget, fullest garden in winter snow with a full year of stones: 39 draw calls, 17,662
  triangles. Check 13 in a browser (local dev server, no backend, about 150 finishes): 390×844
  flat, 74 buttons; 320×700 flat, 73; 900×700 3D, 29; 1280×860 3D, 31. At every size the least
  button is 36.0 px, no button lies over a plant's, none touch each other, and the cards of the
  first, a middle and the last stone lie inside the garden. `pnpm test` → 239 files, 3102 passed
  (22 skipped). `pnpm run build` ✓. `harness check` ✓. The check-4 diff is still clean.
  Remaining: on Hanna's rule, local only. Nothing is pushed and there is no PR. Next: the
  designer's re-review, then Hanna's go-ahead, then check 8 after the merge.
- 2026-11-28 ux-designer: reviewed: matches the design (re-review at 8e6c483 on a local dev server:
  cards inside the garden, no overlapping buttons at 320, 390, 900 and 1280 wide, 3D gold stones
  stand out, benches and lanterns in their own places, series line per book); to the tester, who
  sees the party's new parts live in check 7. Not pushed (Hanna's rule).
- 2026-11-29 tester: sent back: Hanna asked for every gold stone to get its own button (no shared buttons), so check 10 changes. Partial result in *Test*: checks 1-5, the rules, years, beds, card placement and no overlaps at 320/390/900/1280, and the keyboard all passed. The computer's Share picture is empty, but that was there before this task (a new task). Check 7 live, the themes and the phone's Share picture were not tested. Not pushed (Hanna's rule).
- 2026-11-29 developer: Hanna's change (29 November 2026, after testing locally): tapping a gold
  stone no longer opens a card with a list of books. It opens the Calendar page on that day, where
  she sees which books she finished and read. A button shared by close stones stays shared and
  opens the earliest of their days. (She first said "one stone per tap", then replaced that with
  this calendar link.)
  The Calendar page now opens on a given day with that day picked: `?view=calendar&day=yyyy-mm-dd`,
  and the `startDay` prop on `CalendarPage`. The garden's `onOpenDay` comes from `openCalendarDay`
  in the route. The stone card is gone: `StonePeek.tsx`, its CSS, `cardBox`, `goldBooks` and the
  per-book series data. Keyboard: still one tab stop with the arrow keys, Home and End; Enter or
  Space on the native button opens the day.
  Tests: `GardenPage.test.tsx` (opens the day; a shared button opens the earliest day; the keyboard)
  and the new `CalendarPage.day.test.tsx`. `pnpm test` → 240 files, 3102 passed (22 skipped).
  `pnpm run build` ✓. `harness check` ✓. The check-4 diff is still clean.
  For the designer and architect: Design §4 (the card) and the card part of check 13 no longer
  apply. Check 13's button part (no overlap) still holds.
  Remaining: local only. Next: re-review and test of the calendar link, Hanna's go-ahead to push,
  and check 8 after the merge.
- 2026-11-29 ux-designer: reviewed: matches (the calendar link at f933696: tap, click and Enter open
  the Calendar on the stone's month with its day picked and its books shown, a shared button opens
  the earliest day, nothing left of the card); Design §4/§6-§8 and checks 3, 6, 10, 12, 13 revised;
  to the tester. Not pushed (Hanna's rule).
- 2026-11-29 tester: passed at af8a647. Re-checked after Hanna's change (a gold stone opens the Calendar on its day). Checks 1-5 and 9-13 passed: 3 runs of the affected tests, `pnpm test`, build and `harness check`; no button overlaps at 320/390/900/1280; tap, Enter and Space open the right day; Back returns to the garden. Check 7 seen live (`✨ A gold stone`, `🏮 A lantern`). The themes at 390 are readable, and the phone's Share picture shows the path. The computer's Share picture is empty, but that was there before this task (a new task). Not pushed (Hanna's rule).
  Remaining: Hanna's go-ahead to push and open the pull request (it can merge itself; it touches nothing that waits for Sander); after the merge, Hanna checks her real path on her phone (check 8).
