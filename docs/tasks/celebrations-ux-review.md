# Celebration days: UX review after the build

- Branch: `celebrations-2026-11-30` (5 commits on `combined-2026-11-30`), local dev server, `?demo=1&preview=<day>`
- Checked against Hanna's wishes in `docs/handover-2026-11-29.md` ("Hanna's birthday in the app", "Celebrations — details")
- Sizes: 1280 x 800 and 390 x 844. The card text of all 21 previews was read at 390; screenshots of a representative set are in `docs/tasks/celebrations-ux/`.

## Verdict: SEND BACK

Six changes, all small, listed below. The card, the collection and the calendar marks work well. The room pieces are the weak part: some are hidden, and the bunting can't be seen at all.

## What matches

- **Card** (02): readable and warm. It uses the normal dashboard card style (dark at night, as at 19:40), with clear lines and the keepsake in bold. Two celebrations on one day (birthday + Sinterklaas, Father's Day + Pride, Pride + first day of summer) share one card with both names in the heading, and nothing gets cramped. At 390 nothing runs off the screen in any of the 21 previews, and there were no page errors.
- **Hidden on ordinary days**: covered by the card's test ("stays hidden on an ordinary day"). I couldn't preview an ordinary day, because today (30 Nov) falls inside the Sinterklaas season, so the card rightly shows Sinterklaas.
- **Words**: kind and in English, as the project uses. The birthday reading year, present, birthday book, gift idea, World Book Day fact, cosiest books and the "Read today to find this year's keepsake" hint all read well. The secret-badge hints don't give the badge's name away.
- **Celebrations collection** (10): clear pastel tiles grouped by year, missing ones shown as a dashed "?", and a link into the Christmas collection. It fits at 390.
- **Calendar marks**: the emoji sits on the day, and the celebration's name is in the day button's spoken label, so it works with a screen reader.
- **Christmas**: no clash. On Sinterklaas (04) and New Year's Eve (07) the Christmas tree, wreath and garland stay, and the celebration pieces stand behind them as intended. Bunting is left out while Christmas is on.
- **Nothing covers book titles** at either size.
- **Birthday room** (01): the cake with candles and the balloons stand on the case, left of the reading stack. They don't float.
- **New Year's Eve** (07): the fireworks are in the air above the case, and the oliebollen sit on top.

## Must fix before it can pass

1. **The bunting is never visible.** On King's Day (08) there is no orange bunting at 1280 or at 390, though the card says "Orange bunting and a crown on the bookcase". The string sits at `front + 0.012`, which is inside the crown moulding, because the moulding sticks out further than the shelf depth. Move the string and flags just in front of the moulding's front face (its overhang plus about 0.01) and check King's Day, Pride and a birthday outside the Christmas season at both sizes.
2. **On the phone the pieces on top of the case can't be seen.** At 390, King's Day (05) and Pride (06) show no crown and no rainbow books in the first view: only the reading stack, the window and the mug. On the phone, choose the top-of-case spots inside what the portrait camera shows and not behind the stack (for example, the free stretch between the stack and the right edge of the view). Then check birthday, King's Day and Pride at 390.
3. **The Halloween ghost hides behind the reading stack** at 1280 (03): only a white edge peeks out. Place it where the stack isn't, using the stack edges that are already passed in (or the free side of the window), so the whole ghost shows.
4. **1 January says "New Year's Eve".** The `new-year` preview (1 Jan 2028) shows the heading "🎆 New Year's Eve" and "Happy New Year's Eve! Oliebollen on the bookcase." On 1 January, show:
   - heading: `🎆 New Year`
   - line: `Happy New Year! Fireworks for a fresh reading year.`
   - keep "Your reading year in one line:" for the year that just ended (it already shows 2027, which is right).
   31 December stays as it is.
5. **The Sint poem doesn't rhyme in its middle couplet** ("finished and done" / "made your heart sing"; in even years "my dear" / "made your heart sing"). A Sint poem has to rhyme. Use these lines instead:
   - odd years, line 4: `and "<title>" was your favourite one,` (fallback without a favourite: `and every story was loads of fun,`)
   - even years, line 4: `and "<title>" was the best of the year,` (fallback: `and every story brought you cheer,`)
6. **🎨 Celebrations switches are cramped and unclear** (09). The switches flow two to a row, each checkbox right against the label before it ("Your birthday☑ 🐶 Your dog's birthday"), so it isn't clear which box belongs to which name, and on a phone it's easy to tap the wrong one. Show one switch per row (full width, checkbox then emoji and name, 8px between them, rows about 40px tall to tap), the same as the other toggles in the panel.

## Not blocking: follow-up list

- Most room pieces are very small at the default zoom (the chocolate H, the pumpkins and the crown are about 15px at 1280). Consider making them about 1.5x bigger.
- Birthday: Hanna asked for "balloons and a banner". There are balloons but no banner (the bunting from fix 1 may be enough; ask her).
- Sinterklaas (04): the shoe and pepernoten by the fireplace are hard to make out at 1280, because they sit low behind the base of the tree and close to the bottom edge.
- Halloween at 1280: the floor pumpkin is cut off by the bottom edge, and the bats fly in the strip behind the filter row. They don't cover the controls, but the strip looks busy.
- The Sint poem block ends with an extra empty line (a line break after the last line).
- Wishes not built yet (fine for this first version, but tell Hanna): the 1 January card to set this year's goal, the Halloween purple and orange lights, costumes for her pet and dog, the dog, creatures and bookshop joining in, the Easter egg hunt in the garden, the pepernoten trail, the "time to ask for new keepsakes" reminder, and Holiday mode.
- **For the architect, not a UX fix:** the 🎨 panel says "Kept on this device only.", and her birthday stays on one device. Hanna chose to have her birthday synced so every device celebrates (handover, 29 Nov), which changes D-0039. That needs a recorded decision before it is built.

## Second review (after b2830cf): PASS

Judged from the developer's screenshots fix-01..04 and the diff. No extra screenshot was needed.

1. **Bunting** (fix-01, fix-02): orange and white flags hang along the front of the crown at 1280 and at 390. Fixed.
2. **Phone pieces** (fix-02): at 390 the crown stands on the case right of the mug, clear of the stack, in the first view. Fixed. Pride and birthday at 390 use the same spot but weren't shown; the tester should glance at them.
3. **Ghost** (fix-03): the whole ghost shows between the stack and the frames, not behind anything. Fixed.
4. **1 January**: heading "New Year", line "Happy New Year! Fireworks for a fresh reading year."; 31 December unchanged. Fixed as specified.
5. **Sint poem**: both middle couplets rhyme with the exact lines asked for, and the extra empty line at the end is gone. Fixed.
6. **🎨 switches** (fix-04): one per row, box then emoji and name, rows about 40px. Clear and easy to tap. Fixed.

Room pieces are now 1.5x bigger, as the follow-up list suggested.

### Added to the follow-up list (not blocking)

- The ghost and the crown are still small at 1280; one more size step would help.
- At 1280 a Halloween bat still flies in the strip next to the "Language" filter. It covers nothing, but looks busy.
- The other follow-ups above still stand, except the Sint poem's empty line, which is fixed.

## Tester

Branch `celebrations-2026-11-30` at `0666855`, local only (no push, no PR, so there is no CI run to read). Installed from the lockfile, then:

```
$ pnpm install --frozen-lockfile
Done in 852ms using pnpm v10.34.9

$ pnpm exec vitest run
 Test Files  323 passed | 2 skipped (325)
      Tests  4106 passed | 23 skipped (4129)

$ pnpm exec tsc --noEmit -p .
(no output, exit 0)

$ pnpm exec harness check
✓ tasks: 118 tasks, index in step
✓ decisions: 113 records, index complete, 4 overrules valid
✓ engineers: 2 listed
✓ generated files: current
```

The celebration tests and the tests they touch (celebrations, celebrationExtras, devPreview.celebrations, CelebrationCard, CelebrationRoom, CelebrationsSettings, CalendarPage.celebrations, BadgesCard, BadgesCard.break, badges, dashboardLayout, RoomPanel, RoomExtras), 5 runs, shuffled, 4 workers:

```
$ for i in 1..5: pnpm exec vitest run <13 files> --maxWorkers=4 --sequence.shuffle
 Test Files  13 passed (13)   Tests  186 passed (186)   (all 5 runs)
```

No flaky test.

### What I tried

Dates, checked with a throwaway script against `celebrations.ts` (removed afterwards):

- **Easter:** 2024-03-31, 2025-04-20, 2026-04-05, 2027-03-28, 2028-04-16, 2038-04-25, 2285-03-22 (the earliest possible), 1818-03-22. All correct.
- **King's Day:** 2025-04-26 and 2031-04-26 (the 27th is a Sunday), 2026-04-27, 2037-04-27. Correct.
- **Leap year:** a 02-29 birthday lands on 2027-02-28, 2028-02-29 and 2100-02-28 (2100 is not a leap year), and not also on 2028-02-28. Bad values (`04-31`, `13-01`, `4-1`, empty) give no day. Correct.
- **Ordinary day:** 2027-03-03 has no celebration, and on the dev server (fixed clock, 390) the dashboard shows no celebration card.
- **Two on one day:** 2027-06-20 (Father's Day and Pride), 2027-06-21 (Pride and first day of summer), 2027-10-31 (autumn cosy week and Halloween), and a birthday plus a dog's birthday plus Sinterklaas on 5 Dec: one card with both names in the heading.
- **Switched off in 🎨:** with Sinterklaas off, 5 Dec 2026 has no celebration card while the Advent card stays. With Father's Day off, 20 June shows only Pride. An unknown id in the stored list is ignored.
- **No birthday, no dog birthday:** no birthday occurrence and no next one (`null`), no card. With a birthday stored the normal way (no preview, 14 May on a fixed clock) the phone shows the cake, the balloons and the pastel bunting (tester-04).
- **Times:** the shoe and surprise only before 12:00 on 6 Dec; fireworks from 23:00 on 31 Dec and all of 1 Jan; Halloween bats from 19:00. Calendar marks for Dec 2026: 05 🎁, 21 ❄️, 31 🎆; June 2027: 01 🌈, 20 👔, 21 ☀️.
- **All 22 previews at 390** (every celebration, `birthday-week`, `sinterklaas-morning`, `new-year`, `darts-night`, then `off`): no sideways scroll on the shelf or the dashboard (scrollWidth minus clientWidth = 0 every time), no page errors, and the right card on each. 1 January says "New Year". The odd-year Sint poem rhymes ("done" / "fun").
- **Darts-night preview** (15 Oct 2026): shows Kinderboekenweek (bunting and teddy) next to the darts room, no clash. It can't show Christmas, because its date is fixed in October. Instead I checked 5 Dec 2026 19:30 at 1280 with a fixed clock: the tree, wreath and garland stay, the letter H stands left of the stack, and the shoe sits by the fireplace.
- **Pride at 390:** the rainbow books stand right of the mug and the rainbow bunting shows. Fine.
- **Hard-coded dates or names:** no birthday or dog name in the app code. Tests use made-up dates (`05-14`, `09-03`), and the birthday previews borrow today's date.
- **Previews only in dev:** the clock script in `__root.tsx` and the preview birthday in `useCelebrations.ts` both sit behind `import.meta.env.DEV`. The demo and preview loader checks `dev` again. I didn't run a production build (`pnpm run build` was ruled out for this session).

### Verdict: SEND BACK

1. **On the phone in the Christmas season, every celebration piece on top of the case stands in front of the Christmas tree.** At 390, with Advent on, the free spots are all filled (reading stack, wreath, and the tree's corner, which `free()` keeps clear when `christmas` is set). So `spot()` drops to its fallback, `[side - room, top, front - 0.03]`: the front right corner of the top, right in front of the tree. The piece hides the lower half of the tree:
   - today (30 Nov, Sinterklaas season) the chocolate letter H (tester-01);
   - a birthday in December: the cake, with its candles among the tree's (tester-02, `?preview=birthday` today);
   - 21 Dec: the winter candles (tester-03);
   - 31 Dec and 1 Jan: the oliebollen bowl. On 5 Dec the shoe goes there too.

   How to see it: `pnpm run dev`, open `/?demo=1` at 390 x 844, then `/` (or `/?preview=new-years-eve`, `/?preview=winter-start`) and look at the top of the case on the right. At 1280 there is no clash.

   No test covers it: `CelebrationRoom.test.ts` checks the phone spots only without `christmas`. Needed: a phone spot that doesn't overlap the tree or the wreath while Christmas is on, plus a test for portrait with `christmas: true` and the demo's stack and mug that asserts no piece overlaps the tree's footprint. Then look at one 390 screenshot in December.

Not blocking, for the follow-up list:
- At 1280 in the Christmas season, the birthday balloons float up behind the filter row and are washed out by the page's top fade.
- When nothing has been read yet that year, the Sint poem says "0 books this year, finished and done".

Evidence screenshots: `docs/tasks/celebrations-ux/tester-01..04`.

### Re-check after the send-back (4ed0e49): PASS

I re-checked only the fix: the phone placement in the Christmas season, its new tests, the shared wreath helper (`wreathTopX`, `wreathPlaceOf`, moved into `ChristmasRoom.tsx`), the kind Sint poem for 0 books and the lower balloons.

```
$ pnpm install --frozen-lockfile
Done in 806ms using pnpm v10.34.9

$ for i in 1..5: pnpm exec vitest run <10 files: CelebrationRoom, Christmas*, christmas*, celebration*, Celebration*, AdventCard*, devPreview*> --maxWorkers=4 --sequence.shuffle
 Test Files  10 passed (10)   Tests  165 passed (165)   (all 5 runs)

$ pnpm exec vitest run
 Test Files  323 passed | 2 skipped (325)
      Tests  4121 passed | 23 skipped (4144)

$ pnpm exec tsc --noEmit -p .
(no output, exit 0)
```

- **New tests:** at 390 in December, the letter H, the shoe, the surprise, the winter candles, the oliebollen and the birthday stay clear of the tree and the wreath, with and without the mug on top. The fireworks stay clear of the tree. The wreath on a computer without a fireplace is kept clear. The balloons stay below the header. They pass in shuffled, repeated runs.
- **Developer's screenshots** fix2-01..03: the H and the shoe (5 Dec) and the oliebollen (31 Dec) stand on the reading stack's right end. The tree and the wreath show whole. At 1280 the balloons sit just above the case, under the filter row.
- **My own, dev server at 390** (`?demo=1`, then `preview=sinterklaas`, `new-years-eve`, `birthday` today, `off`): the tree and the wreath show whole every time. The pieces stand on the stack, no sideways scroll (0), no page errors (tester-05, tester-06). On a December birthday the H, the cake and the balloons share the stack top. That's a little busy, but nothing covers anything. The server is stopped.

Verdict: **PASS**. The follow-up items above still stand (the balloons' fade at 1280 is better now).

## Screenshots

`docs/tasks/celebrations-ux/`: 01-birthday-room-1280, 02-birthday-card-390, 03-halloween-room-1280, 04-sinterklaas-room-1280, 05-kings-day-room-390, 06-pride-room-390, 07-new-years-eve-room-1280, 08-kings-day-room-1280, 09-celebrations-panel-390, 10-celebrations-collection-390.

## Log

- 2026-11-30 ux-designer: reviewed: SEND BACK (6 fixes: bunting hidden, phone pieces hidden, ghost behind the stack, 1 January wording, Sint poem rhyme, 🎨 switch layout)
- 2026-11-30 developer: fixed all six (bunting in front of the crown, phone pieces right of the stack and clear of the mug, ghost clear of the stack and below the filter row, 1 January says New Year, rhyming Sint lines, one switch per row in 🎨) and the follow-up: room pieces 1.5x bigger. Birthday banner: left to the bunting, which now shows (ask Hanna). Screenshots: fix-01..04 in celebrations-ux/. Full vitest: 323 files passed, 2 skipped; 4106 tests passed, 23 skipped; tsc clean.
- 2026-11-30 ux-designer: reviewed: PASS (all six fixes match; two small polish items added to the follow-up list)
- 2026-11-30 tester: sent back: on the phone in the Christmas season every celebration piece on top of the case (letter H, shoe, cake, winter candles, oliebollen) falls back to the front right corner, in front of the Christmas tree; no test covers portrait with Christmas on
- 2026-11-30 developer: fixed the send-back: on a phone in the Christmas season the celebration pieces stand on top of the reading stack at its right end (a little smaller), clear of the tree and the wreath; the wreath (when on top) and the phone's tree are now kept clear on every day. Also: the Sint poem has a kind rhyme when nothing was read this year, and the birthday balloons hang lower (under the filter row at 1280). Tests for 390 px in December with the demo's real case size (6 piece sets x mug on/elsewhere), the fireworks, the wreath on a computer, the balloons. Screenshots fix2-01 (5 Dec, 390), fix2-02 (31 Dec, 390), fix2-03 (birthday in December, 1280). Celebration tests: 8 files, 99 passed. Full vitest: 323 files passed, 2 skipped; 4121 tests passed, 23 skipped; tsc clean.
- 2026-11-30 tester: passed (re-check of 4ed0e49: on the phone in December the pieces stand on the reading stack, the tree and the wreath show whole; 4121 tests passed, tsc clean)
