# UX review: skip days / streak repair and holiday mode

Branch `streaks-2026-11-30` (commits 11b8a18, 6421baf, 402e554). Checked against Hanna's
choices in `docs/handover-2026-11-29.md` ("Holiday mode" and "Skip days / streak repair").

How it was looked at: local dev server with `?demo=1`, at 1280 × 900 and 390 × 844. To get a
missed day, the demo's reading on Saturday 28 November was taken out of this browser's local
demo shelf (the demo reads every day). Holiday mode was turned on in this browser's signed-out
extras (28 Nov – 7 Dec); to see the sunglasses the dog was "met" there too (the demo has no dog).
No account, no server.

## Verdict: SEND BACK (one fix)

Everything matches Hanna's choices except where the suitcase stands: it is pushed up against the
Christmas tree and the floor's season piece. Fix that one thing; the rest can pass as it is.

## State by state

| What | Seen | Result |
|---|---|---|
| Repair card in Waiting for you | "Repair Saturday? 🛡️ · 5 left", muted line "A skip day keeps your streak going. You earn one for every 7 days in a row.", buttons Repair / Not now. First in the list at 1280 and 390, nothing cut off, buttons big enough to tap. | Matches |
| No guilt wording | Nothing about missing, breaking or losing; the offer only. | Matches |
| Tapping Repair | The card goes away at once; Reading today goes from "2 days in a row" to "30 days in a row". | Matches |
| 🛡️ in the Calendar | 28 November shows a small 🛡️ in the corner where a ✓ would be, the day itself stays empty (no covers, no colour). The rest of the month is unchanged. | Matches |
| Garden path stone | Phone (flat garden): the 28 November stone is a pale stone with a little blue shield, among the gold stones; no bench, no colour. Same size as other stones, so small but clear when you look. Computer (3D garden): not picked out in the screenshot; the code draws the same shield on its stone. | Matches (3D: check by eye, see follow-ups) |
| Holiday row in 🎨 | "Holiday 🏖️", "28 Nov – 7 Dec · You're on holiday. Enjoy it! 🏖️", Change dates / End holiday now. Before a holiday: From / To date fields, Set holiday, and the hint "It switches on and off by itself: sunglasses for your dog, a suitcase in the room, gentler words." Fits at 390 in the bottom sheet. | Matches |
| Goal suggestion | "Holiday goal [2] books", "Suggested from your pace: 10 days → 2 books. Reach it for the beach badge." Hers to change. | Matches |
| Pack your books | Four pile books with checkboxes and reasons ("light read", "next in the series"), then "Ticked books show as your holiday reads. Everything else carries on as normal." | Matches |
| Holiday in Waiting for you | "🏖️ Holiday goal reached: 2 books!" with the gentle "Holiday time: a few pages whenever you feel like it" line. | Matches |
| Nothing pauses | Darts, order, music and the rest of Reading today carry on as normal during the holiday. | Matches |
| Dog in sunglasses | Dark round glasses sit on her head while she sleeps in the basket. They read as glasses when you look closely; at the default distance they are small. | Matches |
| Suitcase in the room (1280) | Pastel peach suitcase with straps and a sun sticker, standing on the floor (not floating) by the case's right foot. But it stands right up against the Christmas tree's pot and partly in front of its lowest branches, with the round season piece pressed against its back. At 900 px high its lower half is cut off by the bottom of the screen. | **Must fix** |
| Suitcase on the phone (390) | At the phone's normal view the floor is below the frame (as before this change), so the suitcase can't be seen without zooming. | Check on her phone after the fix |
| Keyboard / screen reader | The Holiday row is a labelled group ("Holiday"), with the list as "Pack your books"; the goal field is described by its suggestion line; Repair / Not now are real buttons. | Matches |

## Exact change to make (developer)

1. **Move the suitcase away from the Christmas corner.** It must stand on the floor in front of
   the case with clear space all round: not touching or overlapping the Christmas tree, its pot,
   the floor's season piece, or the dog's basket, bowl and toys on the left. Suggested: in front
   of the right half of the case, about one suitcase width to the left of where it is now (closer
   to the middle of the floor strip), and a little further forward so it is fully in view at
   1280 × 900. It has to work both with and without the Christmas things (the tree only stands
   there in the season), and at 390 when the floor is in view.

## Follow-ups (not blocking)

- The repair card shows the shield twice (the round icon on the left and 🛡️ in the line). Fine
  as it is, because the line is Hanna's own wording; drop the icon only if she prefers it.
- The garden's shield stone on the computer's 3D path was not picked out in a screenshot; Hanna
  can check it on the garden path next to Saturday 28 November after a repair.
- The goal number field uses a bigger font than the words beside it; align it with "Holiday goal"
  and "books".
- "The Letters Stone" in Pack your books has no reason after it; fine, but a short reason (for
  example "on your pile") would match the others.
- End holiday now and Change dates were not clicked in this review (their logic has tests).
- Dev-only: `?preview=holiday` did not switch twice in a browser that had just loaded `?demo=1`
  (the address kept `?preview=holiday` and nothing changed); in a fresh browser it worked. Not
  something Hanna sees, but worth a look so the preview is reliable.
- Sander's part, already noted in the build: the 20:00 reminder doesn't know about repaired days
  or holidays yet.

## Log

- 2026-11-30 ux-designer: reviewed: SEND BACK (suitcase placement against the Christmas tree);
  everything else matches.
- 2026-11-30 developer: suitcase moved to the middle of the floor strip (a little right of centre, just in front of the case, facing the room), clear of the tree, the season's piece, the basket with its bowl and toys, and the armchair's spot; HolidaySuitcase.test.ts measures all of them and the 1280×800 / 1280×900 view. `?preview=holiday` now writes twice before reloading, so the open demo page can't undo it. Remaining: with the filter rows open and the Now-reading stack, the floor in front of the case is below the screen at 1280×800 and the suitcase's wheels are cut, like the basket; a floor spot can't fix that (designer's call: the room's framing, or a spot off the floor).
- 2026-11-30 tester: sent back: the holiday goal box can't be changed by deleting and typing on a phone (Backspace does nothing, then "5" gives 25)
- 2026-11-30 tester: passed (re-check of the goal box, dc63865); Remaining: Hanna tries it on her phone; the server reminder is Sander's part

## Tester

Branch `streaks-2026-11-30` at 0a19e56, in `C:\Users\User\hrl-streaks`. Local only: no push, no
pull request, no CI run to read; a dev server on port 3012 with `?demo=1` (seeded demo data, no
account, no server; no `POCKETBASE_URL` set, `environmentVariables: { enabled: false }`), stopped
afterwards.

### Verdict: SEND BACK (one fix: the holiday goal box)

Everything else holds. One thing breaks a part Hanna asked for ("a goal she can change"):

1. **The holiday goal can't be changed the normal way on a phone.** In 🎨 → Holiday, at 390 px
   (Chromium, phone mode, `?preview=holiday`): tap the goal box (shows 2), press Backspace, type 5.
   Actual output:
   ```
   goal before 2
   goal after backspace 2
   goal after typing 5 25
   goal after fill 4 4
   ```
   Backspace does nothing, because `onChange` in `src/components/HolidaySetting.tsx` throws away
   any value that isn't 1–30 (an empty box included) and the box always shows the saved goal. So
   deleting a one-digit goal and typing a new one gives 25 (or 23, 24 …) books. Only selecting
   all the text and typing over it works, which is awkward on a phone. The existing test
   ("her own goal is kept") sets the value in one go, so it can't see this.
   **To fix (developer):** keep what she is typing in local state; save it once it is a whole
   number from 1 to 30; when she leaves the box with it empty or out of range, put the saved
   goal back. Add a test that deletes and types one key at a time (Backspace to empty, then "5"
   gives 5, saved as 5).

### Commands, run once

`pnpm exec vitest run`:
```
 Test Files  337 passed | 2 skipped (339)
      Tests  4191 passed | 23 skipped (4214)
   Duration  85.23s
```
`pnpm exec tsc --noEmit -p .`: no output (no errors).

`pnpm exec harness check`:
```
✓ tasks: 120 tasks, index in step
✓ decisions: 117 records, index complete, 4 overrules valid
✓ engineers: 2 listed
✓ generated files: current
```

New and affected tests run on their own, 5 times, shuffled, 4 workers
(`repair`, `holiday`, `extras.streaks`, `HolidaySetting`, `HolidaySuitcase`,
`WaitingCard.streaks`, `garden/path`, `darts/puzzleStats`, `darts/game`, `reminder`, `badges`,
`devDemo`, `dog/dogModel`):
```
 Test Files  13 passed (13)
      Tests  201 passed | 1 skipped (202)     (all 5 runs the same; the skip is devDemo's
                                               "only when a build exists" check)
```

### What I tried (own probe tests, run once, then deleted; not committed)

21 probes against the real functions; 19 passed at once, the 2 that failed were my own
mistakes (1 Jan – 1 Mar is exactly 60 days, which is allowed; and on day 4 a *new* missed day
was rightly offered). Results:

| Case | Result |
|---|---|
| Earning: 6, 7, 13, 14, 35, 42, 100 days in a row → 0, 1, 1, 2, 5, 5, 5 skip days; 6 + gap + 6 → 0 | Holds |
| Window: missed 1 May, offered on 2, 3 and 4 May, gone on 5 May (also when she read on the days after) | Holds |
| Two missed in a row with 1 skip day: the first offered, after repairing it nothing more | Holds |
| Two missed in a row with 2 skip days: first, then second ("· 1 left"), then 0 left and the dashboard streak counts 16 days straight through | Holds |
| Three missed: the first is offered on day 3 after it; the day after, nothing (the gap can't be closed any more) | Holds |
| 0 skip days left: no card | Holds |
| New year: 31 Dec offered on 2 Jan, saved in the 2026 bitmap, read back, then no card | Holds |
| Leap year: 29 Feb and 31 Dec 2028 saved and read back | Holds |
| Repairing the same day twice: nothing changes | Holds |
| What a repair protects: dashboard streak (above), garden benches, checkout puzzle run, nine-darter (the developer's tests in `path`, `puzzleStats`, `game`, `badges`, `reminder`); none give pages (nine-darter test checks pages unchanged; the calendar shows 🛡️ only on an empty day) | Holds |
| Older saved settings without `repaired`/`holiday` load; broken values (`'nope'`, `[1,2]`, year 1999, last day before first) are dropped, not the entry; a 50-book packed list of long ids stays under 900 bytes; a save-and-load round trip gives the same back | Holds |
| 5 kB budget test (`extras.streaks`: "with every key full, the entry stays under 5 kB") | Passes |
| `shelfMerge.ts`, `server/shelf.ts`, `deploy/nas/`: `git diff 9719e54..HEAD --stat` lists none of them | Untouched |
| Holiday phases: before, first day, last day, day after; ended early is over the same day; "End" before it starts changes nothing | Holds |
| Dates: past dates accepted by the logic (the form's From has `min` today), too long and back-to-front refused, one-day holiday allowed, empty refused | Holds |
| "No holiday after all" keeps only her beach badges | Holds |
| Pack list: book 1 read → book 2 offered, never book 3 (even a short Storytel book 3); book 1 unread → neither 2 nor 3; empty shelf → empty list, goal 2 for 10 days, 1 for 1 day | Holds |
| `?preview=holiday` then `?preview=off` in the browser: on ("28 Nov – 7 Dec · You're on holiday"), then back to the empty From / To form | Holds |
| Beach reader badge: "Badge unlocked · Beach reader · Reach your holiday reading goal" popped up on the shelf with the preview holiday | Holds |
| 390 px: shelf, 🎨 sheet with the holiday row: `scrollWidth` 390 = `clientWidth` 390, no sideways scroll; no page errors | Holds |
| No dog name in the change (grep of the diff); no host names or addresses | Holds |

### Not blocking (follow-ups)

- **Ending early drops that day's finish**: ending on day 3 doesn't count a book finished on
  day 3, but ending on day 1 does count day 1's (probe output
  `endOnDay1/bookDay1=1 endOnDay3/bookDay3=0`). A badge already reached is saved before that,
  so nothing is lost; only the count in the card can go down by one.
- **Demo only**: in Pack your books, "The Meadow Glass" and "The Harbour Garden" say "next in
  the series". These are random demo titles by the same random author that share an opening, so
  the app's existing series guesser takes them for a series. Not a holiday bug.
- **Suitcase at 1280 × 900 with the demo's filter rows open**: the floor is at the very bottom
  and the suitcase is out of view, as the developer's Remaining says (the room's framing; the
  known follow-up).
- The holiday card in Waiting for you was not looked at again in the browser (the second phone
  page was still loading); its test passes and the UX review saw it.
- Sander's part is unchanged: the 20:00 reminder on the server doesn't know repaired days or
  holidays yet.

### Re-check after the send-back (dc63865): PASS

Only what was sent back. The fix in `HolidaySetting.tsx` keeps what she types in the box until it
is a valid number and puts the saved goal back when she leaves the box; the new test empties and
retypes one key at a time.

Holiday tests (`HolidaySetting`, `holiday`, `WaitingCard.streaks`, `HolidaySuitcase`), 3 runs,
shuffled, 4 workers, each:
```
 Test Files  4 passed (4)
      Tests  23 passed (23)
```
`pnpm exec vitest run`:
```
 Test Files  337 passed | 2 skipped (339)
      Tests  4192 passed | 23 skipped (4215)
```
`pnpm exec tsc --noEmit -p .`: no output, exit 0.

At 390 px (phone mode, `/?demo=1&preview=holiday`, dev server on port 3012, stopped afterwards),
🎨 → Holiday goal box:
```
goal before 2
after backspace ""
after typing 5 5
emptied then left the box 5      (the saved goal comes back)
sideways [ 390, 390 ]            (no sideways scroll)
```

Verdict: PASS. The follow-ups above stay non-blocking. Remaining: Hanna's own try on her phone
(the suitcase framing, and the 3D shield stone on the computer's garden path after a repair);
Sander's part for the 20:00 reminder.
