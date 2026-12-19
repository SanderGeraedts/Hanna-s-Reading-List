---
id: D-0144
title: "A title that starts with The, A, De or another article counts for the next word's letter unless Hanna says otherwise, and the A–Z plan is saved on the books"
description: "Changes #143: a title starting with an English, German or Dutch article counts for the next word's letter by default, or for the article's letter when she says so on finishing or picks it so in the A–Z plan; the answer is the optional Book field titleLetter, the plan is the optional Book field azPlan (\"2027:T\") with the start day in the existing planned field; nothing in shelfMerge.ts, shelf.ts or deploy/nas/."
status: Accepted
date: 2026-12-19
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [alphabet, a-z, plan, book-fields]
---

# Context

The title A–Z (#143, `src/lib/alphabet.ts`) counts the first letter of the title exactly as
it is on the shelf: "The Night Circus" is T, and "The", "A" or "De" is never skipped. On
19 December 2026 Hanna asked, in her feature chat and grill for the A–Z plan (pick a book
for every letter of the title A–Z, spread over the year at her own pace, a knitted scarf
growing with every letter), to change that: a title that starts with an article should
count for either letter, her choice. The A–Z plan also needs to remember which book she
picked for which letter and when she means to start it, the same on her phone and computer.

How a book syncs: `mergeIntoServer` (`src/lib/shelfMerge.ts`) takes a whole book from
whichever device edited it last (`editedAt`), and `updateBook` in `src/lib/library.ts`
sets `editedAt` on every change. So any new optional field on `Book` syncs with the book
without a change to `shelfMerge.ts` or `src/server/shelf.ts`, exactly like `planned` and
`alphabetPicks` do today.

# Decision

1. **Leading articles.** A title whose first word is, ignoring case, one of: English
   *The, A, An*; German *Der, Die, Das, Ein, Eine*; Dutch *De, Het, Een, 't* (with any
   apostrophe), and that has a next word with a letter, is an **article title**. It can count
   for two letters: the article's letter and the next word's letter (`letterOf` of that
   word). Any language of book; author A–Z is unchanged.
2. **Default: the next word's letter.** An article title without an answer counts for the
   next word's letter ("The Night Circus" is N). So every article title already finished in
   2026 moves to its second word's letter at once, without a question and without anything
   being written to her books.
3. **Earlier years stay as they were.** Finishes before 1 January 2026 keep the #143 rule
   (the first letter as it is), so no past year's alphabet changes.
4. **Asked on finishing.** When she finishes an article title from now on that has no answer
   and isn't in her A–Z plan, the app asks once: "Count for T or N?" (the two letters). The
   answer is saved on the book. Closing the question without answering saves the next word's
   letter, so it is never asked twice. She can change it later from the title A–Z card.
5. **Where the answer is saved:** a new optional field `titleLetter?: string` on `Book`
   (D-0002): the one letter the title counts for. It counts only while it is one of the two
   letters of the current title; otherwise (title edited) the default applies again.
   `alphabetPicks` is not used for this: a pick chooses which finished book stands for a
   letter in one year, while the answer is about the book itself, in every year.
6. **The A–Z plan** is saved on the books it plans, in a new optional field
   `azPlan?: string` on `Book` (D-0002): `"<year>:<letter>"`, e.g. `"2027:T"`. One letter in
   one year per book. The start day is the existing `planned` field (`plannedDays.ts`), so
   it shows in the Calendar, Up next and "Today you planned to start …". Picking an article
   title for a letter in the plan also sets its `titleLetter` to that letter, so no question
   is asked when it is finished. Removing a book from the plan removes `azPlan` and its
   `planned` day. Slots for empty letters are worked out when the plan is made and are not
   saved. The scarf, the pace and "A bit behind / Ahead" are worked out from her books, not
   saved.
7. **The A–Z plan picker offers an article title under both of its letters**, and its
   choices are unread books (`status` want, never read), including books not out yet, whose
   start day then falls on or after their release. This is her own pick, not a suggestion,
   so D-0025's "nothing not out yet" doesn't apply to it.
8. **Nothing in `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `deploy/nas/` changes**,
   and nothing goes in the extras entry (D-0107).

# Rationale

Hanna's choice about how her own challenge counts. The next word's letter as the default is
what she asked for books already finished, and asking once on finishing keeps her in charge
of the rest. Two optional `Book` fields sync through the existing whole-book merge, so the
plan is the same on every device with no work for Sander and no growth of the 5 kB extras
entry.

# Consequences

- `letterOf`'s callers for the title A–Z go through one function that knows the book
  (`lettersOf(book, 'title')`), which applies the article rule; `letterOf(title)` itself
  stays the plain first letter for authors and other uses.
- A 2026 round of the title A–Z may change its letters or its finish day when the rule
  lands; that is expected.
- A later feature that needs a per-book letter reads `titleLetter`, never the raw title.

# Guidance for agents

- Keep both fields optional; a shelf without them loads and counts as before, apart from
  rule 2.
- Never write `titleLetter` in bulk for books already finished; the default does that work.
- Don't touch `shelfMerge.ts`, `shelf.ts` or `deploy/nas/` for this; if syncing ever seems
  to need it, stop and raise it for Sander.
- Changing the list of articles is a new decision.
