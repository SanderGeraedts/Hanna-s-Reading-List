---
id: T-0140
title: "Make the spines readable in the evening room, and keep it cosy"
description: "In the room's evening look (Day & night, 19:00–07:00) the dark spines, their titles and the books on the lower shelves are lifted by the evening light itself, so every title reads on her phone while the room stays clearly dimmer and warmer than by day; checked by a test on the evening light and by measured screenshots at phone size."
status: Done
size: small
depends_on: []
decisions: [D-0045, D-0027, D-0022, D-0020, D-0087, G-0019]
raised_on: 2026-11-28
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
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
   their colours); the spine's drawn brightness (median relative luminance) at 21:00 **at least
   70 %** of the same spine's at 13:00 on `main`, so the books are seen and the lowest shelf is
   no longer near black; and spine vs the bookcase behind it at 21:00 **at least 0.88 × the same
   spine on the same wood at 13:00 on `main`**, on every wood and wallpaper shot. The 13:00 shot looks as it does on `main` today apart from the paler gold
   bands on some spines, which the UX designer judges.
   *(Revised 2026-11-28 by the architect: the first version asked spine vs bookcase ≥ 1.5:1.
   The developer measured that a dark spine on dark wood never reaches it, not even by day on
   `main` (walnut: navy 1.16, deep red 1.32; ebony: navy 1.05), because light raises both
   together; only recolouring a spine (D-0027 forbids it) or drawing an edge could. So the
   evening is held to the day instead. Telling dark spines apart from dark wood, by day and by
   night, is out of scope here; if Hanna still finds those books hard to see, a follow-up task
   can give spines a subtle edge or rim.)*
   *(Revised again 2026-11-28 by the architect: 0.95 × became 0.88 ×. On near-black wood a
   spine must keep about 90 % of its daytime light to keep 0.95 × its daytime ratio, which
   breaks the 85 % evening cap of check 1. The cap stays, so the evening still feels like an
   evening (D-0045 §3), and the measured worst case is 0.89 × (brown on ebony). Her complaint
   was reading the titles and seeing the books, which the 3:1 and 70 % checks hold.)*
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

## Review after the build (2026-11-28, ux-designer)

Looked at: the developer's before/after shots in `T-0140-screens/` (21:00 and 13:00, walnut and
ebony, lavender and midnight), and my own shots of this branch on a local dev server (no
account server, 60 demo books in the dark spine colours, 390×844 at 2×, clock pinned to 21:00
and 13:00, walnut/lavender and ebony/midnight). Netlify had no build minutes, so there is no
preview. Hanna's own 20:54 screenshot was not available to me; I compared against her words
as the task quotes them ("too dark to read the spines and see the books").

| What she should see | Result | Verdict |
|---|---|---|
| Titles read on the dark spines at 21:00 (deep red, brown, dark green, navy) | Every title and author line reads on both shelves in view, also navy and charcoal on the lower shelf. Before, the ink sat in near-black spines; now the spine colour is clearly there and the gold/cream lettering stands off it | matches |
| The books are seen, the lower shelf is not near black | The lower shelf is as legible as the top one; the shadow under the shelf board is soft, not a black band. The 3D area's mean brightness at 21:00 is 77 % of 13:00 on walnut and ebony (my shots and the developer's agree: walnut 0.062 vs 0.081; ebony 0.041 vs 0.054). Before it was 38 % | matches |
| Still a cosy evening, visibly different from day | Yes, by warmth more than darkness: the wood turns from brown to a reddish amber, the lavender wall to peach, the koala and fox to a warm tan; the fairy lights glow. Red/blue balance of the room 3.4 at 21:00 vs 2.4 at 13:00. It is dimmer only a little (about a quarter), so the evening is a warm glow rather than a dark room. That is what the task asks (warmth and lights over darkness, D-0045 §3), and at a glance nobody would take the 21:00 shot for daytime | matches |
| 13:00 looks as on `main` apart from the gold bands | Whole-room brightness and colour at 13:00 are the same before and after (walnut 0.0803 → 0.0806, ebony 0.0536 → 0.0539). Wood, wallpaper, spine colours and title ink are unchanged | matches |
| Paler gold bands on some spines (judgement asked) | On brown, sienna, green, purple and teal the bands and title gilt are a little paler, more cream-gold than ochre; deep red barely, navy and charcoal not at all. They still read as gilt, sit with the cream title ink, and look deliberate side by side. Nobody would see it as a change of her books' colours (D-0027 holds: no spine changes colour). **Acceptable** | accepted |
| Nooks, plush toys, header and buttons | Unchanged and fine in both looks; the header text over the room still reads | matches |

Not blocking, for a possible follow-up (already out of scope per *Done when* 2): on ebony,
the navy and charcoal spines are hard to tell apart from the dark bookcase behind them, by day
as much as at night. Their titles read; it is the book's edge that disappears. If Hanna mentions
it after her phone check, a subtle spine edge or rim is the follow-up the architect named.

**Verdict: matches.** Nothing to fix before the tester. Item 5 (Hanna on her phone in the
evening) stays open.

## Second review, of the fixed build (2026-11-28, ux-designer)

This review is of commit 33c72d9 (evening light made less orange to pass the brightness checks), using the
tester's shots of this branch (390×844, demo books, 21:00 and 13:00). The first review above
is superseded on the "cosy evening" point.

| What she should see | Result | Verdict |
|---|---|---|
| Titles read, books seen at 21:00 | Yes, on both shelves, on walnut and ebony; better than the first build for green, navy and blue | matches |
| Still a cosy evening, visibly different from day | **No.** On walnut/lavender, 21:00 and 13:00 are hard to tell apart side by side: the koala is grey in both (it was warm tan in the first build), the wall and wood barely shift. Room: 85 % of day brightness, red/blue 2.68 vs 2.42 (1.11× the day; the first build, which read as evening, had 1.42×). Ebony/midnight still reads as evening, but mostly because of its dark wallpaper | **must fix** |
| 13:00 unchanged, gold bands | As in the first review | matches |

**Direction for the developer.** Keep the light on the spines as it is now, because it passes every
brightness check. Bring the evening back through warmth that does not take light off the spines:

1. **A warm evening tint over the 3D room, outside the scene.** For example, a layer over the
   canvas only at night, with `pointer-events: none`, in a warm amber (around `#ffb070`), blended
   with `soft-light` or `multiply` at low strength. Make it a little stronger towards the corners and the
   top, and lightest over the middle of the shelves. It adds no light and no draw call (D-0045
   §3, §6), recolours no spine (D-0027) and leaves her wood and wallpaper as chosen (D-0022);
   only the evening glow over them changes. A tint like this takes more off neutral dark wood
   than off a warm brown spine, so it should not hurt brown-on-ebony (now 0.89×, 0.88×
   needed). It does take some blue off the green and navy spines, so re-measure those against the 70 % floor.
2. **Warmer, brighter fairy lights:** a deeper amber on the bulbs (emissive colour and
   strength only, no new meshes or lights), so they read as the evening's light source.
3. Do **not** go back to an orange key or fill light; that is what made green and blue spines too dim.

**Check for the tester (in addition to the existing ones, which must still pass):** on the
21:00 phone shots, the 3D room's red/blue ratio is **at least 1.3×** the 13:00 ratio on
walnut/lavender and on ebony/midnight (measured over the room area, as here). Side by side
with 13:00, the koala and the wall look visibly warmer. The 13:00 shot does not change.

**Verdict: fix.** Back to the developer with the points above.

## Third review, of the glow build (2026-11-29, ux-designer)

This review is of commit fead86d (night-only amber glow and dusk layer over the room, deeper amber
fairy lights), using the developer's new `after-*` shots. I placed 13:00 and 21:00 side by side and measured
them over the room area as in the second review.

| What she should see | Result | Verdict |
|---|---|---|
| Titles read, books seen at 21:00 | Every title and author line reads on both shelves, including navy, green and charcoal on the lower shelf and on ebony. Room brightness is 87 % of 13:00 on walnut (0.0697 vs 0.0805) and 85 % on ebony (0.0457 vs 0.0539) | matches |
| A cosy evening, clearly not daytime | Yes. The koala and fox turn warm tan, the lavender wall glows peach, the wood deepens to amber-red, and the bulbs are amber points of light rather than white dots. Red/blue is 3.69 vs 2.42 on walnut (1.52×) and 3.02 vs 1.94 on ebony (1.56×), above the 1.3× asked for. It reads as a lamp-lit room, not a darkened one | matches |
| Header, filters and buttons over the room | Unchanged. The glow stays on the room; the header text and the zoom buttons read as before | matches |
| 13:00 | Same as before (walnut 0.0805, red/blue 2.42; ebony 0.0539, 1.94); only the paler gold bands, accepted in the first review | matches |

The dark spines on ebony still blend into the bookcase. That is the out-of-scope follow-up noted
in the first review, and it does not block this task.

**Verdict: matches.** On to the tester. Item 5 (Hanna on her phone in the evening) stays open.

# Test

## 2026-11-28 tester: sent back (Done when 2 not met: green, navy and blue spines too dim, spine vs bookcase below the day)

Branch `T-0140-readable-evening-shelf` at `dd2fb30` (local; the code is `3d6858b`, the last
push; the two later commits change only this file). Clean install, no `POCKETBASE_URL` in the
environment, no `.env`, `.netlify` not linked to a site.

**CI (PR #299, run 46188710169, head `3d6858b`):** `checks / checks` success, attempt 1 (no
re-run). Vitest `Test Files 231 passed | 2 skipped (233)`, `Tests 2893 passed | 22 skipped
(2915)`, no retries configured or reported. `e2e` and `shards` skipped, as on every run
(the project passes no e2e command). Netlify deploy preview ready.

**Commands run here:**

| Command | Output |
|---|---|
| `CI=true pnpm install --frozen-lockfile` | `Done in 13.7s` |
| `pnpm exec vitest run src/lib/roomExtras.test.ts src/components/textures.test.ts src/lib/colours.test.ts` | `Test Files 3 passed (3)`, `Tests 106 passed (106)` |
| same four files incl. `cover.test.ts`, `--maxWorkers=4`, 5 times | `Tests 115 passed (115)` every time |
| the new tests on the old light numbers (`roomLight` 0.34/0.62 and the old ground colour put back, then restored) | `Tests 4 failed \| 9 passed (13)`: all four T-0140 tests fail, so they do test the change |
| `pnpm test` | `Test Files 231 passed \| 2 skipped (233)`, `Tests 2893 passed \| 22 skipped (2915)` |
| `pnpm run build` | first run after the clean install failed with `ERR_MODULE_NOT_FOUND` / "Het systeem kan het opgegeven pad niet vinden"; the next two runs passed (`✓ built in 2.54s`), as it does in CI. Local, not caused by this change (it touches no build file) |
| `pnpm exec harness check` | `✓ tasks: 99 tasks, index in step`, `✓ decisions: 93 records, index complete, 4 overrules valid`, `✓ engineers`, `✓ generated files: current` |
| `node scripts/measure-shelf.mjs --clock=21 --views=phone` (local dev server), `main` code vs this branch | draws per frame 95/94/95/94 on both (150 and 400 books, detailed on/off); live buffers 299/294, live textures 31, picture 13.61/13.89 MB on both. No new light in the code (`Lights` keeps the same three lights on a phone; the viewer light stays off a phone). **Passes** |

**Done when 2, repeated** with the developer's `shoot.mjs` and `measure.mjs` on a local dev
server (no account server, 60 demo books), 390×844 at 2×, clock 21:00 and 13:00, walnut and
ebony, lavender and midnight; `main` shot from the same worktree with `main`'s five source
files checked out for the shots and then restored. Spine = median relative luminance of the
spine box, ink = 97th percentile; spine vs bookcase = WCAG ratio of the spine's median and the
back panel's median next to it. ("navy low" is the blue `#2e4a7a`, the darkest blue on the
lowest shelf in view.)

Walnut / lavender (walnut / midnight is within 0.01 of it):

| Spine | ink vs spine 21:00 (≥ 3) | brightness 21:00 / 13:00 `main` (≥ 70 %) | spine vs case 21:00 | same, 13:00 `main` | ratio (≥ 0.95×) |
|---|---|---|---|---|---|
| deep red, top | 4.92 | 80 % | 1.31 | 1.35 | 0.97 |
| brown, top | 3.78 | 75 % | 1.79 | 1.99 | **0.90** |
| dark green, top | 5.57 | **63 %** | 1.17 | 1.31 | **0.89** |
| navy, top | 7.13 | **64 %** | 1.12 | 1.13 | 0.99 |
| deep red, lowest | 5.26 | 80 % | 1.20 | 1.22 | 0.98 |
| brown, lowest | 4.46 | 75 % | 1.62 | 1.78 | **0.91** |
| dark green, lowest | 5.47 | **63 %** | 1.15 | 1.27 | **0.90** |
| blue, lowest | 7.15 | **63 %** | 1.10 | 1.20 | **0.92** |

Ebony (lavender and midnight measure the same): ink and brightness as above; spine vs case
21:00 / 13:00 `main` / ratio: deep red top 1.54 / 1.65 / **0.93**, brown top 2.11 / 2.43 /
**0.87**, green top 1.38 / 1.60 / **0.86**, navy top 1.05 / 1.08 / 0.97, deep red lowest
1.44 / 1.53 / **0.94**, brown lowest 1.94 / 2.22 / **0.88**, green lowest 1.38 / 1.59 /
**0.87**, blue lowest 1.31 / 1.49 / **0.88**.

13:00 on the branch vs 13:00 on `main`: every spine's brightness 1.00×, ink ratios identical
(deep red 5.47, brown 3.88, green 5.74, navy 8.29), so the day look is unchanged apart from the
gold bands the UX designer accepted. `main` at 21:00 for reference: ink 3.31–5.29, spines at
25–33 % of the day.

**Verdict per part of Done when:**

1. Passes: the four tests fail on the old numbers and pass on the new, and repeat cleanly.
2. **Fails.** Title ink ≥ 3:1: passes on every spine (lowest 3.78, brown). Brightness ≥ 70 %:
   **fails** for dark green (63 %), navy (64 %) and blue (63 %); deep red 80 % and brown 75 %
   pass. Spine vs bookcase ≥ 0.95× the day: **fails** on 6 of 8 spines on walnut (0.89–0.92) and
   7 of 8 on ebony (0.86–0.94); only navy top and deep red on walnut stay above it.
3. Passes (tests, build, no extra draw calls or light).
4. UX review is in (matches).
5. Open for Hanna, after the merge.

**How to see it:** run the dev server without `POCKETBASE_URL`, then
`node docs/tasks/T-0140-screens/shoot.mjs --url=<server> --label=after --clock=21` and the
same with `--clock=13` on `main`, and `node docs/tasks/T-0140-screens/measure.mjs <the 16
pngs>`; compare each spine's `spine` value at 21:00 with the same spine on `main` at 13:00.

**Why, as far as the pixels show** (for the developer, not a fix): the cool spines lose more
than the light does. `spineLightFactor` adds up the *luminance* of each light's colour (0.773 on
a phone), but the evening lights are orange, and an orange light on a green or blue surface
gives back less than its luminance suggests (red and brown spines get 75–80 %, green and blue
63 %). The test in Done when 1 cannot see this because it never multiplies the light's colour
with the spine's. The warm wood behind gains relative to the cool spines in the same way, and
at these very low luminances WCAG's 0.05 flare term also makes any dimming lower the ratio, so
the 0.95× on ebony is tight even for deep red (0.93). Ways forward are the developer's and the
architect's to choose (a less orange or brighter evening fill on the spines, or a revised
check); this tester only reports that the written check is not met.

Tried besides: the day look (unchanged, above); the walnut-midnight result once came out
wrong because older images in the scratch folder were read with it; re-measured with only the
16 shots, and those are the numbers above.

## 2026-11-28 tester, re-test after the send-back: measured checks pass; held for a new UX review

Re-checked what was sent back: the developer's fix `33c72d9` (light counted colour by colour,
less orange, fill 0.95, key 0.78) and the architect's revised check `9bbb601` (spine vs
bookcase ≥ 0.88× the day). Local only, not pushed, so **CI has not run on this code**; the
last CI run (`3d6858b`) is the first build. No package files changed, so no reinstall. `main`'s
lighting files are unchanged since my first shots (`git diff 3e47b10 origin/main` on
`BookshelfScene.tsx`, `textures.ts`, `roomExtras.ts`, `cover.ts`, `BookMesh.tsx`, `room.ts`:
empty), so the `main` shots and draw counts above still hold and were not repeated.

| Command | Output |
|---|---|
| affected tests (`roomExtras`, `textures`, `colours`, `cover`), `--maxWorkers=4`, 3 times | `Tests 115 passed (115)` each time |
| `pnpm test` | `Test Files 231 passed \| 2 skipped (233)`, `Tests 2893 passed \| 22 skipped (2915)` |
| `pnpm run build` | exit 0, `✓ built in 898ms` |
| `pnpm exec harness check` | `✓ tasks: 99 tasks, index in step`, `✓ decisions: 93 records, index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current` |
| `measure-shelf --clock=21 --views=phone` (branch; `main` above) | draws per frame 95/94/95/94, live buffers 299/294, textures 31, picture 13.61/13.89 MB: the same as `main`. Same three lights in the code. **Passes** |

Done when 2 on the drawn pixels (dev server on a free port, no account server; `shoot.mjs` at
21:00 and 13:00 on the branch, `measure.mjs`, against my `main` 13:00 shots). Walnut /
lavender; walnut / midnight within 0.02:

| Spine | ink vs spine (≥ 3) | brightness vs 13:00 `main` (≥ 70 %) | spine vs case 21:00 / 13:00 `main` (≥ 0.88×) |
|---|---|---|---|
| deep red, top | 5.31 | 80 % | 1.33 / 1.35 = 0.99 |
| brown, top | 3.94 | 80 % | 1.88 / 1.99 = 0.94 |
| dark green, top | 5.68 | 76 % | 1.27 / 1.31 = 0.97 |
| navy, top | 7.61 | 75 % | 1.09 / 1.13 = 0.96 |
| deep red, lowest | 5.65 | 81 % | 1.21 / 1.22 = 0.98 |
| brown, lowest | 4.64 | 80 % | 1.68 / 1.78 = 0.94 |
| dark green, lowest | 5.59 | 76 % | 1.22 / 1.27 = 0.96 |
| blue, lowest | 7.28 | 76 % | 1.16 / 1.20 = 0.97 |

Ebony (lavender and midnight within 0.01): spine vs case 0.93, **0.89** (brown top), 0.92,
0.99, 0.94–0.95, 0.90–0.91, 0.92, 0.93. Ink and brightness as on walnut. 13:00 on the branch
vs `main`: every spine 1.00×. **Done when 1, 2 and 3 pass** (0 of 32 measurements below their
mark; worst brown on ebony at 0.89× against 0.88×, which leaves little room).

**Held on Done when 4 (UX review):** the review in *Design* was made on the first build and
describes it ("the wood turns from brown to a reddish amber, the lavender wall to peach …
red/blue balance 3.4 at 21:00 vs 2.4 at 13:00"). The fix changed exactly that. Measured over
the 3D area (mean linear luminance and red/blue, rows 470–1570 of the 2× shots):

| | brightness vs 13:00 `main` | red/blue (13:00 `main`: walnut 2.36, ebony 2.16) |
|---|---|---|
| first build (reviewed) | walnut 80 %, ebony 81 % | 3.59, 3.12 |
| this fix | walnut 87 %, ebony 88 % | 2.61, 2.37 |

Side by side, the 21:00 and 13:00 shots of this build are now hard to tell apart (the wall a
little peachier, the wood a little redder). Hanna asked for the shelf to be readable **and
still cosy**, with the evening visibly warmer and dimmer than the day. Whether this still reads
as an evening is the UX designer's call, not the tester's, and the review on record does not
cover this build. Next: the UX designer reviews `33c72d9` (shots in `T-0140-screens/after-*`).
If it matches, the tester only checks that the review is there and CI on the push is green
with no retry, then passes; if not, it goes back to the developer for a warmer evening within
the measured margins.

**Also before the push:** the branch no longer merges cleanly with `main` (`7f864a2`, T-0134
merged meanwhile): conflicts only in `docs/lessons.md` (both added a line) and
`docs/tasks/index.md` (generated; regenerate after the rebase).

## 2026-11-29 tester, re-test of the glow build: passed locally

Re-checked the glow build `fead86d` (night-only `EveningGlow` layers over the canvas, amber
fairy lights; spine light unchanged from `33c72d9`), the third UX review `8db7303` (matches)
and the merge of `main` `84df6ca`. The branch now merges cleanly with `origin/main` (`7f864a2`).
Local only: **CI has not run on this code yet** (last CI run was on `3d6858b`).

| Command | Output |
|---|---|
| `CI=true pnpm install --frozen-lockfile` | `Done in 10.1s` |
| `EveningGlow.test.tsx` + `roomExtras`, `textures`, `colours`, `cover` tests, `--maxWorkers=4`, 3 times | `Tests 118 passed (118)` each time |
| `pnpm test` | `Test Files 236 passed \| 2 skipped (238)`, `Tests 2948 passed \| 22 skipped (2970)` |
| `pnpm run build` | exit 0, `✓ built in 1.01s` |
| `pnpm exec harness check` | `✓ tasks: 100 tasks, index in step`, `✓ decisions: 94 records, index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current` |
| `measure-shelf --clock=21 --views=phone` (branch) | draws per frame 95/94/95/94, live buffers 299/294, textures 31, picture 13.61/13.89 MB: identical to `main` (above). The glow is HTML over the canvas: no light, no draw call |

Drawn pixels: my own shots of this build (dev server on a free port, no account server,
`shoot.mjs` at 21:00 and 13:00), measured with the updated `measure.mjs` against my `main` 13:00
shots (`main`'s lighting files are unchanged since then).

| Spine (walnut; midnight within 0.01) | ink vs spine (≥ 3) | brightness vs 13:00 `main` (≥ 70 %) | spine vs case, ×day (≥ 0.88) walnut / ebony |
|---|---|---|---|
| deep red, top | 4.44 | 103 % | 0.99 / 1.01–1.02 |
| brown, top | 3.37 | 92 % | 0.92–0.93 / 0.95 |
| dark green, top | 5.09 | 85 % | 0.91–0.92 / 0.94 |
| navy, top | 6.93 | 96 % | 1.03 / 0.99–1.00 |
| deep red, lowest | 4.79 | 106 % | 1.00–1.01 / 1.03 |
| brown, lowest | 3.96 | 93 % | 0.94 / 0.96–0.97 |
| dark green, lowest | 5.06 | 85 % | 0.91–0.92 / 0.94 |
| blue, lowest | 6.37 | 86 % | 0.93 / 0.95 |

Room over the 3D area (mean luminance, red/blue):

| | 13:00 `main` | 13:00 branch | 21:00 branch | red/blue 21:00 ÷ 13:00 (≥ 1.3) |
|---|---|---|---|---|
| walnut / lavender | 0.0957, 2.36 | 0.0967, 2.39 | 0.0835, 4.11 | 1.74 |
| walnut / midnight | 0.0646, 2.89 | 0.0651, 2.90 | 0.0592, 4.84 | 1.67 |
| ebony / lavender | 0.0856, 1.92 | 0.0859, 1.92 | 0.0724, 3.20 | 1.67 |
| ebony / midnight | 0.0546, 2.16 | 0.0548, 2.15 | 0.0480, 3.42 | 1.58 |

13:00 unchanged: every spine 1.00× of `main`, room within 1 % and red/blue within 0.03 (the
evening layers are not drawn by day). The evening is 87–92 % as bright as the day and clearly
warmer. All 32 spine measurements and all four room ratios pass.

Tried besides: at 21:00 on a phone, `elementFromPoint` through the glow finds the canvas on
the shelf and the buttons over it (zoom, Add), and tapping a spine opens its book panel; the
header, filters and zoom buttons look as by day in the 21:00 shot. The glow layers are
`aria-hidden` (tested).

**Verdict: passed** for Done when 1–4. Item 5 (Hanna on her phone in the evening) remains, so
the task stays *Doing*. Per the standing rule for this session the result is committed locally
only: not pushed, not marked ready. Before merging, CI must run green on the push with no
retry.

# Log

- 2026-11-28 architect: raised from Hanna's evening screenshot (spines too dark to read); evening light lifted within D-0045 §3, no new decision; overlap with T-0138 noted (stay out of BookMesh.tsx); size small.
- 2026-11-28 developer: evening light lifted in `roomLight(true)` (fill 0.34 → 0.82, key 0.62 → 0.92) with a lighter, warm night ground (`#8c6234`) and warmer night sky and viewer light; the light numbers moved into `ROOM_LIGHTS` / `roomLightColours` in `roomExtras.ts`, which `Lights` now reads, and `spineLightFactor(night, lite, shadowed)` adds them up for a spine facing the camera. Light alone could not reach 4.5:1 for the gold bands (the gold is 3.08:1 on the brown `#8a5a2b` and 3.97:1 on the green `#2f5d46` even by day), so `spineColours` now picks the usual gold where it reads 4.5:1 at 70 % light and otherwise a paler gold, only as pale as needed (`PALE_GOLD #fff1c2`): navy and charcoal keep `#dcb767`, deep red gets `#e0bd70`, blue `#e3c379`, green `#eed495`, purple/teal `#f1da9e`, brown `#fcebb9`, sienna `#fff1c2`. **That changes the day look of the bands on those spines** (the title ink, spine colours, wood and wallpaper are unchanged); the UX designer should judge it on the 13:00 shots. `BookMesh.tsx` untouched. Check: the new tests fail on the old numbers (3 failed: fill, 70 % and 4.5:1 tests; with the old gold only "bands on #7a2e2e: 4.43") and pass now (`roomExtras.test.ts` + `textures.test.ts`: 18 passed). Phone factors: key light 0.773, shadowed 0.814 (desktop 0.791 / 0.818). `pnpm test`: 2893 passed, 22 skipped on a quiet run (two later runs on the busy machine had timing-only failures in `shelfLayout`, `worldPath`, `netlify-ignore`, different each run, none touching this change). `pnpm run build` passes, `tsc --noEmit` clean. `measure-shelf --clock=21 --views=phone`: draws per frame 95/94/95/94 on `main` and 95/94/95/94 on this branch, no new light. Screens in `T-0140-screens/` (`shoot.mjs` makes them, `measure.mjs` reads the drawn pixels): before/after 21:00 and before/after 13:00 on walnut and ebony, lavender and midnight. Drawn pixels, title ink (97th percentile) vs spine (median), before → after at 21:00: deep red 3.75 → 4.92, brown 3.31 → 3.78, green 4.01 → 5.57, navy 4.43 → 7.13 (top shelf); lowest shelf in view deep red 3.89 → 5.26, brown 3.89 → 4.46, green 3.95 → 5.47, blue 5.29 → 7.15; ink luminance 0.186 → 0.350 (day 0.437). 13:00 measures the same as before. For the architect: the spine vs bookcase **1.5:1** in *Done when* 2 is not reached by the darkest spines and was not on `main` by day either (walnut, median pixels: deep red 1.28, green 1.15, navy 1.15 at 21:00; by day on `main` deep red 1.32, navy 1.16; brown 1.75; on ebony deep red 1.55, navy 1.05): a dark spine on dark wood is as far apart as their colours allow, and light scales both. `result` gets the PR address with the tester's commit (one push, to save build minutes).
- 2026-11-28 architect: Done when 2 revised: spine vs bookcase >= 1.5:1 replaced by "evening no worse than day on main (>= 0.95x)" plus spine brightness at 21:00 >= 70% of 13:00 on main; dark spine vs dark wood (also low by day) is out of scope, a possible follow-up with a spine edge; still small.
- 2026-11-28 ux-designer: reviewed: matches (titles read at 21:00 on both shelves in view, evening at ~77 % of day brightness and clearly warmer, 13:00 unchanged apart from paler gold bands, accepted; dark spines on ebony still blend with the case, a possible follow-up, not blocking)
- 2026-11-28 tester: sent back: Done when 2 not met on the drawn pixels: at 21:00 the dark green, navy and blue spines keep only 63–64 % of their 13:00 brightness on `main` (≥ 70 % asked), and spine vs bookcase falls to 0.86–0.94× the day on most spines (≥ 0.95× asked); title ink ≥ 3:1, the tests, build, harness check and draw calls pass. The warm evening light dims cool spines more than `spineLightFactor` (light luminance only) predicts. Back to the developer.
- 2026-11-28 developer (send-back): `spineLight` now multiplies each light's colour with the spine's colour, channel by channel, so an orange light on a green or blue spine counts for what it gives back; the 70 % test checks every palette spine and the four from her screenshot in their own colour, at **80 %** in the sum because the tone mapping took about another tenth off dark colours on the drawn pixels (sum 0.87/0.82/0.74 for red/brown/green on the first build, drawn 0.80/0.75/0.63). Evening lights made less orange but still warmer than by day (key `#ffd8aa`, ambient `#ffd5a8`, sky `#ffe2c2`, ground `#906a38`), fill 0.95, key 0.78: on a phone the light in the key light is 84.9 % of the day (cap 85 %), dark spines 83–88 % in the sum. The test fails on the first build's lights (green `#2f5d46` 0.737) and passes now (`roomExtras` + `textures` + `cover`: 27 passed); `pnpm test` 2893 passed, 22 skipped; build and `tsc` pass. Re-shot the eight after screens (`shoot.mjs`), measured against `main` at 13:00 (`measure.mjs`): **brightness 75–81 % on every spine, all four woods/wallpapers (was 63–80 %); ink vs spine 3.94–7.61**. **Spine vs bookcase is still below 0.95× the day:** walnut passes except brown (top 0.92/0.93, lowest 0.94 on midnight); ebony 0.89–0.95 (navy top 0.99, deep red lowest 0.94–0.95, green 0.92, brown 0.89–0.91). This part cannot be met under the 85 % cap of *Done when* 1: on near-black ebony the WCAG flare term means a spine must keep about 90 % of its daytime brightness to keep 0.95× its daytime ratio (brown: (0.08f+0.05)/(0.003f+0.05) ≥ 0.95 × 2.43 needs f ≥ 0.91), which is the day's light. Back to the architect: lift the 85 % cap (evening nearly as bright as the day), or hold spine vs bookcase to a lower share on dark wood. Local commit only; `measure-shelf` not re-run (only light numbers and colours changed, the same three lights).
- 2026-11-28 architect: Done when 2 revised again: spine vs bookcase at 21:00 >= 0.88x the day on main (was 0.95x), since 0.95x on near-black wood needs about 90% of the day's light and the 85% evening cap stays (D-0045 §3); worst measured 0.89x; spine-edge follow-up still out of scope; still small. Back to the tester.
- 2026-11-28 tester: re-test after the send-back: Done when 1–3 pass (brightness 75–81 %, ink 3.94–7.61, spine vs case 0.89–0.99× against 0.88×, tests, build, harness check, draw calls as on `main`); not passed yet: held for a new UX review, because the fix made the evening 87 % as bright as the day and nearly as neutral (red/blue 2.61 vs 2.36) and the review on record describes the first, more orange build. Rebase on `main` needed (docs-only conflicts) before the push. Next: ux-designer.
- 2026-11-28 ux-designer: reviewed: fix (fixed build 33c72d9: spines read, but 21:00 looks almost like 13:00, red/blue 1.11x day; bring the warmth back with a night-only warm tint over the canvas and warmer fairy lights, not with orange lights; new check red/blue >= 1.3x day)
- 2026-11-29 developer (second review): the spine light is unchanged. The evening's warmth comes back as two night-only layers over the canvas (`EveningGlow.tsx`, styled in `styles.css`): an amber soft-light glow (`#ffb070`-ish, alpha 0.2 over the shelves up to 0.4 in the corners, plus 0.16 from the top) and a light warm multiply "dusk" (0.18 to 0.3), both `pointer-events: none`. They add no light and no draw call, and recolour no spine, wood or wallpaper. The soft-light alone made the room as bright as the day (97 %), so the dusk layer keeps it dimmer. The fairy-light bulbs turn a deeper amber at night (`BULB_NIGHT` 1/0.6/0.2, twinkling around 0.9 instead of 0.78). The clock moved up into `BookshelfScene` so the scene and the glow share it. Merged `origin/main` (docs-only conflicts in `lessons.md` and the generated index). Re-shot the eight after-screens and measured against `main` at 13:00 (`measure.mjs` now also prints the room's mean luminance and red/blue over rows 470–1570). **Room red/blue at 21:00 vs 13:00: walnut/lavender 4.13/2.37 = 1.74×, ebony/midnight 3.42/2.16 = 1.58×** (walnut/midnight 1.67×, ebony/lavender 1.67×; at least 1.3× needed). Room brightness 85–91 % of the day. Spines: brightness 85–106 %, ink vs spine 3.37–6.93, spine vs bookcase 0.91–1.03× (at least 0.88× needed). 13:00: room 100–101 %, red/blue 1.00× (no change by day). Tests: `EveningGlow.test.tsx` (3 tests; it fails without this change because the component does not exist), affected files 32 passed; `pnpm test` 2948 passed, 22 skipped; `tsc` and build pass. `measure-shelf` not re-run: the glow is HTML, and the bulbs keep their one instanced mesh. Local commit, not pushed.
- 2026-11-29 ux-designer: reviewed: matches (glow build fead86d: titles read at 21:00, room 85-87 % of day, red/blue 1.52-1.56x day, koala/wall/bulbs visibly warm; header untouched)
- 2026-11-29 tester: passed (glow build fead86d, locally): ink 3.37–6.93, spines 85–106 % of day, spine vs case 0.91–1.03× of day, room red/blue 1.58–1.74× of 13:00, 13:00 unchanged; tests, build, harness check pass, draw calls as on `main`. Committed locally only, not pushed. Remaining: push and a green CI run without retry before marking ready; Hanna checks on her phone in the evening that she can read the spines and see the books.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
