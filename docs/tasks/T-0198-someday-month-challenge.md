---
id: T-0198
title: "Add a monthly Someday challenge that picks one surprise Someday book each month by itself"
description: "On the 1st of each month one random Someday book becomes the month's challenge: a free guest on the pile, one re-pick a month, a Challenges card with 12 stars and a dashboard line."
status: Done
size: full
depends_on: []
decisions: [D-0002, D-0107, D-0133, D-0138]
raised_on: 2026-12-11
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/357"]
---

# Goal

Hanna (11 Dec 2026, grilled with click questions): "a monthly challenge that fills itself from the
Someday books".

- **One book a month**, picked by the app on the 1st (lazily: the first time the app runs in a month
  with no pick yet), at **random** from her Someday bookcase (`isSomeday`), never a sleep read, a wish,
  or a book she is reading. Same book on every device: the pick is SAVED (not re-derived), in a small
  new extras key (D-0107 pattern, like `concerts`/`sint`), synced, merged on load (newest change per
  month wins). Seeded randomness is fine for the draw itself, but the saved pick is the truth.
- **Starts now**: December 2026 gets a pick as soon as it runs; then every month.
- **Free guest on the pile**: the month's book shows on the pile (To read bookcase, pile lists) while
  its month runs, and does **not** count toward PILE_CAP (15) or the Pile x/15 meter, and never
  triggers the swap question. When the month ends unfinished it is simply Someday again (no bulk book
  rewrite; prefer working it out by rule from the saved pick rather than writing `pileFrom`/`someday`
  on the book, so nothing about pile joins/tokens/cottage pieces changes). If she is reading it when
  the month ends, it stays a reading book as usual. Do NOT change cottage/pile-finish rewards rules
  beyond what's needed; note in the task what a finish of the guest book counts for.
- **One re-pick a month**: "Pick another" draws a different random Someday book; once used it's gone
  for that month (saved).
- **Where**: its own card on the Challenges page: title "Someday book of the month", this month's book
  (cover, title, author; tap opens the book), "Pick another" (while unused), and this year's 12 months
  as stars (⭐ finished within its month, a dim star for a missed/unfinished past month, empty for months
  to come, the month's cover small on hover/tap is optional). A dashboard line (a small block or a line
  in an existing strip, whatever fits the dashboard's patterns, pinnable if blocks are): "This month's
  Someday book: <title>" (tap opens it); "⭐ Done!" once finished.
- **Finishing it within its month lights that month's star.** Finishing later: no star; counts
  everywhere else as usual.
- **Empty Someday**: card says "Nothing on Someday to pick from" and no pick is saved for that month
  until there is one.
- Not doing: keepsakes, several books, picking by length/waiting time.

# Done when

New logic in `src/lib/` with tests (pick, re-pick once, guest excluded from the pile cap, stars per
month, empty Someday, merge of two devices), full vitest (`--exclude ".claude/**"`) green, tsc clean,
and Hanna sees it in the local app (`?demo=1`): the Challenges card with December's book, the
dashboard line, the book on the pile while the meter still shows her normal count, Pick another once.

# Notes

- Nothing for Sander: no change to `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `deploy/nas/`,
  and no change to `cleanChallenges`; the data rides in extras. Check the extras size budget tests.
- Files to start from: `src/lib/someday.ts` (isSomeday, onThePile, PILE_CAP), `src/lib/extras.ts`,
  `src/lib/concerts.ts` (a small synced extras key with a merge), the Challenges page components,
  the dashboard blocks (`src/lib/dashboardLayout.ts`).
- Built (developer, 11 Dec 2026):
  - `src/lib/somedayMonth/store.ts` (no imports): the new extras key **`sdMonth`**: `p` the picks of the newest
    3 months (`b` the book id cut to its first 8 characters, `r: 1` once Pick another is used, `u` last change
    in ms) and `y` older months folded into their star per year (12 characters: `1` star, `0` none, `-`
    nothing), 2 years kept. Worst case **221 bytes**; with the other keys a year ahead, the Veg patch and
    the Choice tree at their most: 5006 B of the 5120 B budget. Merge: per month a used Pick another wins,
    then the newest change; folded stars merge with a lit star winning. Wired into `extras.ts` (clean,
    entry), `ownChallenges.ts` (type only; `cleanChallenges` itself unchanged) and `OwnChallenges.tsx`
    (save-back on load, merge on save).
  - `src/lib/somedayMonth.ts`: the seeded draw (by month, so two devices mostly agree), `ensureSdMonth`
    (lazy pick from Dec 2026, folds months older than last month), `repick`, `monthPick`, `guestId`,
    `yearStars`. Candidates: `somedayBooks` (no sleep reads) minus let-go books.
  - The guest: `shelfFilter.applyView/inBookcase` take an optional guest id: the month's book, while still
    on Someday, shows on To read (and All), not on the Someday bookcase; the pile row on the dashboard
    gets it too. Nothing is written on the book, so `pileFill`, the meter and the swap question never see it.
  - `src/components/SomedayMonthCard.tsx`: the Challenges card (new block 'someday', under Monthly
    challenge, arrangeable like Treat yourself, no ring) and the dashboard line inside This month's
    challenge (already pinnable). The pick runs in `src/routes/index.tsx` once books and the saved extras
    are in. Styles in `src/styles.css` (`.someday-month*`, `.someday-star*`).
  - **What a finish of the guest book counts for:** it stays a Someday book by rule, so it counts exactly
    as any Someday book does today: started while on Someday, it joins the pile that day (a join) and its
    finish counts as read from the pile (cottage pieces, the balance scale); marked read without a start
    day it is a Someday finish, not a pile one. Plus the month's star if finished within its month.
  - Choices the spec left open: a picked book that later leaves the shelf shows "This month's book is no
    longer on your shelf" with Pick another if unused (no automatic redraw, so a device still loading
    books never redraws); months before December 2026 show as faint, not as missed; a past month with no
    pick (empty Someday) shows a dim star; the cover on hover was left out (folded months keep only the star).

# Design

As in Goal; follow the existing Challenges card and dashboard block look.

# Test

# Log

- 2026-12-11 lead: grilled with Hanna (1 a month, random, free pile guest, 1 re-pick, Challenges card +
  dashboard line, star when finished in its month, start December); handed to a developer.
- 2026-12-11 developer: built the Someday book of the month (see Notes): `sdMonth` extras key (221 B at
  most), lazy seeded pick from December 2026, one Pick another, the guest on To read and the pile row
  outside the pile cap, the Challenges card with 12 stars and the line in This month's challenge on the
  dashboard. New tests `src/lib/somedayMonth.test.ts` (17: pick, re-pick once, guest outside the cap,
  stars, empty Someday, two-device merge, budget). Full vitest: "Test Files 551 passed | 2 skipped
  (553)", "Tests 6689 passed | 22 skipped (6711)"; `tsc --noEmit -p .`: no output, exit 0. Checked in the
  local app (?demo=1, 390x844 and 1366x900): card with December's book, Pick another once (then "You
  picked another this month."), the dashboard line; no page errors.
- Remaining: Hanna checks it in the local app (?demo=1): the Challenges card with December's book, the
  dashboard line, the book on the To read bookcase while the pile meter shows her normal count, and Pick
  another once.
- 2026-12-11 lead: Hanna: picks only standalones, the first book of a series she hasn't begun, or the next book of a series she reads through (`startable` in somedayMonth.ts; a series book with an unknown place, or a series with a book she is reading, is skipped). A book already picked stays the month's guest. 20 tests pass, tsc clean.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
