---
id: T-0220
title: "Show darts nicknames, where known, in the bracket and in Today's games"
description: "A player's nickname small and grey after the name on the match cards and in Today's games, typed by Hanna in the draw or filled add-only by Claude through set_nicknames; stored per draw slot within the budget."
status: Done
size: small
depends_on: []
decisions: [D-0136, D-0137, D-0139]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/363"]
---

# Goal

Hanna (13 December 2026): show a player's nickname small and grey after or under the name in the bracket view and in "Today's games" ("Luke Littler · The Nuke"), only where one is known; not in results, stats, leaderboards or the caller. Claude fills them from the PDC rankings API (`participant.nickname`), with Sport1's player data (`nickName`) as a fallback, through a new add-only MCP tool `set_nicknames`; Hanna can type or correct one herself, and hers is never overwritten. No built-in player list (T-0170).

# Done when

Tests for the storage (cleaned, capped, cleared with a new player), `set_nicknames` (add-only, hers kept, the guarantee), the match card, Today's games and the field in the draw; the worst-case size test under the budget; full vitest + build + `harness check` green.

# Notes

- Storage: `Bracket.nk`, the nicknames per draw slot joined by `|`, trailing empty ones left off, at most 24 characters each (`NICK_LEN`, "The Flying Scotsman" is 19) and 2,000 characters in all (`NICKS_CHARS`, a Worlds' 128 average about 10).
- **Per bracket, not one shared table**: the shared name → nickname table Hanna preferred would repeat every player's name next to the draw's own copy: with the worst case at 29,068 bytes after T-0219 a shared table for 128 players does not fit the 31 kB budget (D-0139), per slot does (31,075 bytes). Pruning comes for free: a bracket's nicknames go with it (`archive` keeps none). Claude fills them again for a new draw with one `set_nicknames` call.
- A new player typed in a slot clears that slot's nickname.

# Design

On a match card the nickname as a tiny grey line under the short name; in Today's games " · The Nuke" after the full name, grey. In the draw a small "Nickname" field after each name.

# Test

- `src/lib/darts/predictNicknames.test.ts`: per slot, cleaned, capped at 24 and 2,000 in all, only for a named slot, cleared by a new player or a new size; set_nicknames by name (any case), hers kept, unknown names and empty ones refused, the guarantee; the demo.
- `src/components/darts/predict/BracketPage.test.tsx`: "The Nuke" on the card and "Luke Littler · The Nuke" in Today's games, none for a player without one, typed in the draw.
- Worst case (`predictStats.test.ts`, every nickname at its longest up to the cap): 31,075 bytes of the 31,744-byte budget.

# Log

- 2026-12-13 Hanna: show darts nicknames where known, in the bracket and today's games
- 2026-12-13 developer: built `Bracket.nk`, `nicknameOf`/`setNickname`, the Nickname field in the draw, the nickname on the match cards and in Today's games, `set_nicknames` (add-only, in the guarantee); demo nicknames (Today's games: "Dimitri Van den Bergh · The DreamMaker" v "James Wade · The Machine" on the dev server). Worst case 31,075 bytes. Full vitest: 573 files passed (2 skipped), 6867 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (185), decisions (130), engineers, generated files all ✓.
- 2026-12-13 Hanna: the nicknames are often not readable. Fix: the nickname now gets its own line under the name on the match cards (it was inside the one-line name, so it was cut off), in a readable cream colour, italic and in quotes. In Today's games it follows the name. vitest src/components/darts/predict: 17 files, 65 tests passed.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
