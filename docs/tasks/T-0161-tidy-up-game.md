---
id: T-0161
title: "Add Tidy up: our own calm tidying game with ten rooms, keys from finished books"
description: "A 🧹 Tidy up page under More: keys from finished books open rooms she picks, drag things home or into boxes, a resident moves in when it's tidy."
status: Done
size: full
depends_on: []
decisions: [D-0002, D-0107, D-0129]
raised_on: 2026-12-05
done_on: 2026-12-05
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/332"]
---

# Goal

Hanna's tidy-up game, as she chose it on 5 December 2026 (the line "GRILLED 5 Dec 2026 (budget
raised to 15%" at the top of `docs/handover-2026-11-29.md`). Our own game, own art and names, a
copy of no existing game.

- A page **🧹 Tidy up** under More (pinnable through ✏️ Pick my tabs), at `?view=tidy`, a room at
  `?view=tidy&room=<id>`; and a quiet line **"A new room is waiting"** in the dashboard's Waiting
  block while she has an unused key and a closed room.
- **Keys:** 3 to start, plus one for every book finished on or after `TIDY_FROM` (2026-12-05), any
  shelf, a reread again. A key opens the closed room **she picks**.
- **Ten hand-made rooms**, flat pastel SVG in the cottage and treehouse style: the cosy library,
  the little bookshop, the reading nook, the kitchen, the bathroom, the craft corner, the bakery,
  the flower shop, the toy and paper shop, and a village cottage. Put-away zones (drag a thing to
  its outlined place) and sorting zones (into boxes by kind or colour), mixed over the rooms.
- **Fully calm:** no timer, no score; a wrong drop slides back; 💡 Hint shows one thing and its
  place. Tap a thing then its place works too (phone), and Enter on a thing then on a place.
- **Rooms grow with her:** 12 things, 2 more for every other room tidied, at most 30; the same
  room and playthrough always lie the same way.
- **Done:** lights on, the room's own resident moves in and waves (no animation with reduced
  motion); a tidy room can be played again.
- **Two rooms left** untidied: the page says it's time to ask for new rooms.
- **Saved:** opened and tidied rooms in the extras entry (D-0107) as `tidy: { o, t }`, merged as a
  union so phone and computer agree; halfway progress on this device only.
- **Sound:** a soft pop on a snap and a chime at the end, only while her sounds are on.

# Done when

`pnpm exec vitest run src/lib/tidy.test.ts src/components/tidy src/lib/colours.test.ts src/lib/pageTabs.test.ts src/components/PageTabs.test.tsx`
passes, covering keys and the launch day, picking a room, clutter growth, deterministic layout,
the "ask for new rooms" note, the extras round-trip and merge, and tidying a room to the end by
keyboard and taps; and Hanna has tried a room in the local app and says it is right.

# Notes

- Logic: `src/lib/tidy.ts` (rooms, keys, layout, drop rules, `tidy` cleaner/merge, device
  progress). Components: `src/components/tidy/` (TidyPage, TidyRoom, TidyArt, TidyWaiting,
  tidySound). Wiring: `src/lib/extras.ts`, `src/lib/ownChallenges.ts` (type only),
  `src/components/OwnChallenges.tsx` (merge on save and save-back on load, like `sint`),
  `src/components/PageTabs.tsx`, `src/lib/pageTabs.ts`, `src/routes/index.tsx`,
  `src/components/Dashboard.tsx`, `src/styles.css`.
- Nothing in `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `deploy/nas/` changes: the new key
  rides in the extras entry (D-0107).
- The village cottage's resident (Tansy the vole) is a stand-in: swap `resident` in `ROOMS` when
  the village's own villagers arrive.
- "Her sounds are on" is the room's Calm reading sounds switch, at its volume.

# Design

Built from Hanna's grilled choices; the room grid shows a little picture of each room (dimmed
with a lock while closed, its resident at home once tidy). In a room: the picture full width,
← All rooms, 💡 Hint, a line with how many things are left, and a polite status line for every
pick, snap and slide-back. UX review after the build is still to do.

# Test

# Log

- 2026-12-05 developer: built the Tidy up page, ten rooms, keys, drag/tap/keyboard play, hint, growth, finish with resident, dashboard line, `tidy` extras key with union merge, device progress, pop and chime; `pnpm exec tsc --noEmit` clean; the check's files pass (tidy.test.ts 28 passed, TidyPage.test.tsx 10 passed, colours 212 passed, pageTabs + PageTabs passed); full run `pnpm exec vitest run --exclude ".claude/**"`: 485 files passed, 1 failed (PageTabs.test.tsx expected the old More list; updated, re-run: 5 passed), 6014 tests passed, 23 skipped. Remaining: Hanna tries it in the local app; UX review; branch `tidy-2026-12-05` not pushed, no pull request yet; task index not regenerated.
- 2026-12-05 developer: v2 after Hanna tried it locally (too easy and short; her choices in the "GRILLED 5 Dec 2026 (after Hanna tried it locally): TIDY-UP v2" line of `docs/handover-2026-11-29.md`): "Show outlines" switch per room, off at first, remembered on this device (homes guessed from the furniture: shelves, hooks, a plate rack, labelled drawers, signed boxes; 💡 Hint still shows one thing and its outline); rows (books, jars, plates, spools, bottles, boots, candles, blocks, teddies) only count once sorted by colour like a rainbow or by size, either way, sparkle when sorted, drop anywhere in the row and swap by drag, tap or ←/→; two hideaways per room (drawer slides, rug rolls up, curtain pulls aside, cushion moves) holding 3 hidden things, with "3 hidden things left"; 2–3 tap-only cleaning jobs per room (dust, fold, water) that count toward done; rooms now 32 things growing by 2 per other room tidied up to 46 (or what the room holds), on a taller floor (viewBox 400 × 330); things come in four sizes where a room has a row, and a thing may go on any shelf of its kind (a box still by its sign). Old progress reset: saved `tidy` now `{ v: 2, o, t }` and `cleanTidy` drops anything else; device progress moved to a new key and the old key is removed on read. New UI in `TidyRoom.tsx`, `TidyExtras.tsx`, `TidyCounters.tsx`; `TidyPage.tsx` untouched. `pnpm exec tsc --noEmit` clean; tidy.test.ts 36 passed, TidyPage.test.tsx 14 passed; full run `pnpm exec vitest run --exclude ".claude/**"`: Test Files 488 passed | 2 skipped (490), Tests 6048 passed | 23 skipped (6071). Remaining: Hanna tries v2 in the local app and says it is right; the UX review covers v2 too.
- 2026-12-05: Hanna tried it in the local app and said push; it goes live in one squashed PR with the village, Tidy up and the Games page.
- Remaining: the UX designer's review after the build; Hanna checks it on the live site.
- Remaining (T-0160/T-0164 link): Hazel's bakery window does not show latestBake yet; the Tidy cottage room still has the stand-in resident instead of villageResidents.
- 2026-12-05 developer: taken out again at Hanna's request, with her saved data (T-0166).
- 2026-12-09 lead: went live in #332; the game was removed again with her saved rooms in T-0166 (her choice), so the UX review is no longer needed. Done.
