---
id: T-0186
title: "Replace add tokens with a 15-book pile cap, a swap question when full, and a dreamy Someday bookcase"
description: "Tokens go; the pile holds at most 15 (sleep reads excluded); adding or moving to a full pile asks which book goes back to Someday; free Someday tournament; 'Pile 12 / 15' meter; cloud-themed Someday bookcase."
status: Done
size: full
depends_on: []
decisions: [D-0002, D-0133, D-0138]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

Changes the Someday shelf rules of D-0133 (`src/lib/someday.ts`). Record a new decision
**D-0138** that replaces D-0133's add-token part (D-0133 → `status: Replaced`, `replaced_by:
[D-0138]` only if the whole record is replaced; otherwise D-0138 `overrules`/supersedes just the
tokens; follow the decision template). Nothing new is saved on `Book` beyond existing fields
(`pileFrom`, `someday`, `upNext`); no change to shelf saving/sync.

- **No more tokens**: remove add tokens everywhere (`addTokens`, `tokensText`, AddBookDialog
  text, PileTournament, Someday). Earning 2 per finish is gone too.
- **Pile cap 15** (`PILE_CAP = 15`): counts `pileBooks()` (Up next included, sleep shelf not).
- **Already over 15**: nothing moves automatically; adding to the pile is blocked until it's
  below 15 (via the swap question, finishing, or sending books back).
- **Add a new want-to-read book when the pile is full**: a swap question — pick which pile book
  goes back to Someday to make room, or put the new book on Someday instead. (Over the cap: the
  swap only brings it back by one; say so plainly, e.g. "Your pile has 17 of 15".)
- **Someday → pile** (move button): free when there's room; full → the same swap question.
- **Someday tournament**: free, any time; if the pile is full the winner gets the swap question.
- **Meter**: a small "Pile 12 / 15" fill meter on the pile bookcase and on the dashboard where
  the token text was.
- **Someday bookcase look**: dreamy clouds — soft lilac / sky-blue wood, little clouds and stars
  on top. Keep the 3D scene cheap (the shelf runs on her phone).
- Unchanged: Storytel saves land on Someday, "Still want it?", sending to Someday is free.

Not doing: book order, other dashboard changes.

# Done when

Tests for the cap, the swap (add, move, tournament winner), over-the-cap blocking and the meter
pass; no token text left in the app; full vitest, build and `harness check` pass; Hanna tries it on
demo data and says it's right.

# Test

Run by the developer on 10 December 2026 (local only, no pull request yet):

- New and affected tests: `pnpm exec vitest run --exclude ".claude/**" src/lib/someday.test.ts src/lib/sleepShelf.test.ts src/components/Someday.test.tsx src/components/PileTournament.test.tsx src/components/PileSwap.test.tsx src/components/SomedayToSleep.test.tsx` → `Test Files 6 passed (6) · Tests 60 passed (60)`. They cover the cap (15, Up next counts, sleep/Someday/wishes don't), a new book on a full pile waiting on Someday, the swap (add, "Yes, to my pile", the mini tournament winner, the bookcase tournament text), over-the-cap blocking until below 15 ("Your pile has 16 of 15"), keeping it on Someday moving nothing, and the meter ("Pile 12 / 15", full, over).
- Full suite: `pnpm exec vitest run --exclude ".claude/**"` → `Test Files 535 passed | 2 skipped (537) · Tests 6496 passed | 22 skipped (6518)`.
- `pnpm exec tsc --noEmit -p .` → no output (clean).
- `pnpm run build` → `✓ built`; `src/routeTree.gen.ts` unchanged.
- No token text left: `grep -rni token` over the components and lib (outside the server, darts and design-token code) finds only code comments about the old tokens.
- `pnpm exec harness check` → `✓ tasks: 154 tasks, index in step · ✓ decisions: 128 records, index complete, 5 overrules valid · ✓ engineers: 2 listed · ✓ generated files: current`.
- The demo shelf (`?demo=1`) has Pile 10 / 15 and 40 Someday books.

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat), she approved the plan.
- 2026-12-10 developer: built it on the local branch: PILE_CAP 15 and pileFill/pileMeterText/swapLine/swapPatches/fullPileAddPatch in someday.ts (tokens removed); the swap question (PileSwap.tsx, usePileJoin) for a new book on a full pile (it waits on Someday while she picks, also over the Add a book dialog), Move to my pile, both Someday tournaments and Yes, to my pile; the "Pile 12 / 15" meter on the To read bookcase, the dashboard pile block and the Add a book dialog; the dreamy Someday bookcase (lilac wood, sky-blue back, 3 clouds and 4 stars sharing one geometry and material each); D-0138 recorded. Checks: 6 files 60 tests passed, full vitest 535 files passed, tsc clean, build ok. Not done here (for the architect): adding a Someday book to Up next still moves it onto the pile without the swap question; the series move after a finish is not asked either (by design, D-0138).
- 2026-12-10 developer: closed the Up next gap (coordinator): adding a Someday book to Up next on a full pile now asks the swap question first and adds it to Up next after the swap; below the cap it just joins (upNextNeedsSwap in upNext.ts, usePileJoin ask(book, then)). Checks: tsc clean; the 18 Up next and pile test files, 220 tests passed.
- 2026-12-10 developer: Remaining: Hanna's check in the local app (?demo=1: move 5 Someday books to the pile to reach 15, then a 6th, add a book, play the Someday tournament; look at the Someday bookcase).
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
