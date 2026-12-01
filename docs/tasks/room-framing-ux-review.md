# Room framing on a computer, and the Advent wreath on the trophy cabinet: UX review

Branch `room-framing-2026-11-30`, commit b1a1b0c. Judged from the developer's before and
after screenshots (1024x700, 1280x800, 1440x900, 1920x1080, 900x900, 2000x860, 390 wide;
with and without the reading stack; holiday and darts states).

## Verdict: PASS

## What matches Hanna's ask

- **Dog no longer cut off, 📖 no longer covers her.** Before, at 1024x700 the dog and basket
  were cut by the bottom edge and the 📖 button sat on her face; at 1280x800 the button sat
  next to the basket. After, at every computer size the whole basket, dog, bowl, toys and
  music stand are in view, and the 📖 button sits on empty floor to the left of them.
- **The room is nicely framed** at 1024x700, 1280x800 and 2000x860: music stand on the
  left, bookcase in the middle, tree and fireplace or cabinet on the right, floor along the
  bottom. Nothing important touches an edge.
- **Books are still big enough at normal sizes.** At 1280x800 and 1024x700 (with the
  stack) the spines are a little smaller but titles stay readable, and the bookcase is
  still clearly the main thing: biggest, central, best lit.
- **Wreath on the cabinet at 2000x860: yes, clearly.** The wreath with its four candles
  stands on top of the trophy cabinet, right of the tree, with and without the fireplace
  turned off, on darts day and not. No stockings hang anywhere when the cabinet stands in
  the fireplace's place.
- Phone (390 wide) is unchanged, as intended.

## Differences (none block)

1. **900x900 (square window): acceptable, not ideal.** Everything fits, but the books are
   about half as tall as before, titles are hard to read, and the lower third of the window
   is empty floor. A square browser window is rare on Hanna's computers (hers is very wide),
   so this does not hold the change.
2. **1280x800:** the right edge of the fireplace mantel runs under the round zoom buttons.
   Minor; the fire and stockings are still visible.

## Follow-ups (later, separate small task)

- For tall or square windows (narrower than about 1.3 wide to 1 tall): the camera should
  prefer the books. Step back no more than about 1.3x from the old view, keep the dog and
  basket in view on the left, and let the right corner (tree, fireplace or cabinet) slide
  partly out of view. Also aim a little lower so empty floor does not fill the bottom third.
- At 1280x800, slide the room a few percent left so the fireplace clears the zoom buttons.

## Tester

Branch `room-framing-2026-11-30` at f7f3e6b (b1a1b0c under test), local only: no push, no PR,
no `.env`, no backend URL. Dev server `pnpm run dev --port 3014` on `/?demo=1`, signed-out
demo shelf, dog "Pip" (companion), music corner and seasonal on, darts game on; the clock set by
Playwright (`page.clock.install`). Server stopped afterwards (port 3014 free).

### Commands (run once)

- `pnpm exec vitest run`:
  `Test Files  346 passed | 2 skipped (348)` / `Tests  4306 passed | 23 skipped (4329)`
- `pnpm exec tsc --noEmit -p .`: no output, `tsc exit 0`
- `pnpm exec harness check`:
  `✓ tasks: 120 tasks, index in step` / `✓ decisions: 117 records, index complete, 4 overrules valid` /
  `✓ engineers: 2 listed` / `✓ generated files: current`
- `roomFraming.test.ts`, `dartsDayRoom.test.ts`, `HolidaySuitcase.test.ts`, 3 shuffled runs
  (`--sequence.shuffle`): seeds 11197, 955, 31762, each `Test Files  3 passed (3)` /
  `Tests  23 passed (23)`. No flaky test.

### What I tried in the browser

| Case | Result |
|---|---|
| 1280x800, 10 Dec 19:00, darts day, fireplace on | fireplace steps aside, wreath on the cabinet, no stockings anywhere, basket, Pip, bowl and toys fully in view |
| 1280x800, 10 Dec 10:00, darts day, fireplace on | fireplace stays, wreath on the mantel (one), stockings on the fireplace |
| 1280x800, 10 Dec 10:00, darts day, fireplace off | wreath on the cabinet, no stockings |
| 1280x800, 10 Dec 19:00, no darts day, fireplace off (Hanna's case) | wreath on the cabinet, not on the case; no stockings |
| 1280x800, 10 Dec 19:00, no darts day, fireplace on | wreath on the mantel, lit fire, stockings on it |
| 1280x800 zoomed in 4x, panned right to the end, then left to the end, zoomed out | pan buttons show and move the shelf both ways to each end; zooming out comes back to the same full room framing |
| 390x844 phone, darts day, fireplace off, 🐾 "Go to Pip" | button labelled "Go to Pip"; scrolls to the floor with Pip in her basket; one wreath on its phone shelf spot; no cabinet wreath (code: `cabinetInFireplaceSpot` is false on portrait, so the phone path is unchanged) |
| 2600x1100, 10 Dec 19:00, darts day, fireplace on | whole room in view with space round it: music corner, basket, floor pieces, tree, wreath on the cabinet; no stockings |
| 1920x1080, 15 Oct 19:30, darts day, fireplace on (no Christmas) | cabinet in the fireplace's place, no wreath, no stockings, basket in view |
| 1024x700, 14 Oct 19:30, no darts day, fireplace off | everything in view, 📖 on empty floor left of the basket |

In every screenshot: exactly one wreath, no stocking without a fireplace under it, no page
errors. Screenshots are in the session's scratchpad, not in the repository.

### Notes (none block)

- `ChristmasRoom.tsx`: the new doc comment for `cabinetInFireplaceSpot` was put between
  `wreathPlaceOf`'s doc comment and `wreathPlaceOf`, so that old comment now sits above the
  wrong function. Cosmetic; the next change there can move it back.
- 1920x1080 in October: the big autumn plant right of the cabinet is half out of view and
  under the zoom buttons. Not part of the framing's reach (tree and wreath are); it was further
  out of view before the change, so not a regression. Fits the UX follow-up for the right edge.
- The "Darts night" sign shows after 18:00 on a day that isn't a darts day. That was already so
  (`dartsDaySign`), not this change.
- `src/routeTree.gen.ts` shows as changed in the working copy: line endings only (no
  difference with `--ignore-cr-at-eol`); not committed.

### Verdict: PASS

## Log

- 2026-11-30 ux-designer: reviewed: PASS (two non-blocking follow-ups: square windows prefer the books; fireplace under the zoom buttons at 1280x800)
- 2026-11-30 tester: passed (local only; not pushed, per Hanna's say-so)
