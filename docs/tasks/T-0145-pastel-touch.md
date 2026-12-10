---
id: T-0145
title: "Bring Hanna's pastels into the app as accents"
description: "Six shared pastel colour tokens (lilac first, then pink, mint, baby blue, peach, butter yellow) used for selection, progress and highlights, readable in light and night mode."
status: Done
size: small
depends_on: []
decisions: [D-0112, D-0022, D-0027, D-0085, D-0087]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna asked (28 November 2026) for her pastel palette in the app: pastel purple/lilac as her
favourite, with pastel pink, mint, baby blue, peach and butter yellow as accents, "where you think
it would look nice and still keeps everything readable". She approves no picture beforehand; she
sees it when she tries the app locally.

Deliver it as a modest touch, not a redesign (D-0112):

1. **Shared tokens** at the top of `src/styles.css`: `--pastel-lilac`, `--pastel-pink`,
   `--pastel-mint`, `--pastel-blue`, `--pastel-peach`, `--pastel-butter`, each with a `-soft`
   wash (for backgrounds on the walnut cards), and `--pastel-ink` for text on a pastel fill. Shown
   on `/style`. Other branches (T-0137, T-0138, T-0139, T-0141, T-0144) add UI; when they are
   combined they use these names, so the names are fixed by D-0112 and must not change.
2. **Use them** where they read well:
   - the active page tab and chosen chips/filters: lilac;
   - progress bars and the challenge rings: lilac, with the other pastels rotating where several
     sit side by side;
   - the Waiting-for-you block and treats: peach and butter accents;
   - the badge backgrounds: the `-soft` washes.
   Gold stays on primary buttons and medals. The developer may leave a spot out when it does not
   read well, and says which in the *Log*.

Not part of this task: an extra lilac wallpaper in 🎨 (the default lavender wallpaper is already
lilac; another wallpaper is a separate request), book spines (D-0027), the bookcase wood and the
wallpapers (D-0022).

# Done when

- `pnpm test` passes, and `src/lib/colours.test.ts` has a case for every pastel pair the change
  uses: text on or in a pastel at least 4.5:1, rings, bars and outlines at least 3:1 against the
  card behind them, in the lavender and midnight wallpapers and in night mode (D-0085, D-0087).
  `grep -c "pastel" src/lib/colours.test.ts` prints a number above 0.
- `grep -n "^\s*--pastel-" src/styles.css` lists the six colours, their six `-soft` washes and
  `--pastel-ink`, and `/style` shows them.
- `git diff origin/main -- src/lib/room.ts src/components/` touches no spine colour, wood or
  wallpaper code (D-0022, D-0027).
- What Hanna sees, locally on `pnpm run dev`: the active page tab and chosen chips are lilac;
  progress bars and challenge rings are pastel instead of gold; Waiting for you and treats carry
  peach or butter; badges sit on a soft pastel; buttons are still gold; book spines, the wood and
  the wallpaper look exactly as before; every text is as easy to read as before, by day and in
  night mode. The UX designer confirms this in the review after the build, and Hanna confirms it
  when she tries it (Remaining).

# Notes

- Small (G-0031): a colour change within existing screens; no new collection, route or service.
  No design before the build; the UX designer reviews afterwards.
- D-0112 replaces D-0020 (gold was the one accent); D-0022 (her wood and wallpaper), D-0027
  (spines), D-0085 (night mode: cards stay dark walnut, the white pills go dark) and D-0087 (every
  page measured for readability) still hold.
- Files: `src/styles.css` (tokens at the top; `.tab.active`, `.chip`, `.progress`, `.progress-bar`,
  `.waiting-*`, `.badges-*`), `src/routes/style.tsx`, `src/lib/colours.test.ts`.
- The cards are dark walnut in every look, so pastels used as rings, bars and text sit on dark;
  pastel fills carry `--pastel-ink`. The page tabs sit on the wallpaper as white pills that go dark
  at night: check the active tab in both.
- Local only: commit on the branch, never push, open a pull request or merge (Hanna's standing
  rule for this round). Keep usage low: one build at the end.

# Design

Small task: no design before the build. Review after the build by the UX designer.

## Review after the build

Reviewed 2026-11-29 by the UX designer against *Done when*, on the developer's screenshots (demo data,
upright phone by day and in night mode on the Dashboard and Challenges, computer by day with the page
tabs) and the style rules and contrast cases in the branch.

- **Active page tab:** lilac with plum text and a plum rim on the white pill row; reads well and
  clearly stands out from the other tabs. In night mode it is covered by the contrast cases (plum on
  lilac, lilac against the dark pill row and bands), not by a screenshot.
- **Chosen chips and switches:** the dashboard switches, chips and the shelf's *All · Read · To read* switch use the
  same lilac fill with plum text.
- **Progress bars:** lilac first, then pink, mint, blue, peach, butter taking turns; each bar is
  clearly visible on its dark track, by day and at night. The page numbers under them stay cream.
- **Challenge rings:** lilac, pink and mint side by side, numbers cream and readable, the same at
  night.
- **Waiting for you:** a peach top band and a peach title; the texts and buttons in it are unchanged
  and readable.
- **Gold stays** on *+ Add*, *Save*, *Hatch*, *Maybe* and the medals; the gold of the current month
  and today's ring is kept, which is fine ("done" and "today" marks).
- **Modest:** the pastels sit only on small things (one tab, bars, rings, one band); cards, wood,
  wallpaper and spines look as before. Nothing reads worse than before.
- **Left out by the developer:** the phone's bottom bar (the open page stays bold) and the Den | Shop
  switch. Both fine: the bottom bar reads well as it is.

Not seen on a screenshot: the badges on their soft washes and the computer in night mode; the
contrast cases cover both, and Hanna's own look on her local run is the last check.

**Verdict:** matches; to the tester.

# Test

Tested 2026-11-29 by the tester, locally in a separate worktree on e007529 (no push, no pull
request yet, so there is no CI run to read). No dev server and no account server were used.

## Commands and their output

- `CI=true pnpm install --frozen-lockfile` → `Done in 3s using pnpm v10.34.9`.
- `grep -c "pastel" src/lib/colours.test.ts` → `31`.
- `grep -n "^\s*--pastel-" src/styles.css` → 13 lines (31–43): `--pastel-lilac #c8b1ee`, `-pink`,
  `-mint`, `-blue`, `-peach`, `-butter`, their six `-soft` washes (rgba at 0.14) and
  `--pastel-ink #2d2038`.
- `/style`: `src/routes/style.tsx` renders every `--pastel-{name}` and `--pastel-{name}-soft`
  swatch, plus `Aa` in `--pastel-ink` on lilac.
- `git diff --stat origin/main...HEAD -- src/lib/room.ts src/components/` → empty (origin/main
  7f864a2 is an ancestor). In `src/styles.css`, the only lines that mention a spine, the wood or
  a wallpaper are the new comments. Every rule that changed is a tab, chip, segment, progress
  bar, ring, medal face, Waiting card or cookie pill.
- `pnpm exec vitest run src/lib/colours.test.ts --sequence.shuffle`, twice → `Tests 180 passed (180)` both times.
  The pastel cases cover the lavender wallpaper, the midnight wallpaper and night mode: rings and
  bars against the card and the track at 3:1, plum on every pastel at 4.5:1, chip text and × on
  the lilac wash, the peach title at 4.5:1, the cookie number on the butter wash, and the medal
  faces. The active page tab must stand out at 3:1 on both wallpapers, on the header band and at
  night. Gold stays on `.btn.primary`.
- `pnpm test` → `Test Files 235 passed | 2 skipped (237)`, `Tests 3034 passed | 22 skipped (3056)`.
- `pnpm run build` → `✓ built in 1.12s` (client) and `✓ built in 1.02s` (server). The build
  rewrote `src/routeTree.gen.ts`, and I restored it.
- `pnpm exec harness check` → `✓ tasks: 100 tasks, index in step`,
  `✓ decisions: 95 records, index complete, 4 overrules valid`, `✓ engineers: 2 listed`,
  `✓ generated files: current`.

## What I tried

- The record is in order. D-0112 is there, and D-0020 changed only `status: Replaced` and
  `replaced_by: [D-0112]`. The UX designer's review after the build says it matches.
- The progress bars take turns through `li:nth-child(6n + k) .progress-bar span`, a selector
  that holds anywhere on the page. Wherever it lands, it gives one of the six pastels, and the
  contrast tests check all six on every card in every look.
- I didn't look at it on a dev server, to keep usage low. The contrast tests measure midnight
  and night for every pair, and the designer looked by day and at night. Hanna's look is still to come.

## Verdict

**Passed.** Hanna still has to look at it on `pnpm run dev` (Remaining).

# Log

- 2026-11-29 architect: wrote the task from Hanna's brief of 28 November; recorded D-0112 (pastel accent tokens beside the gold, replacing D-0020); left the extra lilac wallpaper out; size small.
- 2026-11-29 developer: built locally on branch T-0145-pastel-touch (not pushed, no pull request, Hanna's standing rule). Tokens at the top of `src/styles.css` (six pastels, six `-soft` washes at 0.14, `--pastel-ink` plum), shown on `/style`. Used: active page tab lilac with a plum rim; dialog tab underline, `.chip`, chosen format chips, `.segmented` and the bookcase switch lilac; progress bars, the goal ring and the challenge rings lilac with pink, mint, blue, peach, butter taking turns (finished ring: pastel disc, plum number); Waiting for you a peach top band, peach title and peach wash behind the row icons; the cookie pill (treats) a butter rim on a butter wash; earned medals on a soft wash per tier (gold on butter, silver on blue, bronze on peach). Gold stays on buttons, medals, focus rings and the calendar/bingo/alphabet "done" marks. Left out: the phone's bottom bar (its own component; the open page stays bold, not lilac) and the Den | Shop switch (a lilac rim on its white pill would be under 3:1). First run of the new contrast cases failed (the × on a chip's lilac wash 4.25:1, bronze rim on a peach face 2.94:1), so the washes went from 0.2 to 0.14. Check: `grep -c "pastel" src/lib/colours.test.ts` → 31; `grep -n "^\s*--pastel-" src/styles.css` → 13 lines (6 colours, 6 -soft, ink); `git diff origin/main -- src/lib/room.ts src/components/ | wc -l` → 0; `vitest run src/lib/colours.test.ts` → 180 passed; `pnpm test` → 235 files passed, 2 skipped; 3034 tests passed, 22 skipped; `tsc --noEmit` clean; `pnpm run build` → built. Phone screenshots by day and night looked as intended. Remaining: the UX designer's review after the build, and Hanna's look on `pnpm run dev` (every text as easy to read, by day and at night).
- 2026-11-29 ux-designer: reviewed: matches. Lilac tab and chips, pastel bars and rings, peach Waiting for you, gold kept on buttons; readable by day and at night. To the tester; Hanna's look remains.
- 2026-11-29 tester: passed (contrast tests for all 13 tokens in every look, pnpm test, build and harness check green; no spine, wood or wallpaper code changed).
- Remaining: a draft PR when Hanna says to push; Hanna looks on pnpm run dev that the lilac tab and chips, pastel bars and rings, peach Waiting for you and butter treats look right and every text is as easy to read, by day and at night.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
