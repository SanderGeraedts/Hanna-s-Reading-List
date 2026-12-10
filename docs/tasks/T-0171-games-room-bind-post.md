---
id: T-0171
title: "Keep 30 special editions and 30 postcards by moving Bookbinding and Book post into the games field"
description: "Bookbinding and Book post move from the extras entry into the server's `games` field (D-0136 point 4) once it exists, with room for 30 each; without the field everything stays as now (12 each, in the extras)."
status: Done
size: full
depends_on: []
decisions: [D-0107, D-0136]
raised_on: 2026-12-06
done_on: 2026-12-09
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/344"]
---

# Goal

Hanna (6 Dec 2026) asked for 30 special editions in Bookbinding and 30 postcards in Book post
instead of 12 (Q-004). The extras entry (D-0107, 5 kB) has no room for that; the new `games` JSON
field (D-0136, 64 kB, added by the migration in PR #341 that Sander merges) does. This task moves
the `bind` and `post` keys there, as D-0136 point 4 planned:

- When the server keeps `games`: `bind` and `post` live there with caps of 30; the copies in the
  extras entry are moved over once (merged with what `games` already holds, nothing lost) and then
  taken out of the extras, so the extras get their room back. An old copy (in the extras, or on a
  device that was away) never overwrites newer games data, and two devices don't lose each other's
  work (Bookbinding: the newest change wins as a whole, as today; Book post: the copy with more
  parcels wins, names and Got its from either).
- When the server does not keep `games` (today, signed out, local): exactly as now, 12 each, in the
  extras entry, and nothing is ever written to `games`.
- The texts that say 12 follow the real cap.

# Done when

- `pnpm exec vitest run --exclude ".claude/**"` passes, including `src/lib/gamesRoom.test.ts`
  (caps of 30, move-over without loss, an old copy never wins, two devices, worst-case size of the
  whole `games` field under 64 kB), `src/server/gamesStore.test.ts` (no write when not kept, the
  brackets kept, a stale save not written) and `src/components/games/useGamesRoom.test.tsx` (the
  move-over end to end: extras keys removed, nothing lost; without the field nothing changes).
- `pnpm run build` passes.
- Hanna sees 30 kept in both games on the live site once Sander has merged PR #341 (a human check).

# Notes

- `src/lib/gamesRoom.ts`: the room's cleaner, merge, move-in and move-back (pure).
- `src/server/gamesStore.ts` / `src/server/games.ts`: `readRoom`/`writeRoom`, `loadRoom`/`saveRoom`;
  a save is merged on the server with what is there and keeps the other keys (`predict`).
- `src/components/games/useGamesRoom.ts`: this device's copy (one localStorage key per account,
  only once the server said it keeps the field), the sync on load and the move-over.
- `src/components/OwnChallenges.tsx`: `saveExtras`/`updateExtras` take an optional `drop` list, so
  the moved keys are taken out after the merge (the games' merge would otherwise put them back).
- Not touched: `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `deploy/nas/`.

# Design

The same screens; only the numbers in "Your newest 12 special editions stay here", "The newest 12
stay." and "The newest 12 are kept." follow the real cap (30 once the server keeps `games`).

# Test

# Log

- 2026-12-06 developer: built on branch `games-room-bind-post` (from `darts-predictions`, not pushed): the room (bind + post in `games`, caps 30, merged on the server, never written when not kept), the move-over from the extras with the extras keys dropped, the caps in Bookbinding and Book post and their texts, Dashboard and Albums reading from the room when kept. Check: `pnpm exec vitest run --exclude ".claude/**"` → `Test Files 506 passed | 2 skipped (508)`, `Tests 6183 passed | 23 skipped (6206)`; the new and touched files again after a last guard → `Test Files 7 passed (7)`, `Tests 77 passed (77)`; `pnpm run build` → `✓ built`; `pnpm exec harness check` passes.
- 2026-12-06 developer: Remaining: needs PR #341 (Sander) merged before the room is used on the live site; until then the app runs exactly as before (12 each, in the extras). Hanna checks 30 kept in both games after that. Two saves of `games` at the same moment (brackets and room) are each a read-then-PATCH, so one can briefly miss the other's key; both keep a device copy and send it up again at the next load (noted for the architect, not fixed here).
- 2026-12-06 developer: merged as #344 (Hanna: "just put it live"); this docs-only PR deploys it.
  Remaining: Hanna checks on the live site that her special editions and postcards are all still there.
- 2026-12-09 lead: Hanna confirmed on 9 Dec 2026 on the live site that her special editions and postcards are all still there. Done.
