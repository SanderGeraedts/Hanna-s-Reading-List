---
id: T-0142
title: "Draw every pet in the den as itself while she dresses another pet"
description: "In the Shop's Outfits view, dressing a pet that isn't the current one drew that pet twice (on the cushion and walking) and left the current pet out; each pet now appears once, with its own species, age and outfit."
status: Doing
size: small
depends_on: []
decisions: [D-0040, D-0043]
raised_on: 2026-11-28
done_on: ""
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

# Test

# Log

- 2026-11-28 architect: task written from Hanna's bug report; cause found (in the Shop's Outfits view the den is told the current pet's id while the cushion shows the dressed pet, so the dressed pet is drawn twice and the current pet not at all); no new decision; size small.
- 2026-11-28 developer: built. `CreaturesPage.tsx` now tells the den that the cushion pet is the pet it shows (`currentPetId={denPet?.id ?? null}`): the dressed pet in Outfits, the current pet everywhere else, so the walking list (`pets` without `currentPetId`) is every other pet as itself, and the cushion's tap and cookie act on the dressed pet. New test `src/components/CreaturesDenPets.test.tsx` (the den replaced by a stand-in that keeps its props, WebGL said to be there): Biscuit the cat (current, big bow) and the hour egg's pet (another species, star cape) picked in the Dress row. Before the fix, `pnpm exec vitest run src/components/CreaturesDenPets.test.tsx`: `FAIL … shows the dressed pet on the cushion and every other pet walking, each once as itself — AssertionError: expected 'welcome' to be 'm:hours-10'`; `FAIL … a tap on the cushion names the dressed pet, and a cookie dropped on it feeds her — AssertionError: expected 'Biscuit purrs.' to match /^Coco /`; `Tests 2 failed (2)`. After: `Tests 2 passed (2)`. `pnpm exec tsc --noEmit` exit 0; `pnpm run build` built; `pnpm test` exit 0 (`Test Files 232 passed | 2 skipped (234)`, `Tests 2892 passed | 22 skipped (2914)`; an earlier run with the build alongside timed out three unrelated tests under load, which pass on their own and in this clean run); `pnpm exec harness check`: ✓ tasks: 99 tasks, index in step; ✓ decisions: 93 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current.
