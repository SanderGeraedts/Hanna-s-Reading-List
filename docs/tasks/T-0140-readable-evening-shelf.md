---
id: T-0140
title: "Make the spines readable in the evening room, and keep it cosy"
description: "In the room's evening look (Day & night, 19:00–07:00) the dark spines, their titles and the books on the lower shelves are lifted by the evening light itself, so every title reads on her phone while the room stays clearly dimmer and warmer than by day; checked by a test on the evening light and by measured screenshots at phone size."
status: Doing
size: small
depends_on: []
decisions: [D-0045, D-0027, D-0022, D-0020, D-0087, G-0019]
raised_on: 2026-11-28
done_on: ""
result: []
---

# Goal

Hanna, with a phone screenshot of the live shelf at 20:54 (Android Chrome): "The dark mode is
too dark to read the spines and see the books, fix". The 3D room was in its evening look
(D-0045 §3, Day & night by the device's clock, 19:00–07:00). The dark spines (deep red, brown,
dark green, navy) and their gold and cream titles are hard to read, the wood is dark, and the
books on the lowest shelf in view are nearly black. The nooks and the plush toys are fine.

She wants the shelf readable in the evening **and still cosy**: the evening stays visibly
warmer and dimmer than the day; only the books and the bookcase come back up enough to read.

Why it is dark today (for the developer, not a prescription of numbers):

- `roomLight(true)` in `src/lib/roomExtras.ts` gives `{ dim: 0.34, key: 0.62 }`. In `Lights`
  (`src/components/BookshelfScene.tsx`) `dim` scales the hemisphere and ambient fill and `key`
  the one directional light. On a **phone only the key light exists** (no lamp, no viewer light,
  D-0045 §3), so the fill at 0.34 is almost all a lower shelf gets: the shelf board above
  shadows it from the key light, and the hemisphere's ground colour (`#4a2f1e`) is dark brown.
- ACES tone mapping (`toneMapping: ACESFilmicToneMapping`) pulls dark colours down further, so a
  dark spine times a low light lands near black, and its gold or cream ink loses its contrast
  with it (a uniform dimming lowers the WCAG ratio: `(L1·f+0.05)/(L2·f+0.05)` falls as `f` falls).

# Done when

1. **A test on the evening light** (in `src/lib/roomExtras.test.ts` or `src/lib/colours.test.ts`)
   that fails on today's numbers and passes after. It uses a small pure function the developer
   adds next to `roomLight` (for example `spineLightFactor(night, lite)`) that sums the light a
   spine face facing the camera gets **on a phone** (hemisphere + ambient + key, from the same
   values `Lights` uses, so the test and the scene cannot drift apart), and asserts:
   - in the evening a spine gets **at least 70 %** of its daytime light, for a spine in the key
     light and for one in the shadow of the shelf above (fill only);
   - for each of the darkest spines in the app's spine palette and the four from her screenshot
     (deep red, brown, dark green, navy), its title ink (`spineColours(bg).ink` and the gold
     bands, from `src/components/textures.ts`) against the spine, both multiplied by the evening
     factor, is **at least 4.5:1**;
   - the evening is still evening: the light in the key light stays **at most 85 %** of the
     day, and the light colours stay the warmer evening ones (the cosy part is the warmth and the
     glowing lamp and fairy lights, D-0045 §3, more than the darkness).
   The existing "the evening light" test (`night.key < 1`, `night.dim < 0.5`) is updated to the
   new rule, not deleted.
2. **Measured screenshots at phone size**, in `docs/tasks/T-0140-screens/`: the shelf at 390×844
   with demo books only (G-0019: `pnpm run preview` without `POCKETBASE_URL`, the clock pinned
   with `scripts/measure-shelf.mjs --clock=21` or the same pinning), **before and after** at
   21:00 and after at 13:00, on walnut and ebony wood and both wallpapers. On the after-evening
   shot the tester reads the drawn pixels (as T-0096 did) for a deep red, a brown, a dark green
   and a navy spine, one of them on the lowest shelf in view, and writes in *Test*: title ink vs
   spine **at least 3:1** on the rendered pixels (small antialiased letters measure lower than
   their colours), and the spine vs the bookcase behind it visibly apart (**at least 1.5:1**).
   The 13:00 shot looks as it does on `main` today (the day is not changed).
3. `pnpm test` and `pnpm run build` pass; `scripts/measure-shelf.mjs --clock=21 --views=phone`
   shows **no more draw calls and no extra light** on a phone than on `main` (D-0045 §3, §6).
4. The UX designer's review after the build confirms it still reads as a cosy evening.
5. Hanna confirms on her phone, in the evening, that she can read the spines and see the books.

# Notes

- **What must change:** only the evening light, and if that is not enough, the spine ink.
  - First, `roomLight(true)` and the night branch of `Lights`: lift the **fill** (hemisphere and
    ambient, which is what reaches the lower shelves and is the only fill a phone has) well above
    0.34, and consider a lighter hemisphere ground colour at night so shadowed spines are not lit
    from dark brown. The key light may come up too. The light colours stay warm (`#ffc98f`,
    `#ffc287` or close). Lifting the fill more than the key evens out the light between the
    top and the bottom shelves while the room keeps its evening warmth.
  - Only if the test's 4.5:1 cannot be reached by light alone: adjust `inkFor` /
    `spineColours` in `src/components/textures.ts` (a lighter cream, a brighter gold band on a
    dark spine). That changes the day look too, so check the day shot against `main`.
- **What must not change:** no extra light on a phone and no new draw calls (D-0045 §3, §6);
  no spine is recoloured, `book.color` stays hers (D-0027); her chosen wood and wallpaper stay
  as they are, only the light on them changes (D-0022); the day look; the pages' night mode
  (D-0085) is a separate thing and untouched; the nooks and plush toys already read fine.
- **No new decision is needed:** D-0045 §3 asks for "a warm, dim evening" in which the spines
  still read (its own code comment says so); this task tunes the numbers inside that rule. If
  the developer finds the only way is a self-lit spine (an evening emissive floor on books),
  stop and send it back to the architect first: that touches `src/components/BookMesh.tsx`,
  where T-0138 works.
- **Overlap with T-0138 (shelf nudges, branch `T-0138-shelf-nudges`, D-0106):** it adds a warm
  glow on books she is reading, through the books' emissive in `BookMesh.tsx` (`bookLight` and
  the per-frame material update), and touches `BookshelfScene.tsx`, `room.ts` and
  `scripts/measure-shelf.mjs`. Keep this task to `roomExtras.ts`, the `Lights` component and, if
  needed, `textures.ts`; do not touch `BookMesh.tsx`. Whichever merges second rebases; after both
  are in, check once that the reading glow still shows in the brighter evening.
- Earlier work to read: T-0096 (readable text on the shelf: how the text was measured on the
  running app) and T-0115 / D-0087 (readable on every page; `scripts/measure-contrast.mjs`).
  Those covered text over the room, not the spines themselves.
- Files: `src/lib/roomExtras.ts` (+ test), `src/components/BookshelfScene.tsx` (`Lights`),
  possibly `src/components/textures.ts` and `src/lib/colours.test.ts`.

# Design

Small task: no design before the build. What she sees is in *Done when*: in the evening the
spines and their titles read on her phone, the lower shelves are no longer near black, and the
room is still warmer and dimmer than by day.

# Test

# Log

- 2026-11-28 architect: raised from Hanna's evening screenshot (spines too dark to read); evening light lifted within D-0045 §3, no new decision; overlap with T-0138 noted (stay out of BookMesh.tsx); size small.
- 2026-11-28 developer: evening light lifted in `roomLight(true)` (fill 0.34 → 0.82, key 0.62 → 0.92) with a lighter, warm night ground (`#8c6234`) and warmer night sky and viewer light; the light numbers moved into `ROOM_LIGHTS` / `roomLightColours` in `roomExtras.ts`, which `Lights` now reads, and `spineLightFactor(night, lite, shadowed)` adds them up for a spine facing the camera. Light alone could not reach 4.5:1 for the gold bands (the gold is 3.08:1 on the brown `#8a5a2b` and 3.97:1 on the green `#2f5d46` even by day), so `spineColours` now picks the usual gold where it reads 4.5:1 at 70 % light and otherwise a paler gold, only as pale as needed (`PALE_GOLD #fff1c2`): navy and charcoal keep `#dcb767`, deep red gets `#e0bd70`, blue `#e3c379`, green `#eed495`, purple/teal `#f1da9e`, brown `#fcebb9`, sienna `#fff1c2`. **That changes the day look of the bands on those spines** (the title ink, spine colours, wood and wallpaper are unchanged); the UX designer should judge it on the 13:00 shots. `BookMesh.tsx` untouched. Check: the new tests fail on the old numbers (3 failed: fill, 70 % and 4.5:1 tests; with the old gold only "bands on #7a2e2e: 4.43") and pass now (`roomExtras.test.ts` + `textures.test.ts`: 18 passed). Phone factors: key light 0.773, shadowed 0.814 (desktop 0.791 / 0.818). `pnpm test`: 2893 passed, 22 skipped on a quiet run (two later runs on the busy machine had timing-only failures in `shelfLayout`, `worldPath`, `netlify-ignore`, different each run, none touching this change). `pnpm run build` passes, `tsc --noEmit` clean. `measure-shelf --clock=21 --views=phone`: draws per frame 95/94/95/94 on `main` and 95/94/95/94 on this branch, no new light. Screens in `T-0140-screens/` (`shoot.mjs` makes them, `measure.mjs` reads the drawn pixels): before/after 21:00 and before/after 13:00 on walnut and ebony, lavender and midnight. Drawn pixels, title ink (97th percentile) vs spine (median), before → after at 21:00: deep red 3.75 → 4.92, brown 3.31 → 3.78, green 4.01 → 5.57, navy 4.43 → 7.13 (top shelf); lowest shelf in view deep red 3.89 → 5.26, brown 3.89 → 4.46, green 3.95 → 5.47, blue 5.29 → 7.15; ink luminance 0.186 → 0.350 (day 0.437). 13:00 measures the same as before. For the architect: the spine vs bookcase **1.5:1** in *Done when* 2 is not reached by the darkest spines and was not on `main` by day either (walnut, median pixels: deep red 1.28, green 1.15, navy 1.15 at 21:00; by day on `main` deep red 1.32, navy 1.16; brown 1.75; on ebony deep red 1.55, navy 1.05): a dark spine on dark wood is as far apart as their colours allow, and light scales both. `result` gets the PR address with the tester's commit (one push, to save build minutes).
