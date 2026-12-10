---
id: T-0147
title: "Small fixes: the 3D garden's Share picture, the book panel's starting tab, the reminder's shortened titles, the garden stones' name"
description: "Four small fixes found on 28–29 November: an empty garden Share picture on the computer, Missing details not opening on Details, shortened titles running into the reminder's next sentence, and a scenery item named like the stepping-stone path."
status: Done
size: small
depends_on: []
decisions: [G-0019, G-0031, D-0002, D-0041, D-0101]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Four small fixes the team found on 28 and 29 November, all within existing screens and data.

1. **The garden Share picture on the computer is empty.** In the 3D garden (computer), Share
   gives a picture with only the title, the counts line and the footer: no garden. The flat
   garden (phone) is fine.
2. **"Missing details" can't open a book on its Details tab** (T-0129). The book panel takes
   the wanted starting tab once and then sets itself back to Reading, so it always opens on
   Reading.
3. **The reminder's shortened titles run into the next sentence.** A title cut with "…" is
   followed straight by the sentence's full stop, e.g. "…Long Title Of A…. Finish it
   tonight?". The joining should read cleanly.
4. **The scenery item "Stepping stones" clashes with the real stepping-stone path** that
   T-0135 adds. Rename the item's label to **"Garden stones"** (its message line to match).

# Done when

- **1, Share picture:** a test (or, where WebGL can't run under the test runner, a test on the
  renderer setup) shows that the 3D garden's canvas is created so it can be read after a frame
  (`preserveDrawingBuffer: true`, or a render right before the capture). On the computer, in
  the local dev server on demo data (G-0019), the 3D garden's Share picture shows the garden
  under the title and counts line; the developer attaches or describes the picture in *Test*.
- **2, starting tab:** a component test: after `openNextBookOn('details')`, the next book
  panel that opens shows the Details tab selected; a panel opened after that (or for another
  book) opens on Reading again (D-0041 otherwise unchanged).
- **3, reminder text:** `src/lib/reminder.test.ts` has a case with a title longer than 40
  characters in the "nearly done" reminder, and its body contains no `….` (a shortened title
  is not followed by a second full stop); short titles read exactly as before.
- **4, label:** `src/lib/garden/scenery.ts`'s `stones` item is named "Garden stones", with its
  line not saying "stepping stones"; the item's `id` stays `stones` so gardens already earned
  keep it (D-0002 spirit: nothing saved breaks).
- `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.

What Hanna sees: on the computer the garden picture she shares now shows her garden; tapping a
book in Missing details opens it on its Details tab; a reminder with a long title reads
"…Finish it tonight?" without a doubled stop; the scenery list says "Garden stones".

# Notes

- **Size small** (G-0031): fixes within existing screens and data, no new collection, route or
  outside service, so no UX design before the build. A UX review after is still due for what
  changes on screen (items 1, 2 and 4).
- **Everything stays local** (Hanna's instance): commit on branch `T-0147-small-fixes` in the
  worktree, no push, no pull request, no merge until she says so.
- **Item 1, where to look:** `src/lib/gardenShare.ts` `stagePicture()` draws the 3D garden's
  `<canvas>` straight into the 2D picture. `src/components/garden/GardenScene.tsx` creates the
  `<Canvas>` with `gl={{ antialias, alpha, toneMapping }}` and no `preserveDrawingBuffer`, so
  the drawing buffer is cleared after each frame and reads back blank. The creature stills
  (`src/components/creatures/stills.ts`, `shopStills.ts`) already use
  `preserveDrawingBuffer: true`. Either add it to the garden canvas, or render a frame
  (`gl.render(scene, camera)` through the R3F store) right before the capture; the developer
  picks, preferring the one that costs the phone nothing (the phone uses the flat SVG garden).
- **Item 2, where to look:** `src/components/BookPanel.tsx` lines ~438–439: `useState(() =>
  takeWantedTab() ?? 'reading')` takes the wanted tab, then
  `useEffect(() => setTab(takeWantedTab() ?? 'reading'), [book.id])` runs on mount, finds it
  already taken and sets Reading. Take the wanted tab once per opened book (and mind React
  StrictMode running the initializer twice). Caller: T-0129's Missing details
  (`openNextBookOn`).
- **Item 3, where to look:** `src/lib/reminder.ts` `shorten()` ends a cut title with "…", and
  the "nearly done" body adds `. Finish it tonight?` after it (line ~135). Other bodies that
  put `titleOf()` or `shorten()` before punctuation get the same treatment. Server side,
  `src/server/reminders.test.ts` uses the same text; keep it green.
- **Item 4:** label only; the `id` and the thresholds stay. The comments in `GardenFlat.tsx`,
  `plantModel.ts`, `nook3d.ts` and `scenery.ts` about "stepping stones over the brook" may be
  left or tidied.
- **Not in this task; fix when the local branches are combined** (they don't exist on `main`):
  - T-0141's "🪙 Bookshop" tab label wraps onto two lines between 721 and 950 px wide.
  - T-0141 leaves unused `.recent-covers` CSS behind.
  - Item 4 assumes T-0135's stepping-stone path; when T-0135 is combined, check the two names
    read as different things.
- No new decision needed: these follow D-0041, D-0101 and the T-0129 and T-0133 designs.

# Design

Nothing new to design (small). UX review after the build.

## Review (2026-11-29, against *Done when*; items 1, 2 and 4)

Looked at the developer's local Share picture (3D garden, 1280×800, demo shelf) and the built
code and tests on the local commit; no dev server run.

- **1, Share picture: matches.** The picture has the title "2026 garden", the counts line
  "8 plants · 0 in bloom", then the garden filling the space between them and the footer
  "Hanna's Reading List": lawn, hedge along the back, the bed with eight trees in two rows,
  framed with even margins like the flat garden's picture. Nothing is cut off, and the
  title and counts line read as before. The garden sits in the middle and stays upright.
- **2, Details tab: matches.** The panel reads the wanted tab when it opens and takes it once,
  so a book opened from Missing details shows Details selected. The next panel, or another book
  in the same panel, opens on Reading again (D-0041 otherwise unchanged). The four component
  tests cover this, including StrictMode. Nothing else on the panel changes.
- **4, Garden stones: matches.** The scenery item is labelled "Garden stones", with the line
  "Round garden stones have been laid in the grass." This is plain, in the app's wording, and
  doesn't say "stepping". The id `stones` is kept, so gardens already earned keep it.
  "Stepping stones" is left only in code comments, which users never see.
- **Differences:** none to fix. Already noted for the combine step: once T-0135's
  stepping-stone path is in, check that "Garden stones" and the path still read as two
  different things.

Verdict: matches; on to the tester.

# Test

- **1, Share picture (developer, local dev server on port 3487, no `POCKETBASE_URL`, demo shelf of
  8 finished books seeded in localStorage, Chromium 1280×800 via Playwright with SwiftShader):**
  Share on the 3D garden (download path) gave a 1080×1108 picture with "2026 garden", "8 plants ·
  0 in bloom", the 3D garden under it (green lawn, the hedge along the back, the brown bed with
  eight trees) and the footer. Before the fix that space was empty. Unit test:
  `src/components/garden/GardenScene.gl.test.ts` checks `GARDEN_GL.preserveDrawingBuffer === true`.
- **2, starting tab:** `src/components/BookPanel.wantedTab.test.tsx`, 4 tests: Details after
  `openNextBookOn('details')`, Reading for the next panel; the same under StrictMode; Reading for
  another book in the same panel; a wanted tab set while a panel is open goes to the next book.
  Three of the four fail on the old code (checked).
- **3, reminder:** `src/lib/reminder.test.ts` new case (44-character title): body is
  "38 pages left in The Long Title Of A Book That Goes On… Finish it tonight?", no `….`. The
  T-0133 long-title case expected the doubled stop and now expects "…of a… Finish it tonight?".
  Short titles unchanged ("38 pages left in The Hobbit. Finish it tonight?").
- **4, label:** `src/lib/garden/scenery.test.ts`: `stones` is named "Garden stones", its line has
  no "stepping"; id `stones` and the 25-day threshold unchanged.

## Tester (2026-11-29, local commit eba0599 in the worktree; no pull request, so no CI run to read)

- `CI=true pnpm install --frozen-lockfile`: `Done in 6.4s using pnpm v10.34.9`.
- New and affected tests, run twice (`pnpm exec vitest run` on `BookPanel.wantedTab.test.tsx`,
  `GardenScene.gl.test.ts`, `reminder.test.ts`, `scenery.test.ts`, `server/reminders.test.ts`,
  `src/components/BookPanel*`, `MissingDetails*`, `gardenShare*`): both runs
  `Test Files 11 passed (11)`, `Tests 93 passed (93)`.
- `pnpm test`, twice: `Test Files 237 passed | 2 skipped (239)`,
  `Tests 2949 passed | 22 skipped (2971)`.
- `pnpm run build`: `✓ built in 1.63s` (`src/routeTree.gen.ts` restored afterwards).
- `pnpm exec harness check`: `✓ tasks: 100 tasks, index in step`, `✓ decisions: 94 records, index
  complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.
- **Tried:**
  - Share picture: `preserveDrawingBuffer: true` sits only in `GARDEN_GL` on the 3D garden's
    `<Canvas>`; `GardenPage` draws `GardenFlat` (SVG, no WebGL) when flat, as on the phone, and
    `GardenCard` only uses `GardenFlat`, so the phone pays nothing. `stagePicture()` reads that
    canvas. No dev server run: the developer's local picture and the UX review cover the visual.
  - Starting tab: StrictMode covered (the initializer reads without taking; the effect takes once,
    guarded by a ref); the next panel, another book in the same panel, and a wanted tab set while a
    panel is open all behave. The reminder link still calls `openNextBookOn('reading')`, and
    `BookPanel` is keyed by `selected.id`, so each book mounts afresh.
  - Reminder endings (throwaway probe, not committed): "Where Is It?", "Run!", "Ellipsis…" and
    "Mr. Smith Goes On." get no extra stop; "It" and a 40-character title get ". Finish it
    tonight?" as before; a 500-character title and a cut title ending in "Tell?" give "…" then
    " Finish it tonight?". Only the "nearly done" body puts a title before punctuation; the streak
    and series bodies follow the title with words. An empty title gives "left in . Finish it
    tonight?", the same as before this change (not in scope).
  - Garden stones: label "Garden stones", line without "stepping", id `stones` kept; "stepping
    stones" remains only in code comments.
- **Verdict: passed.** Stays *Doing* until Hanna says it may go up (local only).

# Log

- 2026-11-29 architect: four small fixes found on 28–29 Nov written up with their causes
  (unreadable 3D garden canvas, starting tab taken twice, "…." in the reminder, the scenery
  name); no new decision; items that live only on T-0135/T-0141 noted for the combine step;
  size small.
- 2026-11-29 developer: built the four fixes. 1: the 3D garden's renderer keeps its last frame
  (`GARDEN_GL` with `preserveDrawingBuffer: true` in `GardenScene.tsx`; computer only, the phone
  draws the flat garden). 2: `BookPanel` reads the wanted tab on mount and takes it once per
  opened book (StrictMode-safe). 3: `endSentence()` in `reminder.ts` adds no full stop after "…",
  "?" or "!". 4: scenery `stones` renamed "Garden stones", line "Round garden stones have been
  laid in the grass."; id kept. Check: affected tests 25 files / 295 passed; `pnpm test` 237
  files passed, 2 skipped (2949 tests passed, 22 skipped); `tsc --noEmit` clean; `pnpm run
  build` built; `harness check` all ✓; local Share picture shows the garden (see *Test*).
  Remaining: UX review (items 1, 2, 4), tester, and Hanna's say-so before any push.
- 2026-11-29 ux-designer: reviewed: matches (garden shows in the 3D Share picture; Missing
  details opens on Details, then Reading again; "Garden stones" with its own line). Remaining:
  tester, and Hanna's say-so before any push.
- 2026-11-29 tester: passed (task check, new/affected tests twice, `pnpm test` twice, build and
  `harness check` green; Share path, starting tab under StrictMode, reminder endings and the
  `stones` id tried). Remaining: Hanna's say-so before any push, then CI on the pull request.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
