---
id: T-0151
title: "Darts part 2: the dartboard challenge, the wall board and trophy cabinet, earned flights, around the clock, Shanghai, a darts challenge pack, darts sayings, the darts look and Arrange by darts"
description: "A yearly dartboard of reading goals with single, double, treble and bull; a wall dartboard and trophy cabinet in the book room; flights and barrels earned only; around the clock and a daily Shanghai; darts-named challenges; darts sayings; the darts look (flight bookmarks, dartboard medals, trophies in the nooks) with its switch and December rule; Arrange by darts."
status: Done
size: full
depends_on: [T-0150]
decisions: [D-0116, D-0117, D-0119, D-0045, D-0013, D-0027, D-0002, G-0019, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Darts part 2 of 3 (backlog item 8 and Hanna's newer answers; D-0116, D-0117, D-0119). Builds on
part 1's darts core (T-0150).

1. **Dartboard challenge:** one board per year; the 20 numbers are reading goals, each with a
   single / double / treble version (easy / harder / hardest, e.g. 1 / 2 / 3 books from her
   pile), the outer bull (25) and bull (50) big goals (e.g. finishing a series). A segment
   scores its number times the hardest ring she reached; bull 25 or 50; she aims for the
   highest total. Ready-made goals from a pool, swappable like the bingo card
   (`src/lib/bingoSwap.ts`); swaps saved in `b` (D-0117). Progress is worked out from her books
   in that year (sleep reads never count). On the Darts tab's board slot.
2. **Book room:** a wall dartboard that mirrors the board (tap opens the Darts tab's board), and a
   trophy cabinet beside it (her match trophies, a shape per tournament once part 3 adds
   tournaments, The Bookworm's shelf; tap a trophy for its details). Phone rules (D-0045).
3. **Flights and barrels, earned only** (D-0116 §10): the pastel rainbow set from the start; a
   new flight design every 5 legs won; a match-winner barrel; a 180 flight; a nine-darter gold
   barrel; tournament-winner flights (part 3 fills the tournament ones). Chosen in the Darts
   settings (`f`); worked out, never saved as owned.
4. **Around the clock:** each finished book (not a sleep read, from the kick-off day) moves her
   one number 1 → 20 → bull; a book of 400+ pages counts double (two numbers); the bull needs a
   series book. Then round again.
5. **Shanghai (daily):** single = a third of her usual reading day, double = her usual day,
   treble = twice it (D-0116 §2); reaching treble is a Shanghai. The day's number (1–20) is for
   show, from the date. Adds "· Shanghai 14" to the dashboard darts line.
6. **Darts challenge pack** on the Challenges page: ready-made darts challenges worked out from
   her books (nothing saved), each done once per year with its date: **Double Top** (finish 2
   books in one weekend, Saturday–Sunday), **Robin Hood** (finish two books on the same day),
   **Madhouse** (the dreaded double 1: finish a book on a day she read 2 pages or fewer of it),
   **Bed and Breakfast** (read exactly 26 pages in a day), **Big Fish** (a 170+ page checkout),
   **Maximum** (a 180 day). Sleep reads never count. No coins (darts rewards stay in darts).
7. **Darts sayings** while the darts look is on (D-0119 §4).
8. **The darts look** (D-0119 §1–§3): flight bookmarks in her flights, dartboard medals,
   trophies in the book nooks (one per nook on a stand with its name, under the group's sign, a
   small dartboard in spare spots); one switch in 🎨 (`l`); the full `dartsLookOn` rule
   including December (Christmas look on: only on darts days, from 14:00). Tournament auto-on
   is part 3's, through the same function.
9. **Arrange by darts:** a new "Arrange by" option. Groups, a book in the first that fits:
   **Bullseye finishers** (won a leg on a series finish), **Checkout books** (won a leg),
   **Book of the match**, **180 books** (most pages on a 180 day), **Tournament books** (read
   in a tournament window; empty until part 3), **In a game** (scored darts pages),
   **Not in a game yet**.

# Done when

1. `pnpm test` passes, with new tests in `src/lib/darts/*.test.ts` proving at least: board
   scoring (a treble 20 = 60, bull 50, a segment scores only its hardest ring), a swap keeps
   the year's board and round-trips through `b`; flights earned at 5 / 10 legs, from a 180 and
   a nine-darter, the pastel rainbow with nothing earned; around the clock (400+ pages moves 2,
   the bull only with a series book, sleep reads don't move); Shanghai thresholds at ⅓, 1 and 2
   × usual day; each challenge-pack rule including a sleep read not counting; `dartsLookOn`
   (switch, December darts day before and after 14:00, December day without darts, Christmas
   look off); every Arrange by darts group and its order.
2. `pnpm run build` and `pnpm exec harness check` pass; the den/room budget tests still pass.
3. The UX designer's review after the build confirms, on the local app with demo data at phone
   and computer widths: the board and swapping a goal; the wall board and trophy cabinet in the
   room (taps open them); flights to choose; around the clock and Shanghai on the Darts tab and
   the Shanghai number in the dashboard line; the challenge pack on the Challenges page; the
   darts look on with the switch (flight bookmarks, dartboard medals, nook trophies) and its
   sayings; Arrange by darts.
4. (UX) For a user, at 360 px and 1280 px wide, with the words in *Design*: a tap on a board
   segment opens its goal sheet with three rows and "Scores now"; "Swap this goal" is there only
   for this year's segments with no ring reached, and a swap changes the segment and survives a
   reload; every segment is reachable with Tab in clockwise order from 20, with a visible focus
   ring and a label like "20: treble, scores 60"; the dashboard line reads "· Shanghai 14" (✓
   once hit) and wraps without cutting a word; a tap on the wall board lands on the Dartboard
   card; the 🎨 panel has exactly one new checkbox, "Darts look"; the Challenges page's "🎯
   Darts" card lists the six challenges with their dates and adds no coins; "Darts" in Arrange
   by hides empty groups; nothing opens by itself, nothing plays a sound, and with reduced
   motion nothing pulses.

# Notes

- **Depends on T-0150's core commit** (the shared module plan in T-0150 *Notes*). Start in
  parallel on files part 1 does not own: `src/lib/darts/board.ts`, `aroundTheClock.ts`,
  `shanghai.ts`, `pack.ts`, `sayings.ts`, `rewards.ts` (flights and barrels), `arrange.ts`,
  the full `look.ts` (replacing part 1's stub), and `src/components/darts/Board*.tsx`,
  `TrophyCabinet.tsx`, the room pieces. Merge branch `T-0150-darts-501` locally once its core
  commit is in, then wire into `DartsPage.tsx`'s board slot, `DartsLine.tsx` and `extras.ts`.
- `dartsLookOn` needs "is Christmas on" from T-0146 (local branch `T-0146-christmas`, D-0113):
  merge it before the December part, or take the seasonal switch as a parameter and wire it
  when T-0146 is in. Darts days come from `d` (empty until part 3).
- Existing code: `bingo.ts` / `bingoSwap.ts` (swappable goals), `ReadyChallenges.tsx`,
  `ChallengesPage.tsx`, `BookNook.tsx` / `nook3d.ts` (nooks), `medals.ts` and `BookMesh.tsx`
  (spine medal, bookmark), `RoomPanel.tsx` / `Decorations.tsx` (room), `ArrangeGrid.tsx` /
  `shelfLayout.ts` (Arrange by), `trophies.ts`.
- Never recolour book spines (D-0027).

# Design

UX design, 29 November 2026. Fits part 1's Darts tab (T-0150 *Notes*: one slot per section);
every piece below is a self-contained card, so it works whatever part 1's layout becomes.

**Throughout.** Pastel, with lilac (her favourite) leading: board faces alternate lilac and
cream (never black and white), doubles mint, trebles pink, the bull mint and pink. Few words;
text at least 14 px (12 px only for board numbers). Cards are `dash-card` sections with an
`h2` and `aria-labelledby`, like Ready challenges. Nothing opens by itself and nothing asks
(D-0013): every sheet opens on a tap and closes with ✕, Esc or a tap outside. Text only, no
sound; with reduced motion nothing pulses or flies. Never recolour a book spine (D-0027).

## 1. Darts tab, board slot: three cards

Order: **Dartboard**, **Around the clock**, **Shanghai**. Computer: Dartboard full width, the
other two side by side under it. Phone: one column.

### Dartboard

- Heading **"Dartboard 2026"**, right of it **"Score 187"**. Under it one muted line: "Hit a
  goal to score its number. Treble scores 3 ×."
- A round board (at most 360 px; on a phone the card's width, at least 280 px), real number
  order with 20 at the top. Each segment: single area, treble ring, double ring. Not reached:
  pale. A reached ring fills in its colour (lower rings fill too when a harder one is reached);
  a treble gets a tiny dart in her flights. Bull: outer ring 25, centre 50.
- Under the board: "8 of 21 hit". ‹ › arrows ("Previous year" / "Next year", as on the calendar
  page) only for years from the kick-off year; a past board is read-only.
- **Tap a segment** → its goal sheet (bottom sheet on a phone, a panel beside the board on a
  computer):
  - Heading the number, e.g. **"20"**, then three rows:
    "Single · 20 — Finish 1 book from your pile — ✓ 12 Mar",
    "Double · 40 — Finish 2 books from your pile — 1 of 2",
    "Treble · 60 — Finish 3 books from your pile — 1 of 3".
  - "Scores now: 20".
  - **"Swap this goal"**: only on this year's board and only while no ring of it is reached (as
    on the bingo card). It shows three goals from the pool as buttons with their three versions
    ("Books set abroad · 1 / 2 / 3"); a tap swaps the whole segment and closes; "Keep this one"
    closes. A swapped segment's sheet says "Swapped" under the heading.
  - The **bull's sheet**: "Outer bull · 25" and "Bull · 50" with their big goals (e.g. "Finish
    a series"), "Scores now: 25"; one swap swaps both.
- **Empty** (new year, nothing hit): all pale, "Score 0", line "Your 2027 board is ready."
- **Loading:** the card waits for her books (no flash of "Score 0"). **Offline:** works; a swap
  saves with her challenges like any other edit.
- **Long text:** the board shows numbers only; goal texts wrap in the sheet.
- **Keyboard / screen reader:** every segment and the bull is a button, in clockwise order from
  20, with a visible lilac focus ring, labelled like "20: treble, scores 60", "5: not hit yet",
  "Bull: outer bull, scores 25". Focus moves into the sheet and back to the segment on close.

### Around the clock

- Heading **"Around the clock"**: a small ring of 1–20 (board positions) with the bull in the
  middle. Hit: filled lilac. Next: outlined, gently pulsing.
- **"Next: 7 · Round 2"**; at the bull "Next: Bull · a series book". Muted: "Each book moves you
  one. 400+ pages: two. The bull needs a series book."
- After the bull, for that day: "Round the clock! Round 3 begins."
- **Empty:** "Next: 1 · Round 1". **Screen reader:** the ring is one image labelled "Round 2: 1
  to 6 hit, next 7".

### Shanghai

- Heading **"Shanghai"**, right of it **"Today: 14"**.
- Three pills: **"Single 8"**, **"Double 25"**, **"Treble 50"** (pages), each ✓ once reached;
  under them "18 pages today". At treble the card says **"Shanghai!"**, pink on lilac.
- Muted: "Shanghais this year: 4".
- **Dashboard:** part 1's darts line gets **" · Shanghai 14"**, " · Shanghai 14 ✓" once hit. On
  a narrow phone the line wraps to two lines and never cuts a word.
- **Screen reader:** each pill reads like "Single, 8 pages, reached".

## 2. Book room: wall dartboard and trophy cabinet

- Shown from the kick-off day. The **wall board** hangs in a free wall spot beside the shelf and
  mirrors this year's board (reached rings in colour, a tiny dart per treble). Tap → the Darts
  tab, scrolled to the Dartboard card, focus on its heading. Computer hover title: "Dartboard
  2026 · 187".
- The **trophy cabinet** stands beside it: glass front, in her chosen wood. Top shelf: her match
  trophies (a cup with the book of the match's cover on its front); middle: tournament shapes
  (empty until part 3); bottom: The Bookworm's trophies, a tiny worm on the shelf edge. At most
  6 per shelf on view, then a small "+4" plate.
- Tap a trophy → the room's small details card: "Match 3 · won 3–1 · 12 Oct – 2 Nov", "Book of
  the match: <title>" with its cover, button "Open the Darts tab". Tap an empty cabinet: "No
  trophies yet. Beat The Bookworm!" (with her opponent's name).
- **Phone (D-0045):** smaller, no extra lights, at most 3 per shelf on view.
- **Keyboard / screen reader:** the room adds no new stops; the same board and trophies are on
  the Darts tab.

## 3. Flights and barrels (part 1's Darts settings corner)

- Row **"Flights"**: round 44 px swatches showing the flight in its colours, a radio group. A
  tap on an earned one chooses it at once (lilac ring) and saves. After the earned ones, only
  the next 2 not yet earned, faint, with their hint: "5 more legs won", "Read a 180".
- Names: **Pastel rainbow** (from the start), then a new design every 5 legs won (Lilac swirl,
  Mint stripes, Peach hearts, Sky stars, …), **Maximum** (a 180), tournament winners (part 3).
- Row **"Barrels"**: earned barrels only, for show (Match winner, Nine-darter gold); the darts
  use the best one earned. A three-dart preview above both rows shows her darts as they are.
- A newly earned flight has a small "New" dot until the settings corner is opened on that
  device.
- **Screen reader:** "Mint stripes, chosen", "Not earned yet: 5 more legs won".

## 4. Darts challenge pack (Challenges page)

- A card **"🎯 Darts"** after the ready challenges, from the kick-off day, following the page's
  year. Under the heading: "2 of 6 this year". Not counted in the page's challenge totals; no
  coins.
- Six rows: name in bold, one rule line, then "✓ 14 Mar" or an empty circle:
  - **Double Top**: Finish 2 books in one weekend
  - **Robin Hood**: Finish 2 books on the same day
  - **Madhouse**: Finish a book on a day you read 2 pages or fewer of it
  - **Bed and Breakfast**: Read exactly 26 pages in a day
  - **Big Fish**: Win a leg with a book of 170+ pages
  - **Maximum**: Read 3 × your usual day
- Done rows get a soft lilac tint. **Screen reader:** a list; "Robin Hood, done 14 March" /
  "Robin Hood, not yet".

## 5. The darts look and its one switch

- **Switch:** in 🎨 "Make the room yours", a row **"Darts"** under "Books" with one checkbox
  **"Darts look"** (same style as "Detailed books"); saved with her darts settings, so the same
  on every device. A muted line under it only when it applies: "December: darts days from
  14:00" (Christmas look on, in December); part 3 adds "On during tournaments".
- **Flight bookmark:** a reading book's paperclip becomes a small flight in her chosen flights,
  at her page; part 1's checkout text stays on it.
- **Dartboard medal:** a finished book's spine medal becomes a tiny board: outer ring read once,
  inner ring twice, bullseye 3 times or more.
- **Nook trophies:** one per nook on a little stand with a name plate ("Match 1", "Big fish"),
  under the group's sign, newest first; a small dartboard in the spots left over. Phone rules
  (D-0045).
- **Sayings** (only while the look is on), replacing existing short texts in the same places:
  "Game on!" when she starts a book; "Check out!" on a reading book with 170 pages or fewer left
  ("32 left · Check out!"); "Good darts!" after logging pages. Where a place has no text today,
  nothing new is added.

## 6. Arrange by darts

- A new **"Darts"** option in "Arrange by" (after "Spice"), from the kick-off day.
- Group signs in this order, empty groups hidden: **Bullseye finishers**, **Checkout books**,
  **Book of the match**, **180 books**, **Tournament books**, **In a game**, **Not in a game
  yet**. Same signs and phone layout as the other Arrange by options.

## Review

UX review after the build, 29 November 2026. I ran the local app on a spare port with no
`POCKETBASE_URL`, using demo books only in the browser (28 finished books from September, two
being read, 12 on the pile). I did the kick-off through the walk-on (3 steps, then "Game on! 🎯"
saved the kick-off day). For a fuller picture I then moved the kick-off day back to 1 October,
and looked at 1280, 390 and 360 px wide. No match had been won yet, so the cabinet held no
trophies (see the last point).

**Matches the design**

- **Dartboard card:** "Dartboard 2026" with "Score 369", the muted line, lilac and cream faces,
  mint doubles, pink trebles, tiny darts on trebles, "13 of 21 hit", ‹ › greyed out outside the
  kick-off year. A tap on 20 opens its sheet with three rows ("Single · 20 — … — ✓ 1 Sept" …) and
  "Scores now: 60". It closes with ✕, Esc or a tap outside, and focus goes back to the segment.
  "Swap this goal" shows only on segments with no ring reached (none on 8 or the reached bull).
  Picking "Science fiction · 1 / 2 / 3" on 13 swapped the whole segment, the sheet then said
  "Swapped", and that was still there after a reload (`b` = `000000000000o00000000`). The bull's
  sheet has "Outer bull · 25" and "Bull · 50".
- **Keyboard:** Tab runs 20 → 1 → 18 → … → 5 → Bull, clockwise. The labels read "20: treble,
  scores 60", "13: not hit yet", "8: double, scores 16", "Bull: bull, scores 50". The lilac
  focus ring shows.
- **Around the clock:** a ring of 1–20 with the bull in the middle, "Next: Bull · a series book",
  the muted rule line, one image labelled "Round 1: 1 to 20 hit, next the bull". The next spot
  stops pulsing with reduced motion.
- **Shanghai:** "Today: 14", the pills "Single 47 ✓ / Double 142 / Treble 284", "82 pages today",
  "Shanghais this year: 2". The pills read "Single, 47 pages, reached". The dashboard line reads
  "🎯 113 left · The Bookworm 56 · Shanghai 14" at 1280 and 390.
- **Flights and barrels:** a three-dart preview, then "Flights" as radios (Pastel rainbow chosen,
  Maximum earned), then the next two faint with "2 more legs won" and "7 more legs won". Barrels:
  "Standard" and "Nine-darter gold". There is one Flights row (part 1's static row is gone).
- **Challenges page:** "🎯 Darts" after the ready challenges, "4 of 6 this year", six rows with
  the exact rule lines and "✓ 22 Nov" or ○. Screen reader: "Robin Hood, done 10 November" /
  "Madhouse, not yet". No coins. Fine at 390 too.
- **🎨:** exactly one new row, "Darts", with one checkbox, "Darts look", under "Books" (14
  checkboxes in all, the rest unchanged). Ticking it saved `l: 1`. With the look on: flights as
  bookmarks on both reading books (with "D16" on one), tiny dartboard medals on finished
  spines, "288 of 320 pages · 32 left · Check out!" in Reading today.
- **Arrange by → Darts** (after "Spice"): nooks "Bullseye finishers", "Checkout books", "180
  books", "In a game", "Not in a game yet". The empty groups ("Book of the match", "Tournament
  books") are hidden. Each nook has a trophy on a stand with a name plate, or a small dartboard
  in the spare spots.
- **Room at 1280:** the wall board hangs right of the case. Hovering shows "Dartboard 2026 · 369".
  A tap opens the Darts tab with focus on "Dartboard 2026". A tap on the empty cabinet opens
  "Trophy cabinet · No trophies yet. Beat The Bookworm! · Open the Darts tab".
- Nothing opened by itself and nothing played a sound.

**Must be fixed before the task can pass**

1. **Phone: the goal sheet sits under the bottom bar.** At 360 and 390 the bottom sheet's lower
   part (the Treble row's "0 of 3", "Swap this goal", and the last swap choices) is under the
   page bar (Shelf / Dashboard / … / More). The 📖 quick-update button covers "0 of 3" and the
   third choice. A tap on "Swap this goal" lands on the bar, so a goal can't be swapped on a
   phone. Fix: the sheet ends above the bottom bar (its height plus the safe area) and above the
   📖 button, keeps its 85vh limit, and scrolls inside.
2. **Computer: the swap choices overflow the side panel.** The Dartboard card fills only the left
   column of part 1's two-column grid, so the panel beside the board is about 140 px wide. The
   swap choices (bingo-card round buttons) wrap into three lines and the second one is cut off at
   the panel's right edge. Fix: as designed, the Dartboard card spans the full width on a computer
   (Around the clock and Shanghai side by side under it), and inside the goal sheet the swap
   choices are one full-width button per row.
3. **360 px: the dashboard line cuts a word.** It reads "🎯 113 left · The Bookw… 56 · Shanghai
   14". Done when 4 says it wraps and never cuts a word. Fix: once the line has a part 2 bit,
   let it wrap onto a second line (normal white-space, wrapping between the " · " bits, each bit
   kept whole) instead of cutting the opponent's name. Part 1's one-line "…" rule is only for
   the line without extra bits.
4. **The trophy cabinet isn't in her wood.** It shows as a plain cream block next to the walnut
   bookcase. `BookshelfScene.tsx` passes `WOODS[room.wood]`, which is the wood's *label*
   ("Walnut"), not a colour, so the material falls back to white. Fix: pass the wood's colour
   (or the bookcase's wood texture), so the glass-fronted cabinet matches the case.

**Differences that may stay (my judgement on the developer's simplifications)**

- "Game on!" and "Good darts!" are not shown: right. Design §5 adds no text where there was none.
- The cabinet has no "+4" plate and no worm on the bottom shelf yet. It may stay for now,
  because the Darts tab lists every trophy. It is a follow-up, not a blocker.
- **The room pieces on an upright phone:** the wall board and cabinet stand right of the case and
  can't be seen in portrait, even zoomed out. What should happen: on an upright phone they are
  not drawn at all, like the reading corner (`corner={!portrait}`), so the phone spends nothing
  on pieces nobody can see. The Dartboard card on the Darts tab is the way in, as §2 already
  says ("the room adds no new stops"). On a phone held sideways and on a computer they show as
  now. This is recommended, not blocking (the budget tests pass).
- The goal sheet as a bottom sheet on a phone and a panel on a computer is as designed (fix 1 and
  fix 2 aside).
- Small, not blocking: the Around the clock numbers are drawn at about 7 px, under the 12 px
  floor. The ring could be larger, or the numbers left to the screen-reader label. The done-row
  tint on the 🎯 Darts card is grey-brown rather than soft lilac.
- Not checked in the browser: a trophy's details card and nook trophies named "Match 1" (no match
  won in the demo data), and the December note (it is November). Unit tests cover both.
- For the architect, from part 1, not this task: the walk-on said "Match 1 · Set 3 · Leg 12" over
  "Leg 3. Hanna to throw first."

**Verdict:** back to the developer for fixes 1–4. Then I check the phone sheet, the 1280 board
layout, the 360 dashboard line and the cabinet colour again.

**Second look, 29 November 2026 (after the developer's fixes):** all four fixes match.
(1) At 360 and 390 the goal sheet ends above the page bar and the 📖 button. "Swap this goal", all
three choices and "Keep this one" are in view and take a real tap; picking "Science fiction" on 12
swapped it ("Swapped"). (2) At 1280 the Dartboard card is full width, the goal panel sits beside
the board with one full-width button per swap choice, and Around the clock and Shanghai are side by
side under it. (3) At 360 the dashboard line wraps whole: "🎯 113 left · The Bookworm 142" then
"· Shanghai 14", with no word cut. (4) The cabinet is walnut, matching the bookcase. The bigger
Around the clock numbers can be read now. **Verdict:** passes UX; on to the tester.

# Test

Tester, 29 November 2026, in a separate local worktree on `T-0151-darts-board` at 92b5f24 (part 1
merged in). Everything is local, per Hanna's standing rule: there is no pull request and no CI run
to read, so the CI step is replaced by running the full suite locally.

**Install from clean:** `CI=true pnpm install --frozen-lockfile` → `Done in 2.9s using pnpm
v10.34.9` (without `CI=true` pnpm refused to purge the modules folder without a terminal).

**Done when 1 and 2, exactly as written:**

- Darts tests twice, `pnpm exec vitest run src/lib/darts src/components/darts`: run 1 `Test Files
  11 passed (11)`, `Tests 90 passed (90)`; run 2 the same. A third run with `--sequence.shuffle`
  (with `DartsPage` tests) gave `Test Files 12 passed (12)`, `Tests 116 passed (116)`. No retries.
- `pnpm test` (run twice): `Test Files 251 passed | 2 skipped (253)`, `Tests 3109 passed | 22
  skipped (3131)`.
- `pnpm run build`: `✓ built in 1.17s`. The build rewrote `src/routeTree.gen.ts`, which I put back
  (`git checkout`).
- `pnpm exec harness check`: `✓ tasks: 104 tasks, index in step`, `✓ decisions: 100 records, index
  complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.
- Den, garden and room budget tests (`denBudget`, `gardenBudget`, `models`) with the server and
  shelf-merge tests: `Test Files 5 passed | 2 skipped (7)`, `Tests 139 passed | 22 skipped (161)`.
- Done when 3 and 4 (at 360 and 1280 px) are the UX designer's, in *Review* above: passed on the
  second look. I didn't run the dev server again.

**Protected files:** `git diff main...HEAD` shows no change to `src/server/shelf.ts`,
`src/lib/shelfMerge.ts` or `deploy/`. `src/lib/sortKeys.ts` only gains `'darts'` at the end of
`SORT_KEYS`. `shelf.ts` checks a saved arrangement with `isSortKey`, so all twelve older keys still
load and an unknown key still becomes `null`. (`src/server/reminders.ts` shows in the diff only
because this worktree's local `main` is older; that change is T-0133's, already merged.)

**Trying to break it:** I wrote 26 throwaway pure tests (`src/lib/darts/zz-tester.test.ts`): `Tests
26 passed (26)`. I deleted the file afterwards, so nothing of mine ships. They covered:
- Board scoring: 20 scores 20 / 40 / 60, a segment with no ring scores 0 (the bull too), 20 board
  numbers each used once. An empty shelf in 2027 gives score 0, 0 hit and the labels "5: not hit
  yet" / "Bull: not hit yet". Sleep reads score 0 (the same books score treble when they aren't
  sleep reads). Finishes from the year before and finishes after `upTo` don't count.
- Swaps: the three offers are never goals already on the board. A swap leaves the 2025 board
  alone, keeps 21 characters and survives a JSON round trip. Swapping twice in a row keeps the
  last pick, and swapping back to the ready-made goal removes the year from `b`. A bull swap marks
  the bull "Swapped". Garbage in `b` falls back to goals that exist. The UI shows "Swap this goal"
  only when `year === thisYear && seg.reached === 0` (`Board.tsx`), and `Board.test.tsx` covers it.
- Around the clock: nothing read gives "Next 1, Round 1". 400 pages moves 2, 399 moves 1. At 20 a
  900-page standalone doesn't take the bull, and a 100-page series book does (Round 2, completed on
  that day). A 400+ book at 19 stops at 20 unless it is a series book. `clockFinishes` drops sleep
  reads and finishes before the kick-off day, and a standalone (series key `''`) is not a series
  book.
- Shanghai: with a usual day of 75, the targets are 25 / 75 / 150. 149 pages is a double and 150 is
  treble = Shanghai. The day's number is always 1–20 and the same for the same date. Shanghais in
  a year count only from the kick-off day and stop at the year's edge. With no reading history the
  usual day falls back to 30 (`USUAL_NONE`), never 0.
- Challenge pack: with nothing read, all six are open.
  - Double Top: Saturday plus Sunday counts. Sunday plus the next Saturday doesn't, and neither
    does Friday plus Saturday.
  - Robin Hood: two finishes on one day count. It doesn't count when one of them is a sleep read,
    before the kick-off day, or after today.
  - Bed and Breakfast: 26 pages counts, 27 doesn't.
  - Maximum: 90 pages on a usual day of 30 counts, 89 doesn't.
  - Big Fish: 170 pages counts, 169 doesn't, and a checkout from last year doesn't.
  - Madhouse: 1.5 pages on the finishing day counts, 150 pages doesn't, and a sleep read doesn't.
- Rewards: with nothing earned, only the pastel rainbow and the standard barrel, and the hints "5
  more legs won" and "10 more legs won". 4 legs earn nothing, 5 earn one flight and 10 earn two. A
  180 earns Maximum, and a match and a nine-darter earn both barrels. A flight id typed into `f`
  that she hasn't earned ('maximum', a tournament flight, nonsense) falls back to the rainbow.
  Flights have no price. No darts code mentions coins, and the bookshop and coin code never reads
  darts. The 🎯 Darts card isn't in the page's totals.
- `dartsLookOn`: the switch alone; tournament auto-on with the switch off. In December with
  Christmas on: a darts day at 13:59 is off even with the switch on, and from 14:00 it is on with
  the switch off. A December day without darts is off even with the switch on. With Christmas off,
  December follows the switch. `lookNote` shows only in December with Christmas on. Medal rings:
  0 and 1 reads give the outer ring, 2 the inner ring, 3 or more the bull. "Check out!" shows at
  170 pages left, not at 171, 0 or no page count, and never with the look off.
- Arrange by darts: a book goes in the first group that fits, in the order Bullseye → … → Not in a
  game yet (index 0–6). With no shelf info every book is "Not in a game yet". A 180 book is the one
  with the most pages that day, and a day with no pages gives no 180 book.

**Not done:** the December note in the browser (it is November; unit tests cover it). Christmas
is passed as `christmasOn = false` until T-0146 is merged.

**Verdict:** passed. Nothing failed.

# Log

- 2026-11-29 architect: darts part 2 written (board, room pieces, earned flights, around the clock, Shanghai, challenge pack, sayings, darts look with December rule, Arrange by darts groups decided); builds on T-0150's core; size full.
- 2026-11-29 ux-designer: designed (board, around the clock and Shanghai cards in part 1's board slot; wall board and trophy cabinet; flights and barrels in the settings corner; challenge pack card; darts look switch and sayings; Arrange by darts).
- 2026-11-29 developer: built locally on branch `T-0151-darts-board` (no push, no pull request, per Hanna's standing rule), with T-0150 merged in. Engine in `src/lib/darts/`: `board.ts` (28 segment goals and 5 bull goals, scoring, swaps in `b`), `aroundTheClock.ts`, `shanghai.ts`, `pack.ts`, `rewards.ts` (flights and barrels, earned only), `sayings.ts`, `arrange.ts`, the full `look.ts` (`dartsLookOn`: December with Christmas on only on darts days from 14:00, else tournament, else the switch) and `part2.ts` (record, checkouts, shelf groups and trophies from the 501 timeline). UI: Dartboard card with its goal sheet and swap, Around the clock and Shanghai cards (board slot), flights and barrels (settings slot; part 1's static Flights row removed so there is one), "· Shanghai 14" in the darts line, the 🎯 Darts card after the Challenges page's grid, the "Darts look" checkbox in 🎨, the wall board and trophy cabinet with a trophy card, flight bookmarks, dartboard medals and nook trophies, "32 left · Check out!" in Reading today and the quick update, and "Darts" in Arrange by (from the kick-off; `darts` added to the sort keys, which `src/server/shelf.ts` accepts through `isSortKey` without a change to that file). Christmas is a parameter (`christmasOn = false` in `index.tsx`) until T-0146 is merged. Checks: `pnpm test` 251 files passed, 2 skipped; 3106 tests passed, 22 skipped (darts tests: 78 in `src/lib/darts`, 9 in `src/components/darts`); `pnpm run build` ✓ built; `pnpm exec harness check` all ✓ (tasks, decisions, engineers, generated files); den and garden budget tests pass. Notes for the architect and UX: "Game on!" and "Good darts!" have no existing text to replace, so they aren't shown (Design §5: no new text where there was none); the cabinet has no "+4" plate or worm yet, and only shows 6 (3 on a phone) per shelf; the room pieces stand to the right of the case, so on an upright phone they may be out of view; the goal sheet is a bottom sheet on a phone and a panel beside the board on a computer. Dev server not run (UX review on the local app comes next).
- 2026-11-29 ux-designer: reviewed: changes needed (phone goal sheet under the bottom bar so swap can't be tapped; swap choices overflow the side panel at 1280 because the Dartboard card isn't full width; dashboard line cuts "The Bookw…" at 360; trophy cabinet gets the wood's label instead of its colour). Everything else matches; simplifications judged in *Review*.
- 2026-11-29 developer: send-back fixed after merging T-0150's fixes (merge clean; `styles.css` checked, braces balanced, both darts sections whole). (1) The phone goal sheet ends above the page bar and its safe area plus the 📖 button (`--dart-sheet-gap`), keeps the 85vh limit and scrolls inside. (2) The board slot puts its cards straight into part 1's grid: Dartboard full width (`darts-wide`), Around the clock and Shanghai side by side under it; swap choices are one full-width button per row. (3) With part 2's bit the dashboard line wraps between bits (`.darts-line.wraps`, each bit its own span kept whole) instead of cutting the opponent's name. (4) The cabinet uses the wood's colour (`woodColour`), not its label. Also: no wall board or cabinet on an upright phone (like the reading corner); Around the clock ring 180 px, so its numbers are about 12 px; done rows on the 🎯 Darts card tinted lilac with a lilac edge. New tests: `DartsPage.test.tsx` (Dartboard spans the grid; the line wraps with its bit as a span) and `Board.test.tsx` (a colour for every wood; the sheet's CSS ends above the bar and scrolls; swap choices one per row). Checks: `pnpm test` 251 files passed, 2 skipped; 3109 tests passed, 22 skipped (darts: 90); `pnpm run build` ✓ built; `pnpm exec harness check` all ✓. Back to the UX designer for the phone sheet, the 1280 layout, the 360 line and the cabinet colour.
- 2026-11-29 ux-designer: reviewed: matches (second look: phone sheet above the bar with swap tappable at 360 and 390, full-width Dartboard and side-by-side cards at 1280, dashboard line wraps whole at 360, cabinet in her wood).
- 2026-11-29 tester: passed (darts tests twice 90/90, pnpm test 3109 passed, build, harness check, budget tests; protected files untouched; 26 extra break-it tests all passed). Local only, no pull request.
- Remaining: Hanna tries it on the local app and says when to push (then a pull request and CI); wire `christmasOn` once T-0146 is merged.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
