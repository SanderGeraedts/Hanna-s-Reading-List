---
id: T-0135
title: "Lay a stepping-stone path through each year's garden: a stone per reading day, gold for a finish, lanterns for series, benches for streaks"
description: "Every day she read something that isn't a sleep read becomes a stone in the colour of that book, winding through that year's garden on the phone and the computer; gold on a finish day (tap shows the book), a lantern on a series-finished day, a bench for every 7 days in a row; missed days are grass and nothing is saved."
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
- **Sleep reads never count** for any of it (Hanna, 28 November 2026). Wishes don't either.
- Drawn in **both** gardens: the flat phone garden and the 3D computer garden (D-0051).
- **Room for later marks** on a stone (a golden music note on combo days, a dog walking the
  path): the stone carries a list of marks; build no new mark beyond gold, lantern and bench.
- Once T-0134 is on `main`, the finishing party's earned line names the gold stone (and the
  lantern for a finished series), D-0103 §9.

Everything is worked out from her books; nothing new is saved.

# Done when

1. `pnpm exec vitest run src/lib/garden` passes, with tests a reader can find by name for:
   - **stone days:** reading on 1, 2 and 4 March in a normal book → stones on 1, 2 and 4 March,
     grass on 3 March; a day with only a sleep read (`sleepRead` or its series ticked) → no stone;
     a day with only a wish read → no stone; a finish day with no log entry → a stone.
   - **colour:** two books read on one day → the stone has the colour of the one with the larger
     log amount; a tie → the one finished that day, then by title.
   - **gold:** a finish (also a re-read's finish) makes that day's stone gold and lists the book;
     two finishes on one day list both; a sleep read's finish and a did-not-finish make no gold.
   - **lantern:** finishing the last out book of a 3-book series puts a lantern on that day; a
     middle book doesn't; a sleep series doesn't; a book of the series not out yet doesn't block it.
   - **bench:** 7 stone days in a row → one bench after the 7th; 14 → two; 6, a gap, 6 → none; a
     sleep-read-only day in the middle breaks the run.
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

(UX designer, before the build.)

# Test

(Tester.)

# Log

- 2026-11-28 architect: wrote the task from backlog item 1 (group b) and recorded D-0103 (what
  makes a stone, its colour, gold, lantern, bench, one path per year, derived and never saved,
  room for later marks); depends on T-0134 (#294) only for the lantern rule and the party line;
  size full, to the UX designer.
