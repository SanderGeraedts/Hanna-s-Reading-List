---
id: T-0153
title: "Combine the tested branches into one local version for Hanna to try"
description: "One local branch with T-0135 to T-0148 and T-0150 to T-0152 merged, their meeting points fixed, for Hanna to test before anything is pushed."
status: Done
size: small
depends_on: [T-0135, T-0136, T-0137, T-0138, T-0139, T-0140, T-0141, T-0142, T-0143, T-0144, T-0145, T-0146, T-0147, T-0148, T-0150, T-0151, T-0152]
decisions: [D-0103, D-0104, D-0105, D-0106, D-0109, D-0110, D-0111, D-0112, D-0113, D-0114, D-0116, D-0119]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna tests many finished branches at once. This task merges them, locally, into
`combined-2026-11-30` (from `origin/main`), and fixes the places where two branches meet. Nothing
is pushed: Hanna tries it locally first.

Merged, in this order: T-0137-your-week-and-welcome-back, T-0141-calmer-dashboard,
T-0142-den-shows-every-pet-as-itself, T-0140-readable-evening-shelf, T-0138-shelf-nudges,
T-0135-garden-path, T-0145-pastel-touch, T-0147-small-fixes, T-0136-orders-and-series-eggs,
T-0151-darts-board (with T-0150, T-0143, T-0139), T-0148-realistic-creatures, and last
T-0152-darts-calendar (with T-0144 cosy room and T-0146 Christmas).

Not merged: T-0149 (waits for Sander).

# Done when

1. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass on the combined branch.
2. Every meeting point below is handled, with a test where it is behaviour.
3. Hanna has tried the combined version locally and says it is right (Requester).

# Notes

Meeting points and how they were handled:

- **Calmer dashboard (T-0141) with Your week (T-0137):** Today is `readingtoday, yourweek,
  challenge, onthisday` | `waiting, fact, lent`; Your week hides when quiet; no Hidden today.
  An old layout gets Your week after Reading today (test updated).
- **Order line (T-0136) and darts line (T-0150) inside Reading today,** with the welcome line and
  the week goal: welcome, streak, goal, darts line, then the order row. No "Today in your world"
  anywhere; `useWorldNews` left out of the merged Dashboard.
- **Wishlist header (T-0141 `headerLine`) with T-0139:** keeps "🎁 N to buy".
- **🪙 Bookshop tab:** Darts is a page now, so the Bookshop button sits after the last page
  (Darts), not straight after Garden (test updated). From 721 to 1100 px the tabs show only
  their icon, the current page keeps its word, and the word is the tooltip, so ten tabs fit on
  one row (T-0141's "Bookshop wraps alone at 721–950 px").
- **Leftover `.recent-covers` CSS** (T-0141): removed.
- **Kept days (T-0143) on the garden path (T-0135):** a kept day with nothing else on it is a
  plain grey stone with no book (D-0110 §5), and counts for benches like any reading day.
- **Kept days in Your week and welcome back (T-0137):** a kept day is a reading day there, with
  no colour, pages or time; the welcome wave and the week goal count it.
- **"Garden stones" (T-0147) vs the path (T-0135):** different things, both kept: the scenery
  is called Garden stones, the path is stepping stones.
- **Finishing party:** T-0136's order, series egg and growth parts and T-0135's gold stone and
  lantern all show, in that order.
- **Garden renderer:** T-0147's `preserveDrawingBuffer` with T-0135's path prop.
- **Pastel tokens (T-0145, D-0112) on new UI:** the order glow and the welcome card's rim are
  lilac (highlights). The darts parts keep their own `--darts-*` pastels (D-0119, checked
  against the plum board).
- **styles.css:** T-0136's and the darts' blocks were both appended at the end; the darts block
  was put back whole after T-0136's, never interleaved. Braces balance after every merge.

With T-0152 (T-0144 cosy room, T-0146 Christmas):

- **One camera lift on an upright phone:** `cameraLift` in `src/lib/shelfNudges.ts` is the larger of
  T-0138's stack offset and T-0144's room above the case (window or frame), never their sum, 0
  when neither shows; the scroll range uses only that (note added to D-0106 §6, test added).
- **One clock:** T-0140's shared room clock now also ticks for the cosy-room switches.
- **The stack's place** is worked out once (`stackSpan`), for ReadingStack, the mug and Christmas.
- **The mug** on the case top stands left of the stack, or right of it when the crown has no room
  on the left; in the middle when the stack is clear of it (test added).
- **Christmas:** the Advent wreath moves just right of the stack (left of the middle), else left
  of it; no standing decoration stands on the stack; the phone's tabletop tree stays at the right
  end, clear of the stack and the window (tests added).
- **Darts room vs fireplace:** T-0152 already moves the trophy cabinet beside the fireplace; the
  board hangs above the mantel. Nothing more needed.
- **Advent card** is a normal calmer-dashboard block (after Waiting for you, quiet outside the
  season); Today is `readingtoday, yourweek, challenge, onthisday` | `waiting, advent, fact, lent`.
- **Tabs:** Garden · Darts · 🪙 Bookshop, with the icon rule from 721 to 1100 px.
- **Room panel:** Mug colour comes after Your room, before Shelf nudges (tests updated).
- **measure-shelf script:** keeps both `--nudges` and `--cosy`.
- **styles.css** after the merge: braces balance, one darts block, one orders block, no
  conflict markers, no new duplicate rules.

# Design

No new design: the merged branches' designs hold. Two small calls for the UX designer to
review: the Bookshop button after Darts, and icon-only tabs from 721 to 1100 px.

# Test

# Log

- 2026-11-29 developer: merged the eleven branches above locally and fixed their meeting points (tests added for kept days on the path, in Your week and in the welcome; dashboard-layout and page-tabs tests updated). `pnpm test`: 271 files passed, 2 skipped; 3556 tests passed, 22 skipped. `pnpm run build`: built. `harness check`: tasks, decisions, engineers, generated files all ✓. One full run had a module-loading hiccup in `Dashboard.favourites.test.tsx`; it passed on its own and in the next full run.
- 2026-11-29 developer: merged T-0152-darts-calendar (8a3b3db, with T-0144 and T-0146) last and handled its meeting points (one camera lift, mug and Christmas pieces clear of the reading stack, Advent card in the calmer dashboard, Garden · Darts · Bookshop tabs). `pnpm test`: 289 files passed, 2 skipped; 3762 tests passed, 22 skipped. `pnpm run build`: built. `harness check`: tasks, decisions, engineers, generated files all ✓.
- 2026-11-29 developer: Hanna's local test, 29 Nov. (1) The growing plant steps aside while the Christmas room shows (back in January); the tree stands where it stood, a little smaller (0.85) and further back, its edge as seen from the front clear of the fireplace opening (`treeSpot`); unlit bulbs are soft pastel baubles, not grey; the phone's piece count is unchanged. (2) On a computer with Reading corner on, the weather window hangs above the reading chair (`weatherWindowSpot`) and the framed favourites move to the wall above the case where the window was (`framesSpot`); the window's Christmas candles go with it; an upright phone keeps the window above the case and the same camera lift. (3) The Advent wreath lies on the fireplace's mantel on a computer, over the stockings and clear of the tree; without the fireplace it stays on the case top; on an upright phone it lies in a free spot on a shelf (`wreathShelfSpot`), never on a book, decoration or the mug. Tests added for each; affected tests: 153 passed.
- 2026-11-29 developer: a dev-only demo shelf for Hanna's local test: http://localhost:3000/?demo=1 fills this browser's signed-out shelf with 67 made-up books (a year of reading with a few gaps and sleep-read-only days, 40+ finishes with ratings, re-reads, series finished / all caught up / near the end / a series egg today, a thick book, a lent book, a Storytel-only book, wishes) and a hatched fox on the shelf, then reloads without the parameter (`src/lib/devDemo.ts`, `src/lib/devDemoLoader.ts`). Only behind `import.meta.env.DEV`; `devDemo.test.ts` checks the loader does nothing outside dev and that a production build in `dist/` holds neither the demo nor its loader (passed after `pnpm run build`). Checked in a headless browser on the dev server: 67 books loaded, no page errors; shelf, dashboard and garden fill.
- 2026-11-29 developer: Hanna's local test, 29 Nov (continued). (4) The Advent wreath's four candles stand along the ring's front arc (`WREATH_ACROSS`), so from the room's camera all four show apart, lilac, lilac, pink, lilac, lit from the left; a test projects them through the camera (mantel, both phone shelf sides) and finds each a full candle width from the next; seen in headless screenshots at 1280 and 390. (5) Hanna's choice: the dartboard has a normal dartboard's colours (black and cream singles, red and green doubles and trebles, green outer bull, red bullseye, silver wires, black rim with white numbers) on the card and on the wall; the darts look's medals keep their pastel board (note added to D-0119). (6) Hanna's choice: every ring counts on its own (20 + 40 + 60; outer bull 25 + bull 50): 62 rings, at most 1335, the card says "N of 62 hit"; swaps unchanged (note added to D-0116). (7) One dart per ring hit (`boardDarts`), each in its own ring along its segment's middle line, the bull's two along two wires: plum shaft with a cream edge, flights in the strong pastel rainbow in turn, plum outline inside a cream edge; tests: dart count equals `board.hit`, no two darts closer than a flight's half width on a full board, all inside the board, flight colours against black, cream, red and green. Headless check on the demo shelf: 49 darts drawn for "49 of 62 hit" at 1280 and 390, the wall board likewise. Affected tests: 346 passed.
- 2026-11-29 developer: Hanna reported "Arrange by" missing on the bookshelf. Not reproduced: no merge dropped it (the toolbar markup and its styles match `T-0151-darts-board` and `main`). In a headless browser on the dev server it shows next to the search button at 800, 1024, 1280, 1440 and 1920 px, with Title … Spice, plus Darts once a darts game has started (as on T-0151); at 720 px and narrower it moves into the ☰ menu, as before; on a shelf with fewer than 2 books it is greyed out. Nothing changed; waiting for her window width or a screenshot.
- 2026-11-29 developer: a dev-only darts-night preview for Hanna's local test: http://localhost:3000/?preview=darts-night sets the page's clock to Thu 15 October 2026 19:30 (time keeps running; outside the Christmas season), makes that day a darts day, starts a darts game (kick-off 1 September unless she has an earlier one) and turns the darts look on, in this browser's signed-out extras only, keeping her darts settings aside; it lasts, across reloads, until http://localhost:3000/?preview=off, which gives the darts settings back and the real clock (`src/lib/devPreview.ts`, `applyPreviewIfAsked` in `devDemoLoader.ts`, an inline clock script in `__root.tsx` only behind `import.meta.env.DEV`). Tests: does nothing outside dev, on and off gives her settings back, the production build holds none of it (checked after `pnpm run build`). Headless at 1280 on the demo shelf: night window, lit scoreboard (Hanna 222 / The Bookworm 292), the wall board, flight bookmarks and medals, darts line "222 left · The Bookworm 292 · Shanghai 8 · Darts day ✓". Seen, not changed: outside December the growing plant stands in front of the fireplace opening (T-0144's place for it).
- 2026-11-29 developer: Hanna's choice, a perfect board: when all 62 rings of a board are hit, gold confetti and the caller's "PERFECT BOARD!" (once per device and board), a "Perfect board" trophy (`perfectBoardTrophies`, on the cabinet's big-cup shelf and on the Dartboard card), and a fresh board with new goals (`freshBoardGoals`, seeded by year and board) starts that day; only books finished from that day count on it (`yearBoards`/`boardSeries`). The card shows the year's total score and "Board N · H of 62 hit"; swaps only on the year's first board, so nothing new is saved (note in D-0116). Tests: completion and the next board's start day, the year's score adding up, fresh goals differing and fixed, trophy count; darts tests 350 passed.
- 2026-11-29 developer: Hanna saw the same text twice in the bookshop's notes. No line is duplicated by the merges (one explanatory note, one "While you were away" list); the repeat was the customer notes: two notes could use the same sentence for different books ("Bought … for my sister. Reading it first."). Now a note never repeats any of the ten notes written before it (`noteBoard`, written oldest first, so old notes never change), with five more everyday sentences; test: any six notes side by side all differ. Headless on the demo shop: six different notes.
- 2026-11-29 developer: Hanna's choice: no Shanghai. Its card, the "· Shanghai N" bit of the darts line, `shanghai.ts`, `lineBoard.ts` and their tests are gone (no flight, badge or challenge used it); in its place on the Darts tab a "Checkout of the day" card ("121 → T20, 11, Bull") from `checkoutOfTheDay`, no game, no reward (note in D-0116). Darts tests: 149 passed.
- 2026-11-29 developer: merged T-0156-music (8346af8) into the combined branch: no conflicts; `styles.css` came in with one unclosed `@media (min-width: 721px)` block (the music leaflet rules, missing its `}` before the T-0152 review rules), closed again, braces balance. `pnpm test`: 304 files passed, 2 skipped; 3952 tests passed, 22 skipped. Build and `harness check` pass.
- 2026-11-29 developer: Hanna's choice: the Checkout of the day is a puzzle, on the Darts tab and in the Fact card on darts days: only the number; she throws up to three darts with a small keyboard-reachable picker (Single / Double / Treble, 1–20, 25, Bull), Check says "Game shot! ✓" for any real checkout (right total, last dart a double or the bullseye) or a gentle "Not quite — that's N…"; Undo; "Show a way" reveals one route; a solved day is remembered on this device (`checkoutPuzzle.ts`, `CheckoutPuzzle.tsx`). Numbers with no checkout are never chosen (they are not in the table). Tests: doubles and bull finish, outer bull and treble last refused, bust and short, three darts at most, solving and remembering. Darts and dashboard tests: 179 passed.
- 2026-11-29 developer: Hanna's choice, the darts-day room: on a darts day the fireplace is not drawn (her setting stays), the trophy cabinet stands in its place, and under the wall board hang a sign and, from 18:00, the lit scoreboard (`dartsDayRoomOn`, `dartsDaySign`, `underBoard`). The sign names the tournament running that day ("UK Open", "Premier League · Night 3"; when two overlap, the one that started last), else "Darts night" from 18:00, else nothing. In December with the Christmas room the fireplace stays until 14:00; from then the stockings are put away and the Advent wreath stands on top of the cabinet (four candles apart, lit per Sunday); on an upright phone it keeps its shelf spot. The growing plant never stands in front of the fireplace opening (`plantSpot`): on the mantel's left end with the fireplace on, right of the cabinet on a darts day, by the case's right foot with no fireplace. Tests: on/off by day and hour, December from 14:00, sign per case, sign and scoreboard between board and cabinet, plant clear of opening and cabinet, wreath on the cabinet, stockings away; 194 passed. Headless with the darts-night preview at 1280: no fireplace, "Darts night" sign and scoreboard under the board, cabinet in the fireplace's place.
- Remaining: Hanna tries the combined version locally; the UX designer reviews the tab rule (721–1100 px) and the wreath beside the stack.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
