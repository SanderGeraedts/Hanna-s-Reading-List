---
id: D-0133
title: "The Someday shelf: the old pile moves to Someday by rule, never by rewriting her books; add tokens and the pile's numbers are worked out from her books"
description: "Want-to-read books split into the pile and Someday. Books added before 2026-12-02 and not in Up next are on Someday by rule; only books she moves carry a field (pileFrom or someday). Add tokens (3 to start, +2 per finish from the pile, −1 per book joining it) and the monthly balance are derived from her books; nothing new is saved as a counter."
status: Accepted
date: 2026-12-02
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [pile, someday, tokens, safety]
---

# Context

Hanna's want-to-read pile had grown too big to motivate her ("Getting through the pile", part A,
approved 2 December 2026). She chose: a new Someday bookcase for everything she would like to read
one day, the pile only for what she means to read next, add tokens so the pile grows slower than
she reads, and a mini tournament after each finish to pick a Someday book for the pile.

Moving her whole pile by editing every book would be a bulk write on the one thing that can't be
rebuilt (her shelf, D-0006), and every device would have to agree on it.

# Decision

- **Two optional fields on `Book`** (D-0002): `pileFrom` (the day it last joined the pile) and
  `someday` (`since`, `storytel` for a Storytel save, `letGo` after "No"). Only books she moves,
  and new Storytel saves, get one. Nothing is written in bulk.
- **The rule** (`src/lib/someday.ts`), for an unread want-to-read book that isn't a wish:
  in Up next → pile; `someday` set → Someday; `pileFrom` set → pile; otherwise added before
  `SOMEDAY_FROM` (2026-12-02) → Someday, added since → pile.
- Moving to the pile clears `someday` and sets `pileFrom`; moving to Someday sets `someday` and
  leaves Up next, and keeps `pileFrom`, so a join is counted once per book. A book that only stood
  on the pile because it was in Up next at the big move gets `pileFrom: 2026-12-01` when it leaves
  Up next (stays on the pile, no token).
- **Someday books are on the Someday bookcase only** (`inBookcase`), and count nowhere as pile:
  not in All or To read, the pile height and count, the pile goal, the in/out numbers, read-next
  choices (Make a wish, the pile tournament, dust-off, suggestions) or dust.
- **Add tokens**, worked out from her books, never saved: 3 on SOMEDAY_FROM, +2 for every finish
  of a book that was on the pile then, −1 for every book that joined the pile (moved there, a
  Yes, a tournament winner, the automatic series move, or added by hand). It may go below zero.
- **The big move doesn't count:** the pile's numbers (`pileMonths`, the balance, the pile goal)
  start fresh on SOMEDAY_FROM; months before it count 0.
- **New Storytel saves** start on Someday (`someday.storytel`); after 14 days Waiting for you asks
  "Still want it?": Yes → pile, No → `letGo` (stays on Someday, not asked again).
- **After a finish**, once its rating is answered, Waiting for you offers a mini tournament of 4
  Someday choices (series order kept); the winner joins the pile. Not now skips it until the next
  finish (remembered on the device). When the finish moves the next book of its series from Someday
  to the pile, which happens by itself, there is no tournament for that finish.

# Rationale

Deriving which side a book is on keeps her shelf untouched and lets every device agree without a
migration; deriving tokens and the balance from dates on her books needs no new saved state.

# Consequences

- `src/lib/someday.ts` and `src/lib/miniTournament.ts` hold the logic; `readNextChoices` leaves
  Someday out and `somedayChoices` gives the tournament's books.
- `pileMonths` keeps its signature; its meaning is now joins vs. finishes from the pile, from
  SOMEDAY_FROM on (the room's lemon tree counts its shrinking months from it).
- Tests that build old want-to-read books as pile books give them `pileFrom: '2026-12-01'`.

# Guidance for agents

- Never decide "is this on the pile" with `status === 'want'` alone: use `onThePile` / `isSomeday`
  or `readNextChoices`.
- Never write `someday` or `pileFrom` on books in bulk. A move is one book, by her hand (or the
  series move after her finish).
- New books added by the app for her (imports) go to Someday only when she chose that (D-0131
  covers Storytel saves only).
