---
id: T-0142
title: "Draw every pet in the den as itself while she dresses another pet"
description: "In the Shop's Outfits view, dressing a pet that isn't the current one drew that pet twice (on the cushion and walking) and left the current pet out; each pet now appears once, with its own species, age and outfit."
status: Done
size: small
depends_on: []
decisions: [D-0040, D-0043]
raised_on: 2026-11-28
done_on: "2026-11-28"
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/298"]
---

# Goal

Hanna's bug report (28 November 2026, live site, with a screenshot): in the Shop's Outfits view
she picked Clementine (a fox) in the Dress row and put the Big bow on her. Behind Clementine on
the cushion walked a second fox wearing the same bow. That second creature should have been Coco,
her bear, in Coco's own outfit. Every pet in the den must be drawn once, as itself.

## The cause

`src/components/CreaturesPage.tsx` builds one den for the Den view and the Shop. In the Shop's
Outfits view the cushion shows the pet being dressed (`denPet`, which is `dressed`), but the den
is still told that the cushion pet is the current pet: `currentPetId={pet?.id ?? null}`. In
`DenScene.tsx` the walking pets are `pets.filter((p) => p.id !== currentPetId)`. So when she
dresses a pet other than the current one:

- the dressed pet (Clementine) is drawn on the cushion **and** again as a walking pet, with
  her own species, age and outfit: the "copy" in the screenshot;
- the current pet (Coco) is filtered out and not drawn at all;
- the cushion creature carries the wrong pet id (`userData.petId`, and `onTap` looks up
  `currentPetId`), so tapping the fox says "Coco wiggles." and a cookie dropped on the fox feeds
  Coco.

Dress up from the Den view dresses the current pet, so there the ids agree and the bug doesn't
show. The models themselves are fine: `creatureFor` and `dressCreature` build each pet from its
own species, stage and outfit.

The fix belongs in how the page tells the den which pet sits on the cushion: the id it passes
must be the id of the pet it shows (`denPet`), in every view. No new data, no new screen, nothing
saved changes.

# Done when

1. **A failing test first, then green.** A new test (in `src/components/CreaturesShop.test.tsx`,
   or a den test next to it) renders the Creatures page in the Outfits view with two pets of
   different species, the first one current, and picks the *other* pet in the Dress row with an
   outfit on her. It checks what the den is given to draw, and expects:
   - the cushion shows the dressed pet: her species, her stage, her outfit, and her id;
   - the walking pets are every other pet, here the current one, each with its own species,
     stage and outfit (`dressOf(id)` returns that pet's own worn pieces);
   - no pet id appears both on the cushion and among the walking pets, and every pet appears
     exactly once.
   The test fails on `main` as it is today (the dressed pet is both on the cushion and walking,
   and the current pet is missing) and passes after the fix. The developer shows both runs in
   the task file.
2. The same test (or a second one) checks that tapping the cushion creature in that view names
   the dressed pet, and that a cookie dropped on it feeds the dressed pet, not the current one.
3. The existing den and shop tests still pass: `pnpm test` exits 0.
4. **What Hanna sees** (the tester confirms on the deploy preview on a computer, with two pets of
   different species, one of them current): Creatures, Shop, Outfits, pick the other pet in
   the Dress row and put something on her. The cushion shows that pet in her outfit; the current
   pet walks the floor as itself (its own animal, its own size, its own outfit or none); no
   creature appears twice. Back in the Den view the current pet is on the cushion and the other
   pet walks, each as itself, as before.

# Notes

- Files: `src/components/CreaturesPage.tsx` (the `<DenScene>` props: `shows`, `dress`,
  `currentPetId`, `onTap`), `src/components/creatures/DenScene.tsx` (the walking list and the
  cushion's `petId`/`onTap`), `src/components/creatures/WalkingPets.tsx`,
  `src/components/creatures/DragFeed.tsx` (feeds the `userData.petId` it hits).
- Existing tests to follow: `src/components/CreaturesShop.test.tsx` ("dresses another pet from
  the Dress row without changing the current pet" sets up exactly this case),
  `src/components/creatures/scenes.test.tsx` (how the Canvas is mocked under happy-dom).
- Earlier work: T-0031 (the shop and outfits, the Dress row), T-0032 (walking pets on a
  computer), T-0046 / D-0040 (the current pet roams; it doesn't roam in the Shop), T-0050 /
  D-0043 (walking around props). Nothing here changes those rules.
- Choosing a pet in the Dress row must still not change her current pet (the existing test
  checks that no `current` event is saved).
- Size `small`: a fix within an existing screen and its data; no new collection, route or
  outside service. No design before the build; the UX designer reviews after, since what she
  sees in the den changes. No new decision is needed.
- Not in `deploy/nas/`, `src/lib/shelfMerge.ts` or `src/server/shelf.ts`: nothing here waits
  for Sander.

# Design

Nothing new to design (size `small`): the den looks as it did, with each pet drawn once as
itself. UX review after the build.

## Review after the build (2026-11-28)

Looked at the deploy preview of #298 in headless Chrome with Playwright, on a computer
(1366 × 860) and a phone (390 × 844, touch). The browser held a test shelf only: Biscuit the cat
(current pet, wearing the Big bow) and Coco the bear (from the hour egg), plus the star cape
already bought. Checked against *Done when* 4.

- **Outfits, Biscuit picked (the current pet):** Biscuit sits on the cushion in her bow, Coco walks
  the floor. Each appears once. Matches.
- **Outfits, Coco picked in the Dress row, Star cape put on her:** the panel reads "Coco is wearing"
  (Back: Star cape), and the button said "Put on Coco". On a computer, Coco the bear sits on the
  cushion in the cape and Biscuit the cat walks around her in her own bow. That holds across four
  frames 2.5 s apart. There is no second bear and no second cat. Matches. This is exactly the case
  from Hanna's report.
- **Tap on the cushion pet:** on both sizes the status line reads "Coco wiggles.", naming the
  dressed pet and not Biscuit. Matches.
- **Cookie dragged from the bowl onto the cushion pet** (computer): the status line reads
  "Coco ate 5 cookies. 101 cookies left." The newest saved event is a `feed` for Coco's pet,
  and no `current` event was saved, so picking her in the Dress row did not change the current
  pet. Matches.
- **Phone:** the cushion shows Coco in her cape. As before, other pets don't walk on a phone
  (T-0032), so no creature is drawn twice. Matches.
- **Back in the Den view:** Biscuit (current, roaming as D-0040 says) in her bow, and Coco walking
  in her star cape, each once and each as itself. Matches.

No differences. Nothing else on the screen changed: same words, layout and controls.

**Verdict: matches; to the tester.**

# Test

Tester, 2026-11-28, in the worktree on commit `00eddfe` (the branch head `acd9130` plus the UX
review), after `CI=true pnpm install --frozen-lockfile` (`Done in 6.8s`).

**CI on #298** (`gh pr checks 298`, `gh run list --branch …`): one run of `CI` on `acd9130`,
`attempt: 1`, `conclusion: success`; `checks / checks` pass (2m8s); the e2e shards are skipped by
the workflow's own condition, as on other pull requests; `netlify/…/deploy-preview` pass. No retry.

**Done when 1, failing first, then green.** With `src/components/CreaturesPage.tsx` put back to
`origin/main`'s version (then restored), `pnpm exec vitest run src/components/CreaturesDenPets.test.tsx`:
`FAIL … shows the dressed pet on the cushion and every other pet walking, each once as itself —
AssertionError: expected 'welcome' to be 'm:hours-10'`; `FAIL … a tap on the cushion names the
dressed pet, and a cookie dropped on it feeds her — AssertionError: expected 'Biscuit purrs.' to
match /^Coco /`; `Tests 2 failed (2)`. With the fix: `Tests 2 passed (2)`.

**Done when 2:** covered by the second test (above), and seen on the preview (below).

**Repeated runs** of the new and affected tests (`pnpm exec vitest run src/components/Creatures
src/components/creatures --maxWorkers=4`, five times): each run `Test Files 12 passed (12)`,
`Tests 258 passed (258)`.

**Done when 3, `pnpm test`.** This computer was under heavy load from other work (CPU at 97 %,
10 node/chrome processes). Three plain runs exited 1 with different, unrelated failures each time:
timing tests (`shelfLayout.test.ts … expected 258.66 to be less than 250`, `Test timed out in
5000ms`) and canvas tests in `StatsPage*.test.tsx`, `creatures/scenes.test.tsx` and
`server/reminders.test.ts` that didn't find their element in time. None of those files imports
`CreaturesPage`. Run alone, three times, they pass (`Test Files 4 passed (4)`, `Tests 23 passed
(23)`; `shelfLayout` and `StatsPage` also `32 passed (32)`). `pnpm test --maxWorkers=2`: exit 0,
`Test Files 232 passed | 2 skipped (234)`, `Tests 2892 passed | 22 skipped (2914)`. CI's clean run
passed first time.

**`pnpm exec harness check`:** ✓ tasks: 99 tasks, index in step; ✓ decisions: 93 records, index
complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current.

**Done when 4, on the deploy preview** (headless Chrome with Playwright; signed out, a test shelf
in the browser only, nothing sent to a server). I used three pets of different species: Biscuit
the cat (current, Big bow), Coco the bear (`m:hours-10`, Star cape) and Pip the fox (`m:hours-20`,
Heart glasses). I took four canvas frames 2 s apart for each pick on a computer (1366 × 860):
- Outfits, Biscuit picked: the cat in her bow on the cushion; the bear in the cape and the fox in
  the glasses walk. Each appears once.
- Outfits, Coco picked: the bear in the cape on the cushion; the fox in the glasses and the cat in
  the bow walk, each once. This is the case from Hanna's report, and the copy is gone.
- Outfits, Pip picked: the fox in the heart glasses on the cushion; the bear (cape) and the cat
  (bow) walk, each once.
- I also dressed each non-current pet through the shop buttons. "Put the star cape on Coco" says
  "Coco is wearing the star cape." and "Put the big bow on Pip" says "Pip is wearing the big bow."
  The cushion showed each one in her new outfit. The bow moves from Biscuit to Pip, as the shop
  already did: one bow, one wearer.
- Tap on the cushion with Pip picked: "Pip wiggles." A cookie dragged from the bowl onto her says
  "Pip ate 5 cookies. 712 cookies left." The saved event is `{"kind":"feed","pet":"m:hours-20",
  "amount":5}`, and no `current` event was saved in the whole session.
- Back in the Den view: Biscuit (current) is on and around the cushion in her bow, and the bear
  (cape) and the fox (glasses) walk, each once. That is unchanged.
- Phone (390 × 844, touch): with Coco picked, only Coco is on the cushion. Other pets don't walk on
  a phone (T-0032), as before. Tap with Pip picked: "Pip wiggles." The Den view shows Biscuit in
  her bow.

**Other checks:** I switched between the three pets back and forth twice in a row. A Dress pick
that no longer matches a pet falls back to the current pet (`dressed = … || pet`), so the den's id
is never empty while she has a pet. During a hatch or reveal `denPet` is still the current pet, as
on `main`, so nothing changes there. The record is current: status, `result` (#298), the Log, the
UX review after the build. No new decision was needed (the task says so; D-0040 and D-0043 are
untouched).

**Note for merging:** GitHub shows #298 as `CONFLICTING` with `main`. The only conflict is the
generated `docs/tasks/index.md` (after T-0134, #294, merged). Before this can merge, someone has to
merge `main` into the branch and run `pnpm exec harness tasks-index`. There's no code conflict
(`git merge-tree`).

**Verdict: passed.** Kept local by Hanna's standing rule: committed, not pushed, not marked ready.

# Log

- 2026-11-28 architect: task written from Hanna's bug report; cause found (in the Shop's Outfits view the den is told the current pet's id while the cushion shows the dressed pet, so the dressed pet is drawn twice and the current pet not at all); no new decision; size small.
- 2026-11-28 developer: built. `CreaturesPage.tsx` now tells the den that the cushion pet is the pet it shows (`currentPetId={denPet?.id ?? null}`): the dressed pet in Outfits, the current pet everywhere else, so the walking list (`pets` without `currentPetId`) is every other pet as itself, and the cushion's tap and cookie act on the dressed pet. New test `src/components/CreaturesDenPets.test.tsx` (the den replaced by a stand-in that keeps its props, WebGL said to be there): Biscuit the cat (current, big bow) and the hour egg's pet (another species, star cape) picked in the Dress row. Before the fix, `pnpm exec vitest run src/components/CreaturesDenPets.test.tsx`: `FAIL … shows the dressed pet on the cushion and every other pet walking, each once as itself — AssertionError: expected 'welcome' to be 'm:hours-10'`; `FAIL … a tap on the cushion names the dressed pet, and a cookie dropped on it feeds her — AssertionError: expected 'Biscuit purrs.' to match /^Coco /`; `Tests 2 failed (2)`. After: `Tests 2 passed (2)`. `pnpm exec tsc --noEmit` exit 0; `pnpm run build` built; `pnpm test` exit 0 (`Test Files 232 passed | 2 skipped (234)`, `Tests 2892 passed | 22 skipped (2914)`; an earlier run with the build alongside timed out three unrelated tests under load, which pass on their own and in this clean run); `pnpm exec harness check`: ✓ tasks: 99 tasks, index in step; ✓ decisions: 93 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current.
- 2026-11-28 ux-designer: reviewed: matches (deploy preview, computer and phone: in Outfits the dressed pet sits on the cushion in her outfit and the current pet walks as itself, each once; tap and cookie act on the dressed pet; the Den view is as before).
- 2026-11-28 tester: passed (CI green first time; new test fails on main and passes here; affected tests 5× green; on the preview with a cat, bear and fox each pet is drawn once as itself in Outfits and the Den view, and tap and cookie act on the dressed pet; kept local by Hanna's rule, not pushed or marked ready; the branch needs main merged and the task index regenerated before it can merge)
