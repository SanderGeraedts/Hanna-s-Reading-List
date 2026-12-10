---
id: D-0138
title: "Her pile holds at most 15 books: a full pile asks which book goes back to Someday, instead of add tokens"
description: "Replaces the add-token part of D-0133: no tokens; the pile (Up next included, sleep reads not) holds at most PILE_CAP = 15, worked out from her books; a book joining a full pile asks which pile book goes back to Someday, one for one; over the cap nothing moves by itself; a 'Pile 12 / 15' meter shows it."
status: Accepted
date: 2026-12-10
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [pile, someday, cap, safety]
---

# Context

D-0133 (2 December 2026) gave Hanna add tokens: 3 to start, +2 for every finish from the pile,
−1 for every book joining it, so the pile would grow slower than she reads. In practice the
counter went into the red and said little about the pile itself. On 10 December 2026 she chose a
plain cap instead (T-0186, talked through with her): the pile simply holds at most 15 books.

Only the token part of D-0133 changes. The rest of D-0133 stands: the split into pile and Someday
by rule, the two optional fields, "Still want it?", the after-finish mini tournament and the
balance starting on SOMEDAY_FROM.

# Decision

- **No add tokens.** `addTokens`, `tokensText` and their constants are gone, and no text in the
  app speaks of tokens. Joining the pile, a "Yes" to "Still want it?" and every Someday tournament
  winner are free.
- **The cap:** `PILE_CAP = 15` in `src/lib/someday.ts`. It counts `pileBooks()`: Up next
  included, sleep reads (the sleep shelf), Someday and wishes not. `pileFill(books)` works it out
  from her books; nothing new is saved.
- **Room:** a book joins freely while the pile has fewer than 15. At 15 or more she is asked the
  **swap question**: pick a pile book to go back to Someday (`toSomedayPatch`) and the joining
  book takes its place (`toPilePatch`), one for one; or keep the joining book on Someday.
  Nothing moves until she picks.
- **Where it asks:** a new want-to-read book added by hand (it goes on Someday for now, with
  `someday.since`, and the question opens over the Add a book dialog), "Move to my pile" in the
  book panel, adding a Someday book to Up next, the Someday tournament winner (from the bookcase and after a finish), and "Yes, to
  my pile".
- **Over the cap** (more than 15, from before the cap): nothing moves by itself. Adding stays
  behind the swap question until the pile is below 15 again (finishing, or sending books back).
  The question says so plainly: "Your pile has 17 of 15. A swap keeps it at 17".
- **Not asked:** Storytel saves (they start on Someday), sleep reads, and the automatic move of
  the next book of a series after a finish (D-0133), which follows a finish.
- **The meter:** "Pile 12 / 15" with a small fill bar on the pile bookcase (To read), in the
  dashboard's pile block where the tokens were, and in the Add a book dialog.

# Rationale

A cap says directly what she wants: a pile small enough to motivate. Working it out from the
books she has keeps every device in agreement without a new counter, as D-0133 did for tokens.
Asking instead of moving books by themselves keeps her in charge of her shelf (D-0133: a move is
one book, by her hand).

# Consequences

- `src/components/PileSwap.tsx` holds the swap question and `usePileJoin`, the one way to move a
  Someday book onto the pile from the app's buttons.
- The balance (`pileJoins`, `pileFinishDays`, `monthBalance`, the scale) is unchanged; only the
  tokens line under it became the meter.
- Adding a Someday book to Up next on a full pile asks the swap question first (`upNextNeedsSwap`),
  then adds it to Up next; below the cap it just joins.

# Guidance for agents

- Ask "is there room?" with `pileFill(books).room`; never count `status === 'want'` yourself.
- Move a Someday book onto the pile through `usePileJoin().join`, not a bare `toPilePatch`, so a
  full pile asks first. The series move after a finish is the one exception.
- Never send books back to Someday by themselves to get under the cap; only her pick does.
