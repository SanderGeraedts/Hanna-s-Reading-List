---
id: T-0154
title: "Her dog part 1: her golden retriever girl in the book room, care, tricks, petting, friendship and the companion choice"
description: "A realistic, nearly white-gold golden retriever girl (3D model by a Fable agent) with lilac things lives in the book room: basket, armchair on logged pages, brings the next book, a daily mood, tap for tricks, stroke for petting, toys; six care actions with daily caps grow a friendship that only grows to Best friend; a Dog / Shelf pet choice in the room panel; her settings in one 'dog' key of the extras, with treats capped at 10 to make room."
status: Done
size: full
depends_on: []
decisions: [D-0120, D-0121, D-0122, D-0107, D-0110, D-0117, D-0112, D-0102, D-0103, D-0105, D-0104, D-0093, D-0033, D-0040, D-0045, D-0002, G-0019, G-0026, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Part 1 of 2 of the backlog item "Your dog and reading walks" (Hanna, 28-29 November 2026). Hanna
wants **her own dog** in the app: a small golden retriever girl with a very light, nearly
white-gold coat. The name is typed by Hanna in the app; **never write the dog's real name
anywhere** (code, tests, this file, commits, pull requests): tests use made-up names.

1. **Storage first** (D-0120): `MAX_TREATS` 20 → 10 (with the "10 treats is the most." text and
   the treats tests), and one compact `dog` key in the extras entry with `cleanDog`, its cap of
   400 bytes, a round-trip test and the "only grows" merge of D-0120 §3. Build the cleaner for
   **every** key in D-0120's table now, including the walk keys part 2 uses (`r`, `b`, `s`, `w`,
   `f`, `y`), so part 2 changes no stored shape.
2. **Meet your dog** (D-0121 §1): tapping her empty basket in the book room opens a short
   set-up: her name, up to three coat colours (defaults: the model's own nearly white-gold),
   done. Nothing is saved before done; colours can be changed later in her panel.
3. **The 3D dog** (D-0121 §2-§4, §8): realistic golden retriever shape and movement, lilac
   collar, leash and basket cushion, pastel bowl and toys, the Best-friend heart on the collar
   once reached. **Only the 3D model is built by a Fable agent** (Agent model `fable`), in its
   own module; the developer gives it the brief (shape, the poses and moving parts listed in
   D-0121 §2 and §5, the budget of D-0121 §8) and builds everything else.
4. **In the book room** (D-0121 §5): basket and sleep; trots to the armchair and wags when pages
   are logged; brings the next book (read-next rules) after the finishing party; a few toys lying
   around; the daily mood (happy, sleepy, longing; never sad).
5. **Tap = trick, stroke = petting** (D-0121 §5), on phone and computer.
6. **Care and friendship** (D-0122): walk (her reading day, counted once, also for days she
   didn't open the app), petting, washing while muddy (rainy garden weather on a reading day),
   brushing (a shine for the day), treats, fetch; the daily caps; the ten levels and their
   thresholds; tricks at levels 3, 5 and 7 and the last trick at Best friend; the Best friend
   badge in `src/lib/badges.ts`. The pace factor is worked out here too (part 2 uses it).
7. **Her panel** ("<name> and you", D-0121 §7), opened from the basket once she has met her
   dog: the friendship heart with the level name and a soft bar, the care actions, the tricks she
   knows, her colours. Leave a place for part 2's walk, map and postcard album.
8. **Companion choice** (D-0121 §6): "Your companion: Dog / Shelf pet" in the 🎨 room panel,
   saved as `m`; left out = the shelf pet. With Dog chosen, the dog does the finishing party's
   cheer, the welcome-back greeting and carries the bookshop order note; the shelf pet steps back.

Not in this part (T-0155): routes, kilometres, the map, postcards, toys found on walks, route
badges and tricks, the dashboard line.

# Done when

1. `pnpm test` passes, with new tests (next to the code in `src/lib/`) proving at least:
   - `cleanDog` round-trips every key of D-0120's table, drops unknown keys and bad values,
     trims the name to 20 characters without cutting an emoji, never lowers `p`, and keeps the
     key under 400 bytes for the worst case;
   - the merge of two copies takes the larger `p`, the larger `w`/`s` for the same `r`, the
     longer `f` and `y`, and the larger digit of `a` for the same `d`;
   - the D-0107 worst-case tests (in `ownChallenges.extras.test.ts`, `keptDays.test.ts` and
     `darts/store.test.ts`) run with 10 treats and a full `dog` key, and keep the extras under
     5 kB and the whole field under 20 kB; `MAX_TREATS` is 10 and an 11th treat can't be added;
   - friendship: each care action gives its points only up to its daily cap (13 a day at most),
     the counts start again on a new day, a walk counts once per reading day (not for a day of
     only sleep reads or only kept days), a missed reading day is counted the next time and
     never twice, washing gives points only while muddy, muddy only on a rainy reading day;
   - levels from points at each threshold (39 → 1, 40 → 2, 899 → 9, 900 → Best friend), the
     pace factor 1.00 at level 1 and 1.45 at Best friend, the tricks known at levels 1, 3, 5, 7
     and 10 (the last trick only at Best friend), and the Best friend badge;
   - the mood: happy on a reading day, sleepy on a day without reading yet, longing after two
     days without, and never another mood;
   - who the companion is: the shelf pet when `m` is left out, the dog with `m: 1`;
   - a budget test: the dog with her basket and toys at most 8 draw calls and 6,000 triangles.
2. `pnpm run build` passes and `pnpm exec harness check` passes.
3. `git grep -n -i` for the dog's real name (the lead has it; it is not written here) finds
   nothing in the branch.
4. The UX designer's review after the build confirms, on the local app with demo data at 375 px
   and 1280 px: the empty basket and "Meet your dog" (nothing saved before done); the dog reads
   as a golden retriever, more realistic than the creatures, nearly white-gold, with a lilac
   collar and basket cushion; she trots to the armchair when pages are logged and brings the
   next book after a finish; a tap does a trick and a stroke (and a long press on a phone) pets
   her with hearts, never confused; the panel shows the heart, level name, care actions, tricks
   and the kind "grows again tomorrow" line past a cap; the companion choice in 🎨 swaps who
   cheers in the finishing party, greets in the welcome card and carries the order note; no
   sad or reproachful look or line; pastel text passes the contrast test; reduce motion keeps
   her still apart from a wag.
5. Hanna confirms on her local test that the dog looks like her dog and feels right (this keeps
   the task Doing with a `Remaining:` line until she does).
6. (UX designer) At 375 px upright and at 1280 px: the basket stands in front of the case's left
   foot and is fully in view; at rest the dog covers no title; she never stands on the right side
   (plant, season pieces, tree, fireplace) or on top of the case; on the phone she trots to the
   left edge of the frame on logged pages.
7. (UX designer) The panel's words are as in *Design* §5: the three mood lines, the ten level
   names, "Next: <level name>", the six care tiles with their dots (Bath a button only while
   muddy; *Biscuit*, never *Treat*), "She loves it!" and "She loves it! Friendship grows again
   tomorrow.", and the trick chips with the muted "Learns at <level name>" ones. No points or
   numbers to chase are shown.
8. (UX designer) By keyboard alone: the 🎨 panel's **Meet your dog ›** / **<name> and you ›**
   link opens the panel, every care tile and trick chip works with Enter, Esc closes and focus
   returns; a screen reader hears the heart's level line and each care result once.
9. (UX designer) The companion row starts on Shelf pet; Dog is muted until she has met her dog;
   closing *Meet your dog* before Done leaves the basket empty and nothing saved.

# Notes

- Storage: D-0120 (measured worst case with 10 treats and a full dog key: extras about 3.7 kB of
  5 kB, field about 17.6 kB of 20 kB). Nothing in `src/server/shelf.ts`, `src/lib/shelfMerge.ts`,
  the save parts of `src/lib/library.ts` or `deploy/nas/`. If the build finds it can't fit
  without them, stop and tell the lead: that needs Sander.
- Code to read: `src/lib/extras.ts` (where `dog` joins `darts` and `keptDays`),
  `src/lib/darts/store.ts` (the model for a compact key and its cleaner),
  `src/lib/ownChallenges.extras.test.ts`, `src/lib/keptDays.test.ts`,
  `src/lib/darts/store.test.ts` (worst-case tests), `src/components/TreatsBlock.tsx` and its test
  (the 20 → 10 text), `src/lib/garden/weather.ts` (rain for muddy),
  `src/lib/readNext.ts` (the next book), `src/lib/creatures/shelfPet.ts`,
  `src/components/creatures/useShelfPet.ts`, `src/components/FinishParty.tsx`,
  `src/components/WelcomeCard.tsx`, `src/components/bookshop/` (the shelf pet's three jobs),
  `src/components/RoomPanel.tsx` and `src/components/RoomExtras.tsx` / `src/components/nook3d.ts`
  (the room and the armchair), `src/components/creatures/denBudget.test.ts` (the budget test to
  copy), `src/lib/badges.ts`.
- Earlier tasks this builds on: T-0139 (treats and the extras entry), T-0143 (kept days),
  T-0150 (darts key), T-0125 (armchair), T-0145 (pastels), T-0148 (realistic creatures, for
  contrast: the dog is more realistic still, and is not a creature).
- Hanna's standing rules: work stays local (commit locally, no push, no pull request) until she
  says; keep usage low (Fable only for the 3D model); phone budget rules (D-0033 §13, D-0040).
- No question for the Engineer: nothing here touches the server at Sander's home.

# Design

Written 2026-11-29 by the UX designer, before the build. Looked at: the book room in
`RoomExtras.tsx` (the reading corner left of the case and not drawn on an upright phone; the plant
and the season pieces right of it, the season pieces on the floor strip in front of the right
foot), the 🎨 panel (`RoomPanel.tsx`, `.room-sheet`: a side card on a computer, a bottom sheet of
at most 60 % on a phone), the shelf pet's three jobs (`FinishParty.tsx`, `WelcomeCard.tsx`,
`BookshopCard.tsx`'s `pet`), the pastel tokens (D-0112), and the room plans of the other branches:
T-0144 (weather window on the wall above the case, right of the middle; now-reading stack in the
middle of the top; framed favourite left of the middle; mug beside the stack; fireplace on the
floor right of the case), T-0146 (Christmas tree at the right front corner of the case, wreath on
top of the case left of the middle) and T-0151 (wall board and cabinet right of the case, not drawn
on an upright phone). The dog's name is written `<name>` here; the app shows what she typed. The
words are English, like the rest of the app. Nothing asks in a pop-up (D-0013): everything waits
in her panel.

## 1. Where she lives

| | Computer, tablet, phone held sideways | Upright phone |
|---|---|---|
| Basket | On the floor **in front of the case's left foot**, turned a little towards the room, between the case and the reading chair | The same place: the left end of the floor strip in front of the case, fully in frame |
| Toys lying around | Beside the basket and along the left half of the floor strip | The same, at most 3 shown |
| Armchair spot (pages logged) | She sits at the front of the reading chair | The chair is out of frame: she trots to the **left edge of the frame**, sits facing the room and wags |
| Fetch | The ball rolls along the floor strip to at most the middle of the case, and back | The same |

- **The right side stays clear**: plant, season pieces, Christmas tree, fireplace, wall board. She
  never walks there and never goes on top of the case (stack, mug, wreath and frame stay as they
  are), and never stands in front of the weather window or the fireplace opening.
- **Never in front of a title at rest.** Curled in her basket or sitting by it she stays below the
  bottom shelf's lower edge. While trotting, fetching or doing a trick she may pass in front of the
  bottom row for a moment. If at that height she is too small to read as a dog on a 375 px phone,
  the basket moves further out to the left corner of the frame; she is not made bigger.
- **Size:** a small adult retriever: lying curled, about as long as two book spines are tall.
- **The empty basket** (before *Meet your dog*): the same basket with its lilac cushion, empty,
  with a small gold paw-print tag on its rim. It is drawn only once her shelf has loaded, so a dog
  she has met never flashes an empty basket first.

## 2. Her look (the brief for the Fable model, D-0121 §2-§4)

- A real golden retriever girl, a small adult: soft drop ears, a gentle muzzle, warm dark brown
  eyes, a black nose, feathering on the chest, the backs of the legs and the tail. Coat **very
  light, nearly white-gold** (cream on the body, a touch more gold on the ears and back). A calm,
  kind face; not plush, not big-headed, not the creatures' style.
- **Lilac collar** (`--pastel-lilac`, `#c8b1ee`) with a small round tag; at Best friend a **small
  gold heart** hangs there instead of the tag. The **lilac leash** lies folded over the basket's
  rim (part of the basket). Basket of light woven wicker with a **lilac cushion**; bowl mint; the
  bath tub (only while washing) baby blue; toys in the other pastels.
- **Poses and moving parts** the behaviour needs: stand, trot (loop), sit, lie, sleep curled, on
  her back (belly rub), play bow (*Take a bow*), play dead (flops onto her side, paws up, then pops back up wagging; Hanna's choice, 29 Nov, in place of sit pretty), on her hind legs
  (dance), one paw raised (paw, high five, wave), paws over her eyes (peekaboo), spin (from
  stand), head tilt, ears up, eyes closed, mouth closed / open / carrying (a book, a toy or an
  envelope), a tail wag that can run on its own (for reduce motion), a body shake (after the
  bath), a coat sheen (a material setting for "shiny"), and muddy paws and belly (a second shade).
- Budget: with basket, cushion, leash, bowl and toys at most **8 draw calls and 6,000 triangles**;
  the toys merged into one geometry.

## 3. In the room, day by day

| Moment | What she does |
|---|---|
| Nothing happens | Sleeps curled in her basket; now and then an ear twitches (computer only) |
| The room appears on a day she read (happy) | Lifts her head, wags, settles again with her chin on the rim |
| No reading yet today (sleepy) | Stays curled, opens one eye, a slow wag |
| Two or more days without reading (longing) | Sits in her basket looking to the left (the door side). When the room appears she **perks up**: ears up, jumps out, wags hard, one happy hop, then back to her basket. Never droopy, never turned away, no tears, no grey look |
| Pages logged | Trots to the armchair spot (§1), sits, wags for about 3 s, trots back (when logged elsewhere in the app: the next time the room is in view that day) |
| A book finished | After the finishing party has ended (D-0102) she comes out with **the next book in her mouth** (readNext's choice, coloured like that book's spine), lays it by her basket and sits beside it, wagging. A tap on the book opens that book's panel. It stays until opened or the day ends. If readNext has no next book, she does a happy spin instead |
| Muddy (a rainy reading day, D-0122 §3) | Brown-grey paws and belly, just as happy; clean after the bath or the next day |
| Shiny (brushed today) | A soft sheen on her coat for the rest of the day |
| A level reached | A small lilac heart floats above the basket until she opens the panel; there the new trick plays once |

- **Tap = a trick.** A tap on her (no movement of more than 6 px) plays a trick she knows, not the
  same as last time, with its name in a small lilac bubble above her for 1.5 s ("Paw!").
- **Stroke = petting.** A drag that starts on her (more than 6 px) is always petting, never a tap,
  and moves neither the room nor the page; on a phone a long press (600 ms) works too. While
  stroked she leans into the hand, closes her eyes and wags; after about 2 s she sometimes (one
  in three) rolls over for a belly rub. Small pink and lilac hearts float up. Each second of
  stroking counts as one petting, within D-0122's cap.
- A tap on a toy throws it: that is fetch (§5).
- **Reduce motion:** she stays where she is; only the tail wags. A tap shows the trick's bubble and
  a wag; a stroke shows hearts that fade in and out without floating; the next book simply lies by
  the basket; logged pages give a wag in the basket.
- **Phone:** she rests unless tapped, stroked or an event happens; rendering stops when the page is
  hidden.

## 4. Meet your dog (the first time)

A tap on the empty basket, or **Meet your dog ›** in the 🎨 panel (§6), opens a panel in the same
place and style as the 🎨 panel (side card on a computer, bottom sheet on a phone):

- Heading **"Meet your dog"**, × (label "Close") top right; Esc closes.
- A drawn portrait of her: one small SVG drawing (white-gold retriever head and shoulders, lilac
  collar), used again on the order note and, in part 2, on the postcards. It follows the colours
  live.
- **"What's her name?"** with a text field (placeholder "Her name", at most 20 characters, an
  emoji counts as one; extra characters are simply not taken).
- **"Her colours"**: three round swatches labelled **Coat**, **Feathering** and **Nose & eyes**;
  each opens the device's colour picker. Under them a small link **"Back to her own colours"**.
- **Done** (gold, the app's main button), active once the name has a character.
- Close or Esc before Done: nothing is saved; the basket stays empty.
- After Done the panel becomes *<name> and you* (§5). In the room she trots in from the left,
  sniffs her basket, steps in, turns round once and lies down, wagging. For screen readers one
  polite line: "<name> is home."

## 5. Her panel: "<name> and you"

A tap on her is a trick, so the panel opens from **the basket** (its rim and cushion, with or
without her in it), from **<name> and you ›** in the 🎨 panel, and in part 2 from the dashboard
line. Same place and size as the 🎨 panel; on a phone at most 60 % high, so she stays in view
above it. From top to bottom:

1. **Head:** the small portrait, **"<name> and you"** (wraps onto two lines with a long name,
   never cut), ×. Under it the mood line, muted:
   - happy: "Happy and ready to play"
   - sleepy: "A bit sleepy today"
   - longing: "She missed you! 🐾" (happy as soon as pages are logged today)
2. **Friendship:** a heart (about 56 px) that fills from the bottom in lilac as she comes closer to
   Best friend, the **level name** beside it in bold, a soft lilac bar to the next level and
   "Next: <level name>" under it. No points anywhere. At Best friend: a full heart with a thin gold
   edge, "Best friend" and "Forever. 💛" in place of the bar.
   Level names: 1 New friends, 2 Getting to know you, 3 Sniff buddies, 4 Walk pals, 5 Good pals,
   6 Cuddle crew, 7 Partners in reading, 8 Inseparable, 9 Soulmates, 10 Best friend.
   On reaching a level: "You're <level name> now!" (and "She learned <trick>." when the level
   teaches one) shows here for the rest of that day, with a few hearts.
3. **Today** (care): tiles, 3 across on a phone, 6 on a computer. Each tile: an icon, one word, and
   dots for today's count up to its cap (filled lilac, empty outlined).
   - **Walk** 🐾 (1 dot), not a button: "Done ✓" on a reading day, "After your first pages"
     otherwise, "Muddy paws" on a rainy reading day until washed.
   - **Pet** 💜 (3 dots): a button (the keyboard and screen-reader way); stroking in the room
     counts the same.
   - **Bath** 🫧 (1 dot): a button only while she is muddy; otherwise the tile reads "Clean ✓". A
     baby-blue tub appears by the basket, she steps in, **pastel bubbles** (pink, mint, baby blue,
     lilac, butter) rise and pop, she steps out and **shakes**, clean and wagging.
   - **Brush** 🪮 (1 dot): a pastel pink brush strokes along her back three times and her coat
     gets its sheen; the tile then reads "Shiny ✓".
   - **Biscuit** 🦴 (2 dots): a bone-shaped biscuit drops into her mint bowl, she crunches and
     wags. Called *Biscuit*, not *Treat*, so it is never mixed up with her own treats (T-0139).
   - **Fetch** 🎾 (2 dots): the mint tennis ball rolls along the floor, she runs, brings it back,
     drops it and sits.
   On a phone a care button lowers the sheet to a slim bar ("<name> and you ˄") while the action
   plays in the room (2-4 s), then raises it again. After an action: hearts, and one line under
   the tiles, in a polite live region: **"She loves it!"**; past that action's cap: **"She loves
   it! Friendship grows again tomorrow."** The action plays every time, cap or not.
4. **Tricks:** the tricks she knows as lilac chips; each chip is a button that makes her do it.
   Tricks still to come are muted chips without a button: "Learns at <level name>", "After a
   finished walk" (part 2), and for the last one "A secret for Best friends".
   Names: from the start **Sit**, **Paw**, **Roll over**; Sniff buddies (3) **Spin**; Good pals
   (5) **High five**; Partners in reading (7) **Wave**; finished walks in part 2, in the order
   they are finished: **Play dead** (Hanna's choice, 29 Nov, in place of Sit pretty), **Peekaboo**, **Dance**, **Head tilt**; Best friend **Take
   a bow**.
5. *(Part 2 puts Walks, the map and Postcards here, between Tricks and Her look.)*
6. **Her look:** "Name" with her name and an **Edit** link (the field from §4), "Colours" with the
   three swatches and "Back to her own colours". Changes save on their own, like the 🎨 panel.

## 6. Companion choice (in 🎨 Your room)

A new row **"Your companion"** under *Books*, with two chips in the room panel's style: **Dog** and
**Shelf pet**. It starts on **Shelf pet** (`m` left out). Before she has met her dog the Dog chip
is muted, with "Meet your dog first" under it. Under the row always one link: **Meet your dog ›**
before, **<name> and you ›** after.

With **Dog** chosen, she does the shelf pet's three jobs and the shelf pet stays in its den:
- **Finishing party:** instead of the shelf pet's hop she jumps up from her basket, spins and wags
  among the confetti; where the party names the pet, it names <name>. In the bigger party (last
  book of a series) she also dances on her hind legs. Then the next book (§3).
- **Welcome back** (D-0105): instead of the shelf pet's wave she runs to the front of the floor
  strip and hops; the card's pet line reads "<name> is so happy you're here!".
- **Order note** (T-0136): her small portrait holds the note, and "<name> brought an order"
  replaces the pet's name.

With **Shelf pet** everything is as today; the dog stays in her basket and can still be tapped,
stroked and cared for.

## 7. Keyboard and screen reader

- The 3D room is not reachable by keyboard, so every dog action also has a button: **Meet your
  dog ›** / **<name> and you ›** in the 🎨 panel; Pet, Bath, Brush, Biscuit and Fetch; the trick
  chips. The next book also waits in *Waiting for you* (D-0102).
- Panels: `role="dialog"` labelled "Meet your dog" / "<name> and you"; focus goes to the heading
  on open and back to the link or basket on close; Esc closes; Tab stays inside.
- The heart reads: "Friendship: <level name>, level 4 of 10. About halfway to <next level name>."
  (in words: "just started", "about a quarter", "about halfway", "almost there").
- Care tiles read: "Biscuit, 1 of 2 today"; "Walk: done today". Results and a level reached go to
  a polite live region, once.
- Swatches: "Coat colour", "Feathering colour", "Nose and eyes colour".

## 8. Other states

- **Loading:** no basket and no dog until the shelf has loaded; the 🎨 links show once her dog
  settings are known.
- **Offline / a save fails:** nothing new: her dog settings travel with the shelf's own saving and
  its existing offline note; care done offline counts and goes up with the next save.
- **Long name:** 20 characters, an emoji counted as one; wraps in heads and lines, never cut in the
  middle of an emoji, never scrolls sideways.
- **Evening look** (D-0045) and **night mode** (D-0085): she sleeps curled more in the evening;
  the panel uses the pastel pairs already in `colours.test.ts` for night mode.
- **Darts look, Christmas:** nothing changes on her; nothing of hers stands where their pieces are.
- **Muddy against the weather window:** muddy follows the garden's invented weather (D-0122 §3),
  the window her town's weather (T-0144), so on some days the window is sunny while she has muddy
  paws. Accepted for now ("it rained on the walk"); if Hanna minds, that is for the architect to
  settle as one weather for both.

## Review after the build (2026-11-29, UX designer)

Looked at on the local dev server (port 3351, no account server, demo books, a made-up name) on
the combined branch T-0155-dog-walks (includes 838eb4b and the look update), at 1280×800, 390×844
and 320×700, with Playwright screenshots of each state.

**Matches**
- 1280: the basket stands in front of the case's left foot, between the case and the reading chair;
  she **sits in the basket** on the lilac cushion; the right side (plant, pumpkins, mug) is clear;
  nothing of hers is on top of the case. She reads as a light, near-white retriever with apricot
  ears and a lilac collar, clearly more real than the creatures.
- Pages logged (+1 on the dashboard, then back to the shelf): she trots out and sits at the front of
  the reading chair, then goes back.
- Tap: a trick with its lilac bubble ("Roll over!"). Stroke: eyes closed, leaning in, pink and lilac
  hearts float up; a drag was never taken as a tap.
- Meet your dog: the 🎨 row starts on **Shelf pet**, Dog muted with "Meet your dog first" and the
  link; a 20-character name with an emoji is taken whole and wraps in the panel head.
- Panel: mood line, the heart with level name, soft bar and "Next: <level>", no points; six tiles
  with lilac dots (Walk "Done ✓", Bath "Clean ✓" and not a button while clean, *Biscuit*); after
  three biscuits "She loves it! Friendship grows again tomorrow."; "You're Good pals now! 💜 She
  learned High five."; trick chips with muted "Learns at <level>", "After a finished walk" and "A
  secret for Best friends"; **Play dead** appears as the first route trick after a finished walk.
- Companion: with Dog chosen the order note shows her portrait and "<name> brought an order".
- Nothing sad or reproachful seen; 320 px has no sideways scroll.

**Differences**
1. **Must fix: upright phone framing.** At 390 the first view is the top of the case; her basket is
   only reached by scrolling to the bottom, and there she is cut off by the screen's left edge
   (her box starts at x = -38) and sits behind the round 📖 button. Decision (keeps the phone
   camera as it is: the one lift stays the stack/window/frame's, D-0106 note; no zoom-out):
   - she stays on the floor (a dog on the case or in front of the books is wrong);
   - on an upright phone the basket moves right so it is fully in frame, clear of the 📖 button's
     column (its left edge at least 12 px right of that button), and is drawn at about 0.8 of her
     size there, so lying curled she is at most about 45 % of the screen width; at the bottom of the
     scroll the basket's front rim stays above the page bar;
   - a new round button **🐾** in the right-hand column (above 🎨), on an upright phone only, label
     "Go to <name>" (before she has met her: "Go to the basket"): it eases the shelf's own scroll
     down to the floor; at the floor it reads "Back to the books" and eases up. A small lilac dot
     on it while something of hers waits out of view (the next book, a postcard envelope, the level
     heart, or the longing perk-up). Nothing scrolls by itself.
2. **Should fix: 1280×800, the basket's front rim, the bowl and the bone are cut by the bottom of the
   screen** (her box ends at y = 823). Move them back towards the case until the rim is in view.
3. **Not seen by me yet (check in the re-review):** the dog's cheer in the finishing party and the
   next book in her mouth (my +10 to 300 of 300 pages did not finish the book, so no party ran);
   reduce motion on a tap (bubble and wag only); on a phone the sheet lowering to a slim bar during
   a care action.

**Verdict:** back to the developer for 1 and 2; then I look again at 390 and 1280, including the
three open checks in 3.

## Second review after the build (2026-11-30, UX designer)

Looked at fresh on the local dev server (port 3010, no account server, 40 made-up books in the
browser, a made-up name) on T-0155-dog-walks at e21433c, with screenshots at 1280×800 and 390×844.

**Matches (the send-back of 840ed44)**
- **She sits ON the basket.** Curled asleep at rest she lies on top of the lilac cushion, her legs
  and side above it and her chin on the rim; standing after *Meet your dog* her paws are on the
  cushion. Nowhere does she sink into it, at 1280 or at 390.
- **1280×800: the basket is in view.** Front rim, paw tag, bowl, bone, ball and duck are all above the
  bottom of the screen; the basket stands in front of the case's left foot, between the case and the
  chair; the right side (pumpkins, mug, plant) stays clear; she covers no title.
- **390 upright: the 🐾 button.** It sits above 🎨 in the right-hand column, reads "Go to <name>", and
  carries the small lilac dot while a postcard waits. A tap eases the shelf down to the floor and
  the button then reads "Back to the books". At the floor the whole basket is in frame, clear of the
  left edge, drawn smaller, and its front rim is above the page bar. Nothing scrolls by itself.
- **Accepted:** at the floor on the phone she lies in front of the lower ends of the bottom row
  (author line and medal of five spines). The titles stay readable, and the books are seen whole
  in the first view, so this stays. Also accepted: on the phone the round buttons overlap the
  right-hand pumpkin and a toy.

**Differences**
1. **Must fix at the merge with T-0156 (the music corner), not visible on this branch.** The music
   corner isn't on this branch, so I checked the two places by their numbers. T-0156 puts the corner
   at `MUSIC_AT` (the case's left side − 0.2, front + 0.28, turned 0.35, mirrored at 0.7). Its
   instrument stand (base 0.21 m wide once scaled, with the clarinet and oboe on it) then comes to
   about the case's left side − 0.18 to + 0.03 at front + 0.25. The basket is centred at the left
   side + 0.12, front + 0.24, and is 0.50 m wide, so its left rim is at about the left side − 0.13.
   **The instrument stand would stand in the left part of the basket.** Decision: the basket keeps
   its place, because both screen sizes are framed around it. The music corner moves so that no part
   of either stand is inside the basket or in front of it, for example further back towards the wall
   beside the case, clear of the lamp and the chair. Check: in the combined app at 1280×800 and
   1280×900, a screenshot shows the basket, the sleeping dog and both stands side by side with a gap,
   and the ♪ after a tap is not hidden by her.

**Verdict:** the dog's own fixes pass. SEND BACK only for 1, to be done where T-0156 and the dog
meet (T-0155's review has the envelope point). After that I look once more at the combined room.

## Third review after the build (2026-11-30, UX designer)

A quick look at the developer's screenshots of 2a0bc46 (dev server, `?demo=1`, made-up name) at
1280×800, 1280×900 and 390×844.

**Matches**
- **The music corner is clear of the basket.** The music stand, clarinet and oboe stand in front of
  the chair's near arm, left of the basket, with a clear gap at 1280×800 and 1280×900. Nothing
  stands in the basket or in front of it, and the sleeping dog covers neither stand.
- **The basket, the dog and the phone framing** look as they did when passed in the second review.

**Differences (none blocking)**
- Follow-up, not a send-back: with the demo shelf's Now-reading stack on the case, the camera's lift
  puts the case's foot at the screen's bottom at 1280×800, so the bottom edge cuts off the basket's
  front rim (at 1280×900 it only just fits). Changing the camera framing is outside this task. It
  goes to the architect as a separate small task: lower the room a little when the reading stack is
  on the case.
- Not checked in this quick look: whether the ♪ after a tap on an instrument is hidden by her. She
  lies well to the right of the stands, so that is unlikely.

**Verdict:** PASS. To the tester.

# Test

Tested 2026-11-30 by the tester on the local branch T-0155-dog-walks at 2f6d38f (it carries T-0154 and
the merge of combined-2026-11-30 with the music corner). There is no CI run for this local branch, so
the checks ran here once. `pnpm run build` was skipped on the lead's instruction (keep usage low).

**Checks**

```
$ pnpm exec vitest run
 Test Files  326 passed | 2 skipped (328)
      Tests  4109 passed | 22 skipped (4131)
   Duration  108.40s

$ pnpm exec tsc --noEmit -p .
(no output, exit 0)

$ pnpm exec harness check
✓ tasks: 120 tasks, index in step
✓ decisions: 117 records, index complete, 4 overrules valid
✓ engineers: 2 listed
✓ generated files: current
```

**New and affected tests, three runs with 4 workers** (src/lib/dog, src/components/dog,
musicCorner, ownChallenges.extras, keptDays, darts/store, treats, TreatsBlock, RoomPanel,
FinishParty, BookshopCard, practice, OwnChallenges.sync, darts/pages):

```
 Test Files  26 passed (26)
      Tests  227 passed (227)     (runs 1, 2 and 3 the same; no flaky test)
```

**Done when 3 (the dog's real name):** the tester wasn't given the name, so the check was a search
for any hard-coded dog name. `git grep -n -E "\bn: ['\"][A-Z]" -- src ':!*.test.*'` finds nothing. The
app takes her name only from `dog.n` (`name: dog.n ?? ''` in `DogContext.tsx`). The tests use made-up
names only (Pip 37×, Pippa 2×, Biscuit 1×, and Queen, Hanna, Old, x from other tests). A search of
`docs/` for "named / her dog <Name>" finds nothing. `docs/handover-2026-11-29.md` warns that the name
is in **older local commits** (T-0146 and the branches that merged it). Before any push, the lead (who
has the name) must run `git grep -i` and `git log -p -S` for it over the push range.

**Tried to break it** (with a throwaway test file, deleted afterwards, and the local dev server on
`?demo=1` with no account server):
- No dog set up: the dashboard line reads "🐾 Meet your dog". `walkNow` and `walkView` leave an unmet
  dog alone. The companion row test keeps Dog muted. Passed.
- Empty shelf: there are no darts pages, so nothing walks, there are no postcards, and the books'
  route can't be picked. Passed.
- The merge with the music corner. A practice tick (`updateExtras`) followed by a dog save
  (`saveExtras`) in one view keeps both. A tick in one view and a dog save in another view keeps
  both, and the next tick keeps the dog. Passed. One case was seen that a person can't reach: a dog
  save made with an extras snapshot taken *before* a tick in the same render batch drops the tick.
  This is because `DogContext.save` spreads `latest.current.extras`, and `saveExtras` merges `dog`
  and `keptDays` but not `practice`. Every dog save is one of her taps, so two can't fall in one
  batch. Noted for the developer, not a send-back.
- 390×844 and 1280×800: no sideways scroll (`scrollWidth` 390 and 1280). Her panel opens over the
  dashboard with the mood, the heart, the level, six care tiles and the trick chips.

**Record:** the status is Doing, with Hanna's look still open (Done when 5). The UX reviews after the
build are there (the third review is a PASS). Decisions D-0120 to D-0122 exist.

**Verdict: PASS** for T-0154. It stays Doing until Hanna has seen her dog (Done when 5). It goes in
together with T-0155, which is sent back (see there).

# Log

- 2026-11-29 architect: wrote the task from Hanna's brief (28-29 Nov) and recorded D-0120 (dog key in the extras, treats capped at 10; measured fits without Sander), D-0121 (the dog in the book room, Fable for the 3D model only, companion choice) and D-0122 (friendship); split from the walks (T-0155); size full; to the UX designer.
- 2026-11-29 ux-designer: designed (where she lives, her look for the Fable brief, the day in the room, Meet your dog, her panel with level names, care tiles and trick names, the companion choice, keyboard and other states); added Done when 6-9; to the developer.
- 2026-11-29 developer: Hanna's choice, 29 Nov: the first walk trick is **Play dead** (flops onto her side, paws up, pops back up wagging) in place of Sit pretty; Design §2 and §5.4 (and T-0155's chip list) updated, and the pose is in the model.
- 2026-11-29 developer: built (local only, no pull request, on Hanna's standing rule). Storage: `MAX_TREATS` 10 with its text and tests; `src/lib/dog/store.ts` (`cleanDog` for every D-0120 key incl. part 2's, 400-byte cap, `mergeDog` only-grows merge, save-back on load in `OwnChallenges.tsx`). `src/lib/dog/friendship.ts` (care caps, walk per reading day incl. missed days, muddy on a rainy reading day: the town's real weather when given (`rainyOn(day, townWeather)`, T-0144 is not on this branch, so the garden's for now; showers count as rain like the garden's `isWet`), levels, pace, tricks, mood), `companion.ts`, the Best friend badge (shown once she has met her dog). UI: Meet your dog and "<name> and you" (`src/components/dog/DogSheet.tsx`), the portrait, the companion row in 🎨, the dog in the room (`DogInRoom.tsx`: basket at the case's left foot, tap = trick, stroke/long press = petting with hearts, care actions, armchair on logged pages, next book after the party, perk-up when longing, reduce motion = only a wag), the dog's party cheer, welcome line and order note; the shelf pet steps back with Dog chosen. 3D model, poses and props by the Fable agent (`dogModel.ts`, `dogProps.ts`, `dogModel.test.ts`): 7 draw calls and 5,236 triangles on a phone with basket, toys, ball and book. Checks: `pnpm test` 279 files passed (3601 tests, 22 skipped); `pnpm run build` passed; `pnpm exec harness check` passed. Done when 3 (grep for the real name) is for the lead, who has the name; none was ever written by me (tests use made-up names).
- Remaining: the UX designer's review after the build (Done when 4, 6-9). Found for the designer/architect: on a 390 px upright phone the floor strip (and so the basket) is below the first view of the case until she scrolls down, so "fully in frame" needs a framing decision; at 1280 she rests with her chin on the basket rim, just in front of the case's bottom board. Then Hanna's look on her local test (Done when 5).
- 2026-11-29 developer: her look to match Hanna's own dog (from her description, by the Fable agent; no photo kept): near-white cream coat, fluffy chest ruff and feathering, golden-apricot floppy ears, liver nose, dark almond eyes, a slimmer head with a finer muzzle; the app's default colours follow (#f6eee2, #fbf7f0, #8a5a4e). Dog tests 44 passed, build and harness check passed. Hanna stopped Fable for the rest of the day: any further model tweak is for later.
- 2026-11-29 developer: send-back from Hanna ("melting into the basket"): she now rests her lowest point on the cushion in every basket pose (each pose's lowest point is measured once, `dogGround.ts`) and on the floor outside it; test `dogGround.test.ts` checks stand, sit, lie, curled sleep, belly rub, paw, peekaboo and play dead on low and high. Dog tests passed, build and harness check passed.
- 2026-11-29 developer: second send-back from Hanna ("not sitting in the basket": too high and towards the back): her support is now measured without the tail (it may rest on the cushion), she is centred over the cushion by her footprint's middle, and the margin is tiny; `dogGround.test.ts` checks every basket pose is neither in the cushion nor more than 1 cm above it. Dog tests passed, build and harness check passed.
- 2026-11-29 ux-designer: reviewed: back to the developer (must fix: upright-phone framing (basket fully in frame and smaller, a 🐾 'Go to <name>' button that scrolls to her); should fix: basket rim cut at 1280×800; party cheer, next book, reduce-motion tap and the phone sheet still to see).
- 2026-11-29 developer: UX send-back fixed (on T-0155-dog-walks, which carries T-0154). Upright phone: the basket moves right until its left edge is 12 px past the 📖 button's column (`clearOfQuickButton`), stands a little nearer the case, and she and her things are drawn at 0.65 (at 0.8 her resting pose took 60 % of a 390 px screen; at 0.65 about 46 %); the scroll's bottom on a phone now clears the page bar (the floor strip grows by the bar's height, no new lift or zoom), so the basket's front rim is above the bar; the seasonal pumpkins stand nearer the case on a phone, behind her basket; a round 🐾 button above 🎨 (upright phone only) "Go to <name>" / "Go to the basket" eases the shelf down to the floor and reads "Back to the books" there, with a lilac dot while a postcard, a new level or her longing waits out of view (the next book in her mouth isn't in that list yet). 1280×800: the basket stands 0.24 in front of the case (was 0.36); rim, bowl, toys and bone are in view. Checked on the dev server (port 3352, no account server, made-up name) with screenshots at 390×844 and 1280×800. `pnpm test` 284 files passed (3,646 tests, 22 skipped; new dogPhone.test.ts), build passed, `harness check` passed. Back to the UX designer.
- 2026-11-30 ux-designer: reviewed: SEND BACK (the dog on the basket, the 1280 basket in view and the phone framing with the 🐾 button pass; must fix where T-0156 meets this branch: the music corner's instrument stand would stand in the basket, so the music corner moves, the basket stays).
- 2026-11-30 developer: second UX send-back fixed. Merged the local branch combined-2026-11-30 (the music corner T-0156 and the rest) into this branch; 15 files had conflicts, all resolved keeping both sides (dog and practice keys side by side in the extras entry, its type, cleaner and save-back after a failed save; the badges get both the dog's and the darts' options; the page has both the dog's and the practice's provider; the scene has both the 🐾 floor props and the weather and fire props; Christmas hides the pumpkins and the phone still stands them nearer the case; both style blocks; decisions, lessons and the generated task index). The music corner moved: there is no room between the chair and the case at the wall (the chair's near arm reaches the case's corner, and the lamp stands at the wall), so it now stands left of the basket in front of the chair's near arm (`MUSIC_AT` the case's left side − 0.38, front + 0.39, turned 0.6, same size); the basket did not move. New `musicCorner.test.ts` checks every vertex of both stands is out of the basket with a 3 cm gap, left of the basket, and clear of the chair, the lamp, the case and the wall (it fails on the old place). Screenshots on the dev server (port 3010, `?demo=1`, no account server, made-up name) at 1280×800 and 1280×900: dog, basket and both stands side by side with a gap. Not for this task: with the demo shelf's Now-reading stack on the case the camera's lift (D-0106 §6) puts the case's foot at the screen's bottom at 1280×800 and 1280×900, so the basket's front rim, bowl and toys are below the edge there; for the architect and UX designer. Tests: full `pnpm exec vitest run` 326 files passed, 2 skipped (4,109 tests passed, 22 skipped); `tsc --noEmit` clean; `harness check` passed. Back to the UX designer.
- 2026-11-30 ux-designer: reviewed: PASS (music corner clear of the basket; follow-up for the architect: at 1280×800 the camera lift with the reading stack cuts the basket's front rim).
- 2026-11-30 tester: passed (vitest 4,109 passed, tsc clean, harness check passed, dog tests stable over 3 runs; dog and practice both kept when saved); goes in with T-0155, which is sent back.
- Remaining: Hanna confirms on her local test that the dog looks like her dog (Done when 5); before any push, the lead checks the older local commits for the real name (handover note).
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
