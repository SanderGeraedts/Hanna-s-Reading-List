---
id: D-0120
title: "Her dog's settings are one compact 'dog' key in the extras entry, at most 400 bytes; her own treats are capped at 10 to make room"
description: "Name, coat colours, companion switch, current route, the book-countries route's countries, settled kilometres and day, finished routes, found toys, the friendship total and today's care counts ride in one 'dog' key of the D-0107 extras entry with short keys and its own cleaner; her own treats go from at most 20 to at most 10 (Hanna, 29 Nov 2026), so the worst case is about 3.7 kB of the 5 kB extras and 17.6 kB of the 20 kB field, and nothing needs Sander."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [dog, extras, storage, treats]
---

# Context

Hanna asked (28-29 November 2026) for her own dog in the book room, with friendship that only
grows (daily caps per care action) and walks along real routes (D-0121 to D-0123). D-0107
sketched `dog?: { name?, breed?, colours?, route? }`; D-0117 found that after darts the extras
entry had about 200 bytes left in the worst case, so the dog (with care counts) and the music
practice tick did not fit next to 20 full treats. On 29 November Hanna chose to **cap her own
treats at 10 at a time** (was 20) to make room, rather than call Sander for a new field.

Measured on 29 November 2026 with the D-0107/D-0117 worst-case shapes (49 challenges, 10 full
years of kept days, a full `darts` key): challenges 13,915 bytes; extras with 20 full treats
4,888 bytes (one full treat is about 163 bytes); with 10 full treats 3,258 bytes. A worst-case
`dog` key as below is about 290 bytes and two practice years as bitmaps about 160 bytes: with 10
treats the extras are about 3,700 bytes and the whole field about 17,600 bytes.

T-0139's treats are not live yet (only on local branches), so lowering the cap removes nothing
she has saved.

# Decision

1. **Treats: at most 10.** `MAX_TREATS` becomes 10; the cleaner keeps the newest 10, as it kept
   the newest 20 (D-0107 §4 and §6 otherwise unchanged). The text reads "10 treats is the most."
2. **One key, short names.** `dog?: Dog` in the extras entry, with its own cleaner (`cleanDog`),
   cap and round-trip test, added the D-0107 way. Every sub-key is optional; unknown sub-keys are
   dropped. **There is no breed key**: only her own dog's breed exists (D-0121).

   | key | holds | rule |
   |-----|-------|------|
   | `n` | the dog's name, typed by her in the app | trimmed, at most 20 characters (an emoji counts as one) |
   | `c` | coat colours (left out: the model's own nearly white-gold) | up to 3 colours as 6 hex digits each, run together (at most 18 `[0-9a-f]`): coat, lighter feathering, nose and eye rims |
   | `m` | companion | `1` = the dog does the shelf pet's jobs (D-0121 §6); left out = the shelf pet |
   | `r` | current route | one letter from the app's route list (D-0123); left out = not picked yet |
   | `b` | the book-countries route's stops, fixed when picked | ISO 3166 alpha-2 codes run together, at most 16 countries (32 `[A-Z]`) |
   | `s` | the last day whose walk is settled | `yyyy-mm-dd` |
   | `w` | kilometres walked on the current route through `s` | tenths of a km, whole number 0-99,999 |
   | `f` | finished routes, in order | route letters, at most 16 |
   | `y` | toys found on walks and kept | toy letters from the app's list, at most 16 |
   | `p` | friendship points | whole number 0-99,999, **only grows** (D-0122) |
   | `d` | the day of the care counts in `a` | `yyyy-mm-dd` |
   | `a` | that day's care counts | 6 digits: walk, petting, washing, brushing, treats, fetch, each 0 to its daily cap (D-0122 §2) |

3. **Only grows, also when two copies meet.** When two devices' copies meet, `p` takes the
   larger; `w` and `s` for the same `r` take the larger; `f` and `y` the longer (they only ever
   grow at the end); `a` for the same `d` takes the larger digit each. The cleaner never lowers
   `p`. This logic lives in the dog module, not in `src/lib/shelfMerge.ts`.
4. **Budget.** The `dog` key, serialised, stays under **400 bytes** (worst case about
   290 bytes). With it and 10 treats the extras entry stays under 5 kB (about 3.7 kB worst case,
   even with a two-year practice bitmap) and the whole field under 20 kB (about 17.6 kB). The
   D-0107 worst-case tests run with a full `dog` key and 10 treats.
5. **Nothing else is saved.** Mood, level, tricks, pace, postcards, today's kilometres, the
   muddy state and badges are worked out from her books, the day and these keys.

# Consequences

- No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, the save parts of
  `src/lib/library.ts` or `deploy/nas/`.
- About 1.3 kB of the extras budget stays free in the worst case, enough for the music practice
  tick (a bitmap, about 160 bytes for two years).
- An old browser tab drops the extras when it saves challenges (D-0107); dog progress written
  in that window can be lost; hourly snapshots hold it.
- The dog's name is her content: it is only ever in her saved extras, never in the repository,
  tests, tasks, pull requests or logs.

# Guidance for agents

- Never write the dog's real name anywhere in the repository; tests use made-up names.
- Never lower `p`; a test proves the cleaner and the merge keep the larger value.
- A new dog setting needs a new look at this budget first.
