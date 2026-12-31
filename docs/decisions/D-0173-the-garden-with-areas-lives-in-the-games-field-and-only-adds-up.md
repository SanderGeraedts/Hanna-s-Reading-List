---
id: D-0173
title: "The walled garden with areas lives in the `games` field and is merged thing by thing; the old `garden` key is only read"
description: "Board, packets, placed and grown things move to one `wg` key in `games` (D-0136), with its own server functions and its own copy on the device. Every thing has an id and its own stamp, copies are added up and never overrule each other. The new version never writes `garden` again; what an older version places there later is added. No change for Sander."
status: Accepted
date: 2026-12-31
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [games, storage, sync]
---

# Context

T-0301 gives the walled garden four areas and lets twins grow further. Today the garden is one `garden` key in the extras entry (D-0107):
the newest stamp wins as a whole. Tested on 31 December 2026 against the real functions of `main`:

- An older version's `cleanGarden` drops areas, new things and everything past 60; `cleanChallenges` drops a new key in the extras. It
  then saves the whole list over the newer one. So nothing new can live in the extras entry, under any name.
- The `games` field (D-0136) is different. No version sends that field whole: `writeRoom` and `writePredict` on the server, and the bracket
  route in `deploy/nas/pb_hooks/`, change their own keys on the stored copy and leave the others. An older version never sends or sees a new key.

# Decision

1. **One new key, `wg`, in `games`**, with everything of the garden: `{ a, b: { n, o, s, g }, t: { <id>: <record> } }`.
   - `a`: how many areas are open, 1 to 4. It only goes up (the higher of two copies), so a gate never closes when she grows or moves things.
   - `b`: the board. `g` and `o` as today, `s` the moment of the change, `n` 1 once the new version changed it, else 0.
   - `t`: the placed things. A record is `<stamp>.<code><area><x><y>`: stamp in base 36, code two characters (`b1`), area `w` walled garden,
     `o` orchard, `p` pond, `m` meadow, x and y 0 to 100 in two base 36 characters each. `o` before the stamp means "taken from the old key".
2. **Ids.** Placed by the new version: `n` + stamp + 3 random characters. From the old key: place in the list (two base 36 characters) + code, `07b1`.
   Grown: `g<id>+<id>`, the two ids sorted. The id says what was used up, so no list of removed things is needed.
3. **Merging adds up.** All things of both copies; of one id the newest stamp, and one of the new version always beats one from the old key; at a
   tie the greater text. Then what a grown thing used up goes. The board is one whole: `n` 1 beats 0; then the most packets opened, then the
   newest (both `n` 0: the newest first). The order of merging makes no difference.
4. **The old `garden` key is only read.** The new version never changes it; it only passes it on, as `OwnChallenges.tsx` does today.
   It stays the garden as it was on the day of the move, so an older version still shows something true. On every load, and before every
   change, it is laid into `wg` by point 3: this is the move, and also how things placed later in an older version come in.
5. **Own way to the server:** `loadWalled` and `saveWalled` in `src/server/games.ts`, `readWalled` and `writeWalled` in `gamesStore.ts`. The server
   merges with what it holds, reads back once after writing and writes again when its own things are missing. Never write on `kept: false`.
6. **Own copy on the device**, a localStorage key of its own per account, not in the games room's copy: an older tab on the same device rewrites that one
   without keys it doesn't know. Every change reads that copy afresh, merges and writes. It goes up on every load and return to the page.
7. **Playing starts once the account's garden has been read on this device**; before that the garden can be looked at only. With an account whose
   server doesn't keep `games`, the game stays as it is today, with one area. Without an account `wg` lives on the device.
8. **The cleaner never cuts.** Too many things are kept, and a record or code it doesn't know is passed on as it is (at most 60 characters) and not drawn;
   the server also keeps keys inside `wg` it doesn't know. So a later version is safe from this one too.
9. **Limits** apply only when she places or moves: 60 things in an area, so 240 in all (was 60), and no placing above 16 kB. The server refuses only above
   20 kB. 240 placed things are 8.3 kB, 240 grown ones 11.6 kB. With the brackets (32 kB) and the games room (8 kB) that stays under the field's 64 kB.

# Rationale

A throwaway test ran a prototype of these rules with the real clean, merge and save functions: 1500 random histories of three devices, with old and
new versions mixed on one device, no signal, late saves, two saves at once and an emptied old list. Nothing placed or grown by the new version was
lost or moved, all devices ended the same, and the books were untouched. `a`, the read-back of point 5 and point 8 were not in the prototype: the task tests them. With today's rule, or when an older move could beat a newer one, the same test failed.

Considered: areas inside `garden`, or a new extras key (lost, see Context); writing the old key along with the new one (an older version's copy then can't be told
from a new change); a conditional save (Q-005), which needs Sander and doesn't stop an older version from dropping what it can't read.

# Consequences

- No change to `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `src/lib/library.ts` or `deploy/nas/`. Taking the release back leaves `wg` untouched.
- **Something can appear twice, never disappear.** When two devices play apart, or an older version places a thing after the move, the same bees may give a hive in
  both. Two devices that grow one hive with different twins get two bee houses.
- **The board is still one whole.** Growing on the board without signal on two devices keeps the work of one; the packets of the other come back. As today.
- **Two older versions still overrule each other**, as today. A new version keeps what it saw of either.
- Two saves in the same milliseconds can still undo one on the server. The device's own copy puts it back at its next visit, unless that copy was wiped before.

# Guidance for agents

- Never write `garden` from the new version, and don't change `cleanGarden`, `mergeGarden` or `MAX_PLACED`: they describe what older versions do.
- Never renumber areas or codes, and never remove a record in a cleaner.
- Everything that shows the garden or counts waiting packets (also the line on the home page) reads `wg` once it is there.
- A new writer of `games` changes only its own key on the stored copy.
