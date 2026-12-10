---
id: T-0148
title: "Make the red fox and the capybara look and move more like the real animals, while staying cute"
description: "The red fox and the capybara get true animal shapes (snout, ears, paws, tail) with big friendly eyes and soft round bodies, and natural poses (walk, sit, sleep, tail swish, ear twitch); outfits still fit every growth stage, the den budget holds and phones stay light."
status: Done
size: full
depends_on: []
decisions: [D-0114, D-0033, D-0040, D-0043, D-0034, D-0089, G-0019, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna asked on 28 November 2026 for the creatures to be **more realistic, but still cute**, and to
start with the two species she keeps now: the **red fox** and the **capybara**. The rules are in
D-0114.

1. **Shape.** Each of the two reads as its animal at a glance: the fox with a long pointed snout,
   tall pointed ears, slim legs with paws and a big bushy tail; the capybara with a blunt,
   square muzzle, small rounded ears high on the head, a barrel body, short legs and no visible
   tail. Both keep
   **big friendly eyes** and a **soft, round body**. Fur colours, markings and shiny colours stay
   as they are.
2. **Movement.** Each gets its own walk (the fox trots lightly, the capybara plods calmly), a
   sit, a sleep pose (the fox curled up with its tail over its nose, the capybara lying flat on
   its belly, chin down), and small idle motions: the fox's tail swish and ear twitch, the
   capybara's slow blink and ear flick. They show where the creatures
   already move and rest: the den (roaming, the cushion/bed, D-0040, D-0043), the shelf pet, the
   choose and reveal scenes, and the walking pets.
3. **Everything around them keeps working:** every outfit fits each growth stage (baby, young,
   grown-up) of both species; tricks, tapping, drag-to-feed and the reactions still play; the
   creature stills (album, share picture) show the new look.
4. Hanna checks both **locally on demo data** before anything is pushed; the other species follow
   later, one task each, when she asks.

# Done when

1. `pnpm test` passes, including `src/components/creatures/denBudget.test.ts` with its limits
   unchanged (60 draw calls / 20,000 triangles on `low`, 80 / 40,000 on `high`), the model and
   stills tests, and new tests that (a) every outfit is placed on the red fox and the capybara
   at each growth stage with its anchor on the new shape, and (b) the new poses (walk, sit,
   sleep, idle) exist for both species and stay within each creature's own triangle and draw-call
   budget on `low` and `high`.
2. `pnpm run build` and `pnpm exec harness check` pass.
3. The UX designer's review after the build confirms, on screenshots of the den, the shelf pet
   and the album at 390 px and 1280 px, for baby, young and grown-up of both species with and
   without an outfit: a fox is clearly a fox, a capybara clearly a capybara, eyes big and
   friendly, the fur unchanged; and that on a phone the animals rest as D-0033 §13 and D-0040
   allow and stand still with reduce motion on.
4. **Hanna** looks at both on her own computer (local dev server, demo data) and says they are
   right. Until then the task stays Doing with a `Remaining:` line.
5. (UX) Seen side by side with an unchanged species in the den and the album, the fox and the
   capybara still look like the same family: same eye size and glint, same blush, same soft
   lighting, no sharp edges, no visible teeth or claws.
6. (UX) In the den on a computer, each of the two is seen in all four poses within a few minutes
   of roaming (walk, sit on the spot, sit on the bed, sleep on the bed at night or when sleepy),
   and the fox's tail and ears and the capybara's ears and eyes make their idle motions while it
   sits.
7. (UX) On a 390 px phone the den shows the pet sitting, breathing and blinking, with at most one
   ear twitch (fox) or ear flick (capybara) every 8 seconds and no tail swish; the D-0040 wander
   plays the walk at walking speed; with reduce motion on, the pet sits completely still in the
   sit pose everywhere (den, shelf pet, walking pets hidden as today).
8. (UX) Every outfit (4 head, 3 face, 3 neck, 2 back pieces) on each species at each stage, in
   the sit pose and in the walk: a hat rests on the head with both ears showing beside it (fox)
   or just behind it (capybara), glasses sit on the eyes and not on the snout tip, a neck piece
   wraps the neck and not the chin or chest, a back piece rests on the upper back; nothing floats
   off the fur or sinks through it by more than a sliver. In the sleep pose a piece may tilt with
   the head but stays on it.
9. (UX) The album card, the share picture and the shelf pet show the new sit pose, framed whole
   (ears and tail tip inside the picture) at every stage.

# Notes

- **Size full**: what she sees changes a lot, so the UX designer writes the design first
  (proportions per species and stage, the poses, how outfits sit), then the developer builds.
- **No Fable** (D-0114 §3, narrowing D-0033 §14). Keep usage low: one build pass, then the review.
- **Never put her pets' names anywhere**: code, tests, screenshots' file names, the task, the PR.
- Where the creatures live: `src/components/creatures/models/red-fox.ts` and `capybara.ts`
  (primitives, triangle and draw-call notes at the top of each), `model.ts` (quality, merging,
  tags `detail`/`foot`), `pose.ts` (`creatureFor`), `parts.tsx`, `shopModels.ts`
  (`dressCreature`, `outfitModel`, `seatYOf`), `DenScene.tsx`, `WalkingPets.tsx`,
  `ShelfPet.tsx`, `stills.ts`; the species list `src/lib/creatures/species.ts`, roaming
  `src/lib/creatures/denRoam.ts`, tricks `src/lib/creatures/tricks.ts`.
- Earlier work the design builds on: T-0027 (base looks, its Design §8.2 for the red fox, §8.3 for the capybara),
  T-0031 (shop, outfits and the den budget, its Design §10), T-0032 (creatures come alive),
  T-0033 (shelf pet). Read only the parts about these two species, outfits and the budget.
- Leave `bookmark-fox` (a fantasy creature) and every other species as they are.
- No saved data changes: nothing in `src/lib/creatures/choices.ts`, `src/server/`, `deploy/nas/`.
- Local only (G-0019): run on demo data, never against the real account server.
- Everything stays local: commit on the branch, no push or pull request until Hanna says so.

# Design

## 1. What changes for Hanna, in one paragraph

Her red fox and her capybara stop being the round, upright "chibi" figures with little arms and
become small four-legged animals that are clearly a fox and clearly a capybara, still drawn in
the den's soft toy style: big shiny eyes, rosy blush, round soft bodies, no teeth, no claws.
Where they sit, they sit like the real animal; where they walk, they walk on four legs in their
own way; at night or when sleepy the fox curls up with its tail over its nose and the capybara
lies flat with its chin down. The fur colours, the markings and the shiny colours are exactly as
today. Nothing she has (pets, levels, outfits, coins, den) changes. Every other species stays as
it is until she asks for it.

## 2. The family style that stays (both species)

- **Eyes:** same size, shape, dark colour and white glint as today's models, at every stage; they
  stay the biggest feature of the face. Baby eyes keep the stage's ×1.15.
- **Blush:** the two soft pink cheek dots stay, just below and behind each eye.
- **Soft and round:** every part is made of rounded shapes; joints are hidden in fur bulges, no
  hard creases. Legs are short and soft, ending in rounded paws (no toes, no claws).
- **Mouth:** none drawn, as today (moods show in eyes and head tilt, as T-0032 set).
- **Colours:** the palette slots stay on the same parts: body colour, belly/cream colour, accent
  (dark) colour, nose colour. Shiny palettes swap the same slots, so shiny looks right
  automatically.

## 3. Red fox

### 3.1 Shape (grown-up)

Seen ¾ from the front, sitting, it reads as a fox in one glance from these five features:

1. **Snout:** a long, tapered, pointed snout, about as long as the head is deep, pointing forward
   and a little down; the dark nose (nose colour) at the very tip. The top of the snout is body
   colour, the underside and the jaw cream, so the cream runs from the chin down the chest.
2. **Ears:** tall, upright triangles, slightly taller than today's, standing on top of the head
   and tilted a little outward; the back and tip dark (accent), the front body colour, the inside
   cream (dropped on `low`, as today).
3. **Cheek ruff:** the cream cheek tufts stay, pointing out and down, so the face is a soft
   triangle from ear tips to snout.
4. **Legs:** four slender legs, front pair straight and close together, back pair folded when
   sitting. Each leg dark (accent) from about halfway down, the "black stockings" of a real fox;
   rounded dark paws.
5. **Tail:** a big, bushy tail, about as long as the body, thick in the middle and narrowing to a
   **cream tip** (belly colour, the white tip of a real fox), about a fifth of its length.

Body: a soft oval, longer than tall when walking; the chest is the cream bib it has today.

### 3.2 Growth stages

| Stage | What makes it look its age |
|---|---|
| Baby (kit) | Head big for the body (stage ×1.18), **snout about ¾ of the grown length** and rounder, ears big for the head and slightly softer at the tip, legs short, tail short and fluffy (stage ×0.75). |
| Young | Snout about 9/10 of the grown length, ears full height, legs nearly full, tail ×0.9. |
| Grown-up | As in §3.1. |

### 3.3 Poses

- **Sit** (the default and still pose; used on the cushion and bed, the shelf pet, the choose
  and reveal scenes, the album card and share picture): upright like a real fox, front legs
  straight down side by side, haunches down, back legs folded under, the **tail curled round the
  front paws** with the cream tip in front. Head up, looking ¾ toward her as today. This keeps
  roughly today's height and outline, so framing and the bed seat stay as they are.
- **Walk** (while roaming in the den and as a walking pet): on four legs, body level, a **light
  trot**: diagonal legs move together (front left with back right), a short quick step, a small
  bounce of the body. The tail is held out behind, level or a touch low, with a slow sway. Head
  forward, slightly raised.
- **Sleep** (bed, at night or when sleepy, as D-0040 already picks it): **curled in a ball**,
  lying on its side-front, legs tucked, the head resting on the paws and the **tail wrapped round
  over the nose**, cream tip near the face. Eyes closed (the existing sleepy eyes). Breathing
  slower (6 s), as the sleepy mood already does.
- **Idle motions while sitting:**
  - **Tail swish:** the tail tip lifts and sweeps sideways and back in about 1.2 s, every 5-9 s
    (computer only).
  - **Ear twitch:** one ear flicks back and returns in about 0.3 s, every 6-10 s, never both at
    once.
- **Tricks, taps, feeding, reactions:** play from the sit pose as today; a trick that rolled or
  jumped the old body does the same with the new body (the legs follow the body).

## 4. Capybara

### 4.1 Shape (grown-up)

Seen ¾ from the front, it reads as a capybara in one glance from these five features:

1. **Muzzle:** a **blunt, square muzzle**, deep from top to bottom and flat at the front, the head
   as a whole a soft rounded box, longer than it is tall. The darker snout top it has today stays
   (accent), and the nose (nose colour) is a wide soft pad at the front.
2. **Ears:** **small, rounded ears set high on the head**, near the back, a little apart; the
   inner ear (dropped on `low`, as today).
3. **Eyes:** set high on the sides of the head toward the top, as on a real capybara, but kept
   big and friendly and turned enough to the front that both show in a ¾ view.
4. **Body:** a **barrel**: a wide, heavy, round-topped body, the back a smooth gentle curve, the
   tummy (belly colour) underneath.
5. **Legs and tail:** **short legs**, the front pair a little shorter than the back, with
   rounded paws; **no visible tail**, as today.

### 4.2 Growth stages

| Stage | What makes it look its age |
|---|---|
| Baby | Rounder overall, head big for the body (×1.18), **muzzle about ¾ of the grown length**, ears round and a little bigger for the head, legs very short. |
| Young | Muzzle about 9/10, otherwise near grown. |
| Grown-up | As in §4.1. |

### 4.3 Poses

- **Sit** (default and still, used everywhere §3.3 lists): the real capybara's "dog sit":
  haunches down, back legs folded, front legs straight, body sloping up to the head; calm,
  head level, looking ¾ toward her. It keeps roughly today's height so framing and the bed seat
  stay.
- **Walk:** on four short legs, body level, a **slow, calm plod**: one leg at a time in the walk
  order (back left, front left, back right, front right), a small side-to-side sway of the body,
  the head low and steady. Its walking speed in the den stays what the den gives it today; only
  the steps change.
- **Sleep:** **lying flat on its belly, legs tucked under**, the chin resting on the ground
  (the bed), eyes closed, slow breathing. Very still.
- **Idle motions while sitting:**
  - **Slow blink:** instead of the quick blink, the eyes close over about 0.5 s, stay shut about
    0.3 s and open slowly, every 5-8 s.
  - **Ear flick:** one small ear gives a quick flick (about 0.25 s), every 7-12 s.
  - It never fidgets otherwise: the capybara is the calm one (T-0027 §8.3).
- **Tricks, taps, feeding, reactions:** as for the fox.

## 5. Where the poses show

| Place | Computer | Phone (D-0033 §13, D-0040) | Reduce motion |
|---|---|---|---|
| Den, current pet on cushion/bed | sit with idle motions; walk while roaming; sleep on the bed when the den picks `sleep` | sit, breathing and blinking (the capybara's slow blink); one ear twitch/flick at most every 8 s; **no tail swish**; the short D-0040 wander plays the walk | sit, still |
| Den, other pets roaming | walk; sit when they stop | not shown, as today | not shown, as today |
| Shelf pet | sit; idle motions as in the den | sit, breathing and blinking only | sit, still |
| Choose and reveal scenes | sit; idle motions | sit, breathing and blinking | sit, still |
| Album card, share picture (stills) | sit, rendered once | same | same |

When the page is hidden or a sheet is over the den, everything stops as today. The ear twitch on
a phone counts as a blink-sized event: it asks for frames only while it plays (about 0.3 s), never
a continuous loop.

## 6. Outfits on the new shapes

All 12 outfit pieces must sit right on both species at each stage, in sit and walk, and stay on
the head in sleep. The pieces themselves don't change; only where their anchors are.

- **Head (big bow, bobble hat, flower crown, little crown):**
  - Fox: on the crown of the head **between the ears**; the ears stand up on both sides of it.
    The hat's free width is the gap between the ears' bases, as the anchor size already means.
  - Capybara: on top of the head **just in front of the small ears**, so the ears peek out
    behind it.
- **Face (reading, heart, star glasses):** on the **eye line**, the bridge on top of the snout
  just in front of the eyes, never out at the nose tip. Capybara glasses are wide enough to reach
  both eyes on the sides of the head.
- **Neck (bow tie, striped scarf, bell collar):** round the neck where the head meets the chest;
  for the fox the bow tie or bell sits on the cream bib, visible under the snout in the ¾ view.
- **Back (little backpack, star cape):** on the upper back between the shoulders; the cape
  falls over the back, not over the tail. In the walk the piece moves with the body.
- **Sleep:** pieces follow their part (a hat tilts with the head as it rests on the paws or the
  bed); the fox's tail over the nose may cover the glasses, which is fine.

## 7. Phone budget

The den's budget test keeps its limits (60 draw calls / 20,000 triangles on `low`, 80 / 40,000
on `high`) and still checks the costliest species dressed in four pieces. To leave room:

- **Fox:** at most **11 draw calls** after the merge and at most **1,700 triangles on `low`**,
  **3,400 on `high`** (today 8 / 1,220 / 2,516). The extra calls are the moving parts (tail, the
  legs as front and back pairs or four legs, ears); keep still parts merged into the body or head.
- **Capybara:** at most **10 draw calls**, **1,500 triangles on `low`**, **3,000 on `high`**
  (today 7 / 1,056 / 2,296).
- Poses are made by moving the parts, not by new meshes: sit, walk and sleep use the same
  pieces, so a pose never costs more than the model. On `low` the inner ears drop as today.
- If either can't fit the den test, stop and ask the architect (D-0114 guidance) rather than
  dropping a feature from §3.1 or §4.1.

## 8. Keyboard and screen reader

Nothing new to reach: the den, shelf pet and album keep their buttons, labels and spoken text.
The creatures' accessible names and descriptions stay as they are (they name the species and
the pet, never describe the shape). A pose change is not announced.

## 9. What the review will look at

Screenshots at 390 px and 1280 px, on demo data, of: the den (sit, walk, sleep), the shelf pet
and the album card, for baby, young and grown-up of both species, plain and with one piece in
each slot; a phone run of the den with and without reduce motion. Screenshot file names name the
species and stage only, never a pet's name.

## Review (ux-designer, 29 Nov 2026)

Looked at the developer's screenshots of f8bf8d1 (den, shelf pet and album for baby, young and
grown-up of both species at 390 and 1280 px, the 390 px reduce-motion stills) and the pose sheet
(both species × three stages in sit, sit side, walk, walk side, sleep, each of the 12 outfits,
and walk/sleep combinations).

**Matches**

- **Red fox:** clearly a fox at every stage: long pointed snout with the dark nose at the tip,
  tall pointed ears with dark backs, cream cheek ruff and bib, dark "stockings" and paws, bushy
  tail with a cream tip curled round the front paws in the sit. The kit has the bigger head,
  shorter snout and smaller tail of §3.2. Still cute: big eyes with the glint, blush, round soft
  parts, no teeth or claws. Fur colours as before.
- **Fox walk:** level body, diagonal legs, tail out behind: reads as a light trot in the side view.
- **Capybara, side views:** the long boxy head, blunt muzzle, small high ears, barrel body, short
  legs and no tail read as a capybara; the sit is the "dog sit" of §4.3.
- **Head pieces** on both: between the fox's ears with both ears beside them; just in front of
  the capybara's ears with the ears behind. **Fox glasses** on the eyes, not the snout tip.
  **Fox and capybara bow tie** at the neck on the bib.
- **Framing:** the album card and shelf pet show the new sit whole (ears and tail tip inside) at
  every stage seen; den framing and the bed seat unchanged.
- **Only one ear moves (the developer's compromise):** accepted. §3.3 and §4.3 already ask for
  one ear at a time, never both; always the ear nearer the camera is the one she sees move. It
  doesn't change what the task promises, so no decision is needed, and the nose stays glossy.

**Differs: must be fixed before the task can pass**

1. **The capybara reads as a teddy bear from the front** (Done when 3). In the den, the album
   card and the shelf pet (all ¾ from the front) the long head is foreshortened to a round ball,
   and the darker front of the muzzle is a round dark disc, so it looks like a bear cub; only the
   side views read as a capybara. Wanted: in the sit, turn the head further to the side (about
   half-profile) so the length of the head and the flat front of the muzzle show; make the darker
   colour sit on the top and front of the snout as §4.1 says, not as a round disc over the whole
   front; nose as a wide soft pad. Check it again on the den, album and shelf pet views.
2. **The fox's sleep is not curled** (§3.3, Done when 6). It lies like a sphinx with the head up,
   the tail out to the side, nothing over the nose. Wanted: curled in a ball on its side-front,
   head down resting on the paws, the tail wrapped round the front with the cream tip over or by
   the nose. (The sheet shows open eyes in sleep; the den closes them, which is right.)
3. **Neck pieces float** (Done when 8). The striped scarf and the bell collar on the capybara
   (every stage, sit and walk) are rings far wider than the neck, tilted round the chest; the fox's
   scarf in the walk is the same big ring round the chest. Wanted: the ring the size of the neck,
   sitting where head meets chest, following the neck's angle in the walk.
4. **Capybara glasses miss the eyes** (Done when 8, §6). On the baby the lenses float in the air
   in front of the head; on the young and grown-up they sink behind the muzzle and barely show; in
   sleep they float in front of the muzzle. Wanted: on the eye line, wide enough to reach both
   eyes on the sides of the head, the bridge on top of the snout in front of the eyes.
5. **Back pieces are off the back** (Done when 8). The little backpack hangs on one flank, not
   between the shoulders, on both species; in the walk the star cape hangs down the side as a flat
   dark panel instead of lying over the back. Wanted: both centred on the upper back, the cape
   draped over it and moving with the body.

**Not judged here** (stills can't show it; for the re-review on the running app or a short
recording): the idle motions and their timing (Done when 6), the phone limits and reduce motion
as motion (Done when 7: the 390 px reduce-motion stills show the sit, which is right), and the
side-by-side with an unchanged species (Done when 5: the album shows the others only as
silhouettes).

**Verdict:** fixes needed (1–5). Back to the developer.

## Re-review (ux-designer, 29 Nov 2026)

Looked at a6e3d37: the new pose sheet (both species × three stages, every pose and outfit), and
the den on a local dev server (demo data, no server address) at 1280 and 390 px, with and
without reduce motion.

1. **Capybara: fixed.** The head is turned to half-profile in the sit, so the long boxy head and
   the blunt muzzle show; the darker colour is a strip on top of the snout. In the den it now
   reads as a capybara, not a bear cub, and stays cute (eyes, glint, blush unchanged).
2. **Fox sleep: fixed.** Lying low with the head down and the bushy tail curled round to the
   face, the cream tip by the nose (the den shuts the eyes in sleep).
3. **Neck pieces: fixed.** Scarf and bell collar are neck-sized, where head meets chest, on both
   species at every stage, also in the walk.
4. **Capybara glasses: fixed.** On the eye line in sit and walk, and on the eyes in sleep.
5. **Back pieces: fixed.** The backpack sits on the upper back; the cape drapes over the back and
   lies over it in the walk.

Motion, on the running den (grown-up of both, 10 frames over about 13 s):

- **Computer:** the pet keeps moving (every frame differs) while it sits.
- **Phone (390 px):** it breathes and blinks; the code holds the tail swish to computers only and
  an ear to at most once every 8 s on a phone (`PHONE_EAR_GAP`).
- **Reduce motion (390 px):** completely still, the same frame throughout and no animation frames
  asked for, in the sit pose.

Not judged in detail: the exact timing of each idle motion and seeing all four den poses within a
few minutes of roaming (Done when 6), and the side-by-side with an unchanged species (Done when
5). These are for Hanna's own look (Done when 4).

**Verdict:** matches the design. Next: Hanna looks at both on her own computer.

# Test

Tester, 29 Nov 2026, on `2c4f6b0` in its own worktree, local only (no push, no pull request, so no
CI run to read; everything below ran here). Installed from clean:
`CI=true pnpm install --frozen-lockfile` → `Done in 6s`.

**Done when 1 and 2, run as written**

- `pnpm test` → `Test Files 236 passed | 2 skipped (238)`, `Tests 2995 passed | 22 skipped (3017)`, exit 0.
- `pnpm run build` → `✓ built`, exit 0 (it rewrote `src/routeTree.gen.ts` with line endings only; restored).
- `pnpm exec harness check` → `✓ tasks: 100 tasks, index in step`, `✓ decisions: 95 records, index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.
- Creature tests twice (`pnpm exec vitest run src/components/creatures src/lib/creatures`) →
  both runs `Test Files 26 passed (26)`, `Tests 537 passed (537)`; no failure, nothing retried.
- `denBudget.test.ts` (unchanged in the diff; limits still 60 / 20,000 low, 80 / 40,000 high) →
  `den low: 39 draw calls, 5091 triangles`, `den high: 59 draw calls, 16653 triangles` (costliest:
  red fox shiny grown-up in four pieces). `animalPose.test.ts` + `denBudget.test.ts` → 71 passed.

**Per-species caps (Design §7)**, measured with `drawCost` for every stage, plain and shiny,
against the same measure on the base commit `7f864a2`:

| | draw calls | triangles low | triangles high |
|---|---|---|---|
| Red fox (cap 11 / 1,700 / 3,400) | 8 → **11** | 1,220 → **1,420** | 2,516 → **2,924** |
| Capybara (cap 10 / 1,500 / 3,000) | 7 → **10** | 1,056 → **1,128** | 2,296 → **2,512** |

**Colours unchanged:** the set of materials (colour, emissive, roughness, metalness) on each of
the two species, at each stage, plain and shiny, low and high, is identical to the base commit
(24 of 24 combinations). Which part wears which slot changes only where the design asks (the fox's
snout top body colour with a cream jaw, dark stockings).
**Other species unchanged:** the other 18 species give the same draw calls, triangles and materials
as the base commit in every combination; `hasAnimalPoses` is true only for the two (test), and
`bookmark-fox` is untouched.

**Outfit anchors:** `animalPose.test.ts` puts each of the 12 outfits on its anchor for both species
at baby, young and grown-up, on low and high, in sit, walk and sleep, and checks the anchor on the
fur (passes); plus the review-fix checks (neck ring width, glasses on the eye line, back pieces on
the spine and facing back).

**Phone and reduce motion in code:** `DenScene` passes `phone` and `reduce` to `poseAnimal`; the
tail swish runs only when `!f.phone`; the ear's next gap is `nextGap(..., PHONE_EAR_GAP = 8)` on a
phone; with `reduce` the pose snaps, no gait, no idle, no slow blink; the den on a phone stays on
`frameloop="demand"` with its 20 fps idle. The shelf pet passes `idle: !phone`, so on a phone it
only breathes and blinks. Walking pets are still hidden on a phone and with reduce motion.

**Album pictures:** only the 12 stills `red-fox-*.webp` and `capybara-*.webp` (baby/young/grown,
plain and shiny) changed; no other still, no shop picture.

**No saved data:** nothing in `src/lib/creatures/choices.ts`, `src/server/` or `deploy/nas/`.
**No pet names:** searched every added line of the diff (code, tests, docs, file names): only
species, stage and slot names; no pet's name.

**Tried to break it** (a throwaway test file, removed afterwards):

- Phone, 15 simulated minutes per species and stage, random frame times 20-220 ms and random pose
  changes (sit, walk, sleep): the ear never started twice within 8 s, and the sitting fox's tail
  never left its pose (no swish). 6/6 passed.
- Reduce motion, every pose, with stepping on, 60 s: no bounce, no blink, every part where it was
  (differences below 1e-9, float rounding). 6/6 passed.
- 40 pose changes in a row (walk, sleep, sit, walk twice, sleep), then back to sit: every part back
  at its rest within 1e-4; `setAnimalPose` sleep twice then sit returns exactly. 6/6 passed.

Not run by me: the den on a real phone or the dev server (the UX re-review checked the running den
at 1280 and 390 px with and without reduce motion), and Hanna's own look (Done when 4).

**Verdict: passed.** Hanna's local look remains (Done when 4), so the task stays Doing.

# Log

- 2026-11-29 architect: raised from Hanna's brief of 28 November (truer shapes and natural movement, still cute; red fox and capybara first, the rest later one by one); recorded D-0114 (normal team, narrows D-0033 §14; outfits, growth stages, den budget and phone rules hold); size full, to the UX designer.
- 2026-11-29 ux-designer: corrected the second species from polar bear to capybara in this task and in D-0114 (Hanna's answer: her second pet is a capybara; both unmerged, edited in place).
- 2026-11-29 ux-designer: designed (fox and capybara shapes per stage, sit/walk/sleep and idle motions, where each shows on computer, phone and reduce motion, outfit placement, per-creature budget); Done when 5-9 added; to the developer.
- 2026-11-29 developer: built on branch T-0148-realistic-creatures (local only, no push or PR). The red fox and the capybara are redrawn as four-legged animals in their sit (`models/red-fox.ts`, `models/capybara.ts`: fox with long snout, tall ears, cheek ruff, dark stockings, bushy tail with cream tip round the paws; capybara with a long boxy head, deep blunt muzzle with a darker front, small high ears, barrel body, short legs, no tail; snout/muzzle grow with the stage as `extra`); walk, sleep, gait (fox trot, capybara plod) and idle motions (tail swish, ear twitch, slow blink, ear flick) in `animalPose.ts`, moving only existing parts, wired into `DenScene` (current pet), `WalkingPets` and `ShelfPet`; new parts `part:legBL`/`part:legBR`/`part:ear` in `model.ts`; stills re-rendered for these two species only; `poseSheet.ts` + `pnpm run render:creatures -- --pose-sheet <file.png>` renders both species × stages in sit/walk/sleep with all 12 outfits for the review. Budget: fox 11 draw calls, 2,924 / 1,420 triangles (high/low); capybara 10 calls, 2,512 / 1,128; den low 39 calls / 5,091 triangles, high 59 / 16,653 (red fox is now the costliest), limits unchanged. Checks: `pnpm exec vitest run src/components/creatures/animalPose.test.ts` 38 passed; `pnpm test` 236 files passed, 2 skipped (2,980 tests passed, 22 skipped); `pnpm run build` built; `pnpm exec harness check` all ✓. For the architect/UX: (1) only **one ear moves** per species (the one nearer the camera): a second movable ear would cost one draw call over §7's cap (11 / 10) unless the glossy nose became matte, so the other ear stays still; (2) the choose and reveal scenes show the new sit but got no idle motions (they had none before); (3) the den's sleep pose plays when the den picks `sleep` and the pet reaches the bed; trick "wave" raises the right front paw.
- 2026-11-29 ux-designer: reviewed: fixes needed (capybara reads as a bear from the front, fox sleep not curled, neck pieces float, capybara glasses miss the eyes, back pieces off the back); one-ear compromise accepted; back to the developer
- 2026-11-29 developer: fixed review 1–5 and nothing else. (1) the capybara's head is turned half to the side in the sit (`rotation.y −0.5`), so the long head and blunt muzzle show in the ¾ view; the darker colour is a saddle on the top and front of the snout, the nose a wide pad. (2) the fox's sleep is curled: head round to her side, chin on the floor, the tail swept forward along the same side with its cream tip by the nose. (3) neck anchors are the size of the neck (fox 0.1, capybara 0.13) where head meets chest; in the walk the neck anchor turns and moves with the neck (`neck`, `neckAt` in `animalPose.ts`). (4) the capybara's face anchor is wider (0.44) and set back onto the eyes. (5) back anchors face up and back between the shoulders (their turn was upside down), so the backpack is on the spine and the cape lies over the back and moves with it. New tests "the review fixes" in `animalPose.test.ts` (15; 12 of them fail on f8bf8d1). Stills re-rendered for the two species. Checks: `animalPose.test.ts` 53 passed; `pnpm test` 236 files passed, 2 skipped (2,995 tests passed, 22 skipped); `pnpm run build` built; `pnpm exec harness check` all ✓. Budgets unchanged (fox 11 calls, capybara 10).
- 2026-11-29 ux-designer: reviewed: matches (all five send-back points fixed; den motion on computer, phone and reduce motion checked on the running app)
- 2026-11-29 tester: passed (pnpm test, build, harness check green; creature tests twice; per-species caps, colours, other species, outfit anchors, phone and reduce-motion rules checked; only the two species' stills changed; no pet names)
- Remaining: Hanna looks at both on her own computer and says they are right (Done when 4); then push and PR when she says so.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
