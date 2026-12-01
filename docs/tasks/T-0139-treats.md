---
id: T-0139
title: "Add Treat yourself: a wishlist book every N finished books, and her own real-life treats"
description: "Every N first-time finishes (no re-reads, no sleep reads) unlock a wishlist book to buy; her own treats in her words, attached to a series, a streak, a book, a challenge or the year goal; saved in one extras entry of her challenges (D-0107), without touching the server."
status: Doing
size: full
depends_on: []
decisions: [D-0107, D-0066, D-0094, D-0099, D-0053, D-0086, D-0088, D-0002, D-0003, D-0077, G-0031]
raised_on: 2026-11-28
done_on: ""
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/296"]
---

# Goal

Backlog item 5 (group f, *Real-life treats*), asked by Hanna on 28 November 2026. A "Treat yourself" part where:

1. **A wishlist book every N books.** She sets N (or leaves it off). Every N books she finishes for the first time from the day she turns it on unlock one book from her wishlist to buy; buying a wish (D-0086) uses an unlock. Re-reads and sleep reads never count.
2. **Her own treats**, in her own words ("spa day"), each attached to one of: finishing a series (any, or a specific one), a streak of N days, a specific book, one of her challenges, or the year goal. When one is earned she sees it, and can tick "I had it".

Everything is saved as described in D-0107: one `kind: 'extras'` entry in her own challenges, kept by `cleanChallenges`, skipped by every challenge view. **No change** to `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or `deploy/nas/`; if the build turns out to need one, stop, and Hanna is told before anything is built (it would become a `needs-sander` draft).

Where the Treat yourself part sits and how earned treats are shown is the UX designer's (the Challenges page is the obvious home; the finishing party of T-0134 may name an earned treat once both exist, not in this task).

# Done when

1. `pnpm exec vitest run src/lib/treats.test.ts src/lib/ownChallenges.extras.test.ts` passes, with tests that:
   - a challenge list saved before treats (ordinary, `unit`/`and`, monthly, `untilDone`) gives exactly the same JSON after `cleanChallenges` (round-trip unchanged);
   - an extras entry with `treatEvery`, `treatsFrom` and treats survives `cleanChallenges`, unknown keys are dropped, a second extras entry is dropped, and it is kept even when it is not first;
   - the worst-case list (49 challenges, 10 of them monthly with UUID picks, plus a full extras entry) stringifies to under 20 × 1024 bytes, and the extras entry to under 5 kB;
   - unlocks: with N = 3, three first-time finishes after `treatsFrom` give one unlock; a re-read, a sleep read and a finish before `treatsFrom` give none; a wish bought after `treatsFrom` uses one;
   - each treat kind is earned correctly (any series twice gives 2, a specific series, a streak length, a book, a challenge, the goal), never by a sleep read, and waiting = earned − had.
2. `git diff --name-only origin/main...HEAD` lists none of `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or anything under `deploy/nas/`.
3. A test shows no challenge view (Challenges page, dashboard challenge rows, challenge rings) shows the extras entry as a challenge.
4. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
5. Hanna confirms on the live site (or the deploy preview, on demo data) that she can set N, add a treat in her own words, and sees it as earned when it happens.
6. On the preview (demo data), the Challenges page has a "Treat yourself" block with the words of the *Design*: N can be turned on, changed and turned off; a treat can be added, changed and removed for each of the five kinds; an earned treat shows "🎉 Earned" and "I had it", and pressing it shows "✓ Had it" with Undo.
7. A wishlist book that is waiting shows on the Challenges page, as "🎁 1 to buy" on the Wishlist bookcase line, and on an open wish. Buying a wish lowers it by one, and it never shows below 0.
8. An earned treat and a waiting wishlist book each show once in *Waiting for you*. "Nice" hides the line on this device, and the treat stays *Earned* on the Challenges page.
9. With the extras entry saved, none of these shows anything called "Extras", or an extra challenge, ring or chip: the Challenges page (cards, rings, Arrange and its Hidden chips), the dashboard's challenge blocks, the challenges badges, the Read the series card and the treat form's challenge list.
10. Everything in the block works with the keyboard alone, and the buttons have the names given in the *Design*.

# Notes

- **Read first:** D-0107 (the storage and the counting rules), D-0066, D-0094 and D-0099 (how fields were added to her challenges before), D-0053 and D-0086 (the wishlist and a bought wish), D-0088 (what the app says when a save doesn't reach the server).
- **Sander check (done by the architect, 28 Nov 2026):** `saveChallenges` in `src/server/shelf.ts` takes any array of at most 50 entries and saves `cleanChallenges(input)`; it is typed `OwnChallenge[]`, so the extras entry is an `OwnChallenge` with filler fields (D-0107 §1) and `shelf.ts` builds unchanged. N cannot go in the goals field: `cleanGoals` lives in `shelf.ts`. The 20 kB field is set in `deploy/nas/pb_migrations/1795651200_own_challenges.js` and is not changed.
- **Code:** `src/lib/ownChallenges.ts` (`cleanChallenges`, `MAX_CHALLENGES`, `challengeStart` for reading a moment from an id), `src/components/OwnChallenges.tsx` (`useOwnChallenges`: filter the extras out of the list it returns, save the extras first in the list), wishlist in `src/lib/wishlist.ts` / `src/lib/wish.ts` / `src/lib/wishFulfilled.ts`, the streak in `src/lib/insights.ts`, series in `src/lib/series.ts` / `src/lib/seriesPage.ts`, sleep reads in `src/lib/sleepSeries.ts` (`sleepReadIds`), first finishes via `timesRead` / `allFinishes`.
- New counting logic goes in `src/lib/treats.ts` with `src/lib/treats.test.ts`.
- Later small settings (darts, her dog, a music-practice tick) are described in D-0107 and are **not** part of this task.
- Related: T-0134 (the finishing party) may later name an earned treat; not here.

# Design

Short lines (T-0122); nothing opens by itself to ask her anything (D-0013). The words below are the exact text, in English like the rest of the app.

## Where it lives

A **🎁 Treat yourself** block on the **Challenges** page. It is one more block in the page's grid (block id `treats`, Hidden chip "+ Treat yourself"), at the bottom of the left column by default. A layout she saved earlier gets it added where `cleanTwoColumns` puts new blocks. It shows for this year and next year, and not when she looks back at earlier years (those are shown as they were and can't be changed). It is **not a challenge**: it has no ring, it doesn't count toward "No challenges in 2026 yet", and finishing something in it fires no page confetti.

Earned things also show up once in **Waiting for you** on the dashboard (see below), so she notices them without going to the Challenges page.

## The block

```
🎁 Treat yourself
📚 A wishlist book every 5 books                 [Change]
   2 of 5 · 3 to go
   [■■■■□□□□□□]
   First reads only. Sleep reads don't count.

Spa day                                          [I had it]
   Finish a series · 🎉 Earned
Cake
   Read 30 days in a row · 12 of 30
New nail polish
   Finish Babel · ✓ Had it

[＋ Add a treat]
```

### A wishlist book every N books

- **Off (the start):** `📚 Wishlist book: off` with `[Turn on]`.
- **Turn on / Change** opens the setting right there in the block, not as a pop-up: `Every [5] books` (a number field, 2–100, starting at 5), with `[Cancel] [Save]`. When the setting is on, a `[Turn off]` button sits next to them. Save stays greyed out while the number is outside 2–100. Turning it on counts from that moment; changing N keeps counting from the same moment (D-0107 §3).
- **Turn off:** when a book is waiting to be bought, the form first says `Turning off drops 1 waiting book.` (muted, above the buttons). That line is the only warning: no extra "are you sure?" box.
- **On, counting:** `📚 A wishlist book every 5 books` + `[Change]`; under it `2 of 5 · 3 to go` and a progress bar, then `First reads only. Sleep reads don't count.`
- **On, a book waiting:** the count line becomes `🎉 1 wishlist book to buy` (`2 wishlist books to buy`), with `[Open the wishlist ›]`, which switches the shelf to the Wishlist bookcase. The bar shows progress toward the next one. With an empty wishlist the button is left out and the line adds `· Nothing on your wishlist yet`.
- **Buying uses one:** "I bought it ›" on a wish uses one waiting book. A wish she buys while **no** book is waiting doesn't eat into the next one (see *For Hanna*); the count never shows less than 0.

### Her own treats

Each treat is a row: her words on the first line, then muted: *what earns it · how far*. Long text (up to 60 characters) wraps and is never cut off. The button goes under the text on a phone.

What earns it, shown as:

| Kind | Line |
|---|---|
| any series | `Finish a series` |
| one series | `Finish Throne of Glass` |
| streak | `Read 30 days in a row` · `12 of 30` |
| a book | `Finish Babel` |
| a challenge | `Finish Fantasy year` · `3 of 10`; once the challenge is deleted: `Fantasy year · ended` |
| the year goal | `Reach your 2026 goal` · `31 of 40`; with no goal set for that year: `Reach your 2026 goal · no goal set yet` |

States of a row:

- **Not yet:** the line above, nothing to press.
- **Earned:** `· 🎉 Earned` (`· 🎉 Earned ×2` when it is waiting more than once), the row has a soft highlight, and the `[I had it]` button is there. Pressing it ticks one off (`had + 1`) and plays the existing small sparkle.
- **Had it:** `· ✓ Had it`, plus `[Undo]` until she leaves the page (in case she pressed it by mistake). Treats that can be earned again (any series, one series, a streak, a book) go back to *not yet* once they are all had, with `· had 2×` after the line.
- **Change / Remove:** each row has `[Change]`, which opens the same form filled in, and `×` (Remove). Remove asks `Remove the treat "Spa day"?` in the same small confirm box challenges already use. She opens that box herself by pressing ×, so D-0013 allows it.

### Adding a treat

`[＋ Add a treat]` opens a form in the block, like *New challenge*:

```
New treat
Treat        [ e.g. Spa day            ]
When I       [ Finish a series      ▾ ]
Which        [ Any series           ▾ ]
Sleep reads don't count.
                          [Cancel] [Save]
```

- **Treat:** text, at most 60 characters, gets focus when the form opens.
- **When I** (options): `Finish a series`, `Read days in a row`, `Finish a book`, `Finish a challenge`, `Reach my year goal`.
- The second field depends on the choice:
  - series: **Which**, with `Any series` first (the default), then her series (the same list the series challenge offers);
  - days in a row: **Days**, a number field, 2–365, starting at 7;
  - a book: **Which**, `Pick one…`, then her shelf books (no wishes), the ones she is reading first and the rest A–Z;
  - a challenge: **Which**, `Pick one…`, then her own challenges for this year and next. The hidden extras entry is never in this list. With no challenges of her own: `No challenges of your own yet.`, and Save stays greyed out;
  - the year goal: **Year**, this year or next (this year is the default). With no goal set for it: `No goal set for 2026 yet.` (it can still be saved).
- **Save** stays greyed out until the treat has words and the second field is filled in. A treat counts only what happens after it was made.
- **At 20 treats** the add button is greyed out and the block says `20 treats is the most.`

### Empty, loading, offline

- **Nothing set yet:** `📚 Wishlist book: off [Turn on]` and `[＋ Add a treat]`, with one muted line: `Little rewards for your reading.`
- **Loading:** like the challenges, the copy on this device shows straight away. There is no spinner.
- **Not saved to the server:** the same line challenges already show (`challenge-not-sent`, D-0088), under the block. The treats are saved together with the challenges.
- **Signed out:** works on this device, like challenges.

## Waiting for you (dashboard)

One line at a time, oldest first, each with a "seen" button that is remembered on this device, like new badges:

- `🎁 You earned a wishlist book!` `[Open the wishlist ›]` `[Nice]`
- `🎁 Treat earned: Spa day` `[I had it]` `[Nice]`

`Nice` only hides the line from Waiting for you; the treat stays *Earned* on the Challenges page until she presses *I had it*. The line comes back when something new is earned (the next wishlist book, or the same treat earned again).

## The wishlist

- **Wishlist bookcase line**, when a book is waiting: `3 books · €41.48 · 🎁 1 to buy` (added after the line that is there now, and after "You bought…" when that shows).
- **An open wish** (the Wishlist row in Details), when a book is waiting: a muted `🎁 1 treat book to buy` above `I bought it ›`. The waiting book isn't tied to any one wish, so this line shows on every wish.

## The extras entry is never a challenge

The saved `extras` entry (D-0107) never shows as a challenge, anywhere: no card or ring on the Challenges page, no Hidden chip or Arrange label for it, no confetti, no "also in" note, no row in the dashboard's challenge blocks, it isn't counted for the challenges badges or by the creatures, it isn't in the Read the series card, and it isn't in the challenge list of the treat form. The name "Extras" is never shown.

## Keyboard and screen reader

- The block is a `section` labelled "Treat yourself" with an `h2`. The progress bar is labelled `Next wishlist book`, with its value and maximum set.
- Every button says what it acts on: `I had it: Spa day`, `Change Spa day`, `Remove Spa day`, `Undo: Spa day`.
- Pressing *I had it*, *Undo*, *Save* or *Turn off* is announced in a polite status region (`Spa day: had it.`, `Treat added.`, `Wishlist book: off.`).
- When a form opens, focus goes to its first field. On Save or Cancel it goes back to the button that opened it. After Remove it goes to the next row's first button, or to `＋ Add a treat`. Everything works with Tab, Enter and Space; nothing needs dragging.

## For Hanna (to confirm on the preview)

1. Buying a wish while no wishlist book is waiting doesn't use up the next one. (The other way round would mean buying early makes the next one take longer.)
2. Turning the wishlist book off and on again starts the count over.
3. An earned treat shows up once in *Waiting for you* on the dashboard, as well as in the block.

## Review after the build (2026-11-28)

Looked at the deploy preview of #296 (commit 44ee98f) in a browser at computer (1280×900), phone (iPhone 13, 390 wide) and phone-sideways (844 wide) sizes, signed out, with a test shelf made in the browser: a two-book series, Babel, a re-read, a sleep read, four first reads since 1 November, a book being read 12 days in a row, three wishes, the challenge "Fantasy year", a wishlist book every 3 books and five treats (one of each kind, one with 60 characters).

**Matches the design**

- The block: `🎁 Treat yourself` on the Challenges page, a `section` named "Treat yourself" with an `h2`; no ring, no "Extras" anywhere on the page, in Arrange (its label is `🎁 Treat yourself`) or on the dashboard. The rings show only Bingo, A–Z and her own challenge.
- A wishlist book every N: `📚 A wishlist book every 3 books` + Change; `🎉 1 wishlist book to buy` + `Open the wishlist ›` (opens the Wishlist bookcase); the bar is named `Next wishlist book` with value and maximum. The form opens in the block with focus on the number; Save is greyed out at 1, 101 and empty; `Turning off drops 1 waiting book.` shows; Turn off gives `📚 Wishlist book: off` + Turn on, announced `Wishlist book: off.`; turning on again starts at 5 with no Turn off button and counts over (`0 of 5 · 5 to go`). Cancel and Save put focus back on the button that opened it.
- Rows, for each kind: `Finish a series · 🎉 Earned`, `Read 30 days in a row · 12 of 30`, `Finish Babel · 🎉 Earned`, `Finish Fantasy year · 5 of 10`, `Reach your 2026 goal · no goal set yet`. Earned rows have the soft highlight and `I had it`. The 60-character treat wraps over two lines on the computer and is not cut off.
- I had it / Undo by keyboard: Enter gives `✓ Had it`, the sparkle, `Spa day: had it.` and focus on `Undo: Spa day`; Space on Undo brings back `🎉 Earned`. After leaving the page there is no Undo, and the series treat shows `Finish a series · had 1×`.
- The form: focus on Treat; the five `When I` choices in the designed words; `Any series` first; Days starts at 7 and 400 greys out Save; books with `Pick one…`, the one being read first, no wishes; challenges with `Pick one…` and only "Fantasy year" (never the extras entry); goal year 2026/2027 with `No goal set for 2026 yet.`; Save greyed out until filled in. Adding says `Treat added.`, Change keeps its place, Remove asks `Remove the treat "Cake"?` and moves focus to the next row's first button, or to `＋ Add a treat` after the last one. The saved list keeps the extras entry first.
- Waiting for you: `🎁 You earned a wishlist book!` with `Open the wishlist ›` and Nice; `🎁 Treat earned: Spa day` with `I had it` and Nice (buttons named `Nice: Spa day`, `I had it: Spa day`). Nice hides the line, it stays hidden after a reload, and the treat is still Earned on the Challenges page.
- The wishlist: `3 books · €41.48 · 🎁 1 to buy` on the Wishlist line; an open wish shows `🎁 1 treat book to buy` above `I bought it ›`. Buying it removes the line (`2 books · €26.49 · You bought 1 of your wishes this month`) and the block goes to `1 of 3 · 2 to go`. A wish bought before the book was earned leaves it waiting (point 1 for Hanna).
- Limits: with 48 challenges and treats nothing is blocked; with 49 the New challenge and Pile challenge forms say `49 challenges is the most: your treats use one place.`; with 50 they say `50 challenges is the most.` and the block says `Saved on this device only: 50 challenges leave no room.`, with all five treats still shown and no challenge lost.
- Phone-sideways: rows are one line high like on the computer, and nothing is wider than the screen.

**Differences**

1. **Must fix: on a phone every treat row is about 250 px tall, mostly empty.** The buttons go under the text as designed, but there is a gap of about 12rem between the text and the buttons (measured: each row 252 px, its text part 192 px, at 390 wide). `.treat-info { flex: 1 1 12rem }` becomes a height once `.treat-row` turns into a column under 560 px. The text part should be only as tall as its text there (for example `flex: none` on `.treat-info` inside the phone media query). Five treats now fill more than a phone screen.
2. **Should fix (small): `🎉 1 wishlist book to buy` comes apart.** The 🎉 sits at the far left and the words float in the middle, with `Open the wishlist ›` on the right, because `.treat-waiting` spreads its three pieces apart. The 🎉 and the words should stay together (one span), with the button after them. Seen at all three sizes.
3. Can stay: in Waiting for you the wishlist line comes first, though it was earned last. The design said "oldest first". This is not worth another round on its own, but it can be fixed along with 1 and 2.

**Verdict:** back to the developer for 1 (and 2). Everything else matches the design.

**Re-check after the fixes (commit e698595, same preview, rebuilt; same test shelf and sizes)**

1. Fixed: on a phone each treat row is now 98 px (text part 38 px), 119 px for the two-line treat, with the buttons right under the text. Computer and sideways rows are unchanged (54 px), and nothing is wider than the screen.
2. Fixed: `🎉 1 wishlist book to buy` stays together on the left, with `Open the wishlist ›` after it, at all three sizes.
3. Fixed: Waiting for you now lists `Treat earned: Spa day` (10 Nov), then `You earned a wishlist book!` and `Treat earned: New nail polish` (both 12 Nov).

The rest still matches (I had it / Undo, focus and announcements, the 49/50 lines checked again). **Verdict: matches the design.**

# Test

Tester, 2026-11-28, on `T-0139-treats` at a1808db (code as pushed in e698595), in its own worktree.

**CI** (`gh pr checks 296`, `gh run view 46188726294`): `checks / checks` pass on e698595, attempt 1 (no re-run), no retries in the log: `Test Files 234 passed | 2 skipped (236)`, `Tests 2934 passed | 22 skipped (2956)`, `harness check` ✓, `✓ built in 1.23s` / `1.14s`. `e2e` and `shards` are skipped as on every PR here (no e2e in this project's CI); deploy preview ready for e698595.

**Done when, run here** (after `pnpm install --frozen-lockfile`, from clean):

- 1: `pnpm exec vitest run src/lib/treats.test.ts src/lib/ownChallenges.extras.test.ts` → `Test Files 2 passed (2)`, `Tests 27 passed (27)`.
- 2: `git diff --name-only origin/main...HEAD | grep -E "src/server/shelf.ts|src/lib/shelfMerge.ts|deploy/nas/"` → no output (exit 1). The 23 files changed are docs, `src/components/*`, `src/lib/{extras,treats,ownChallenges,challengeRings}.ts`, `src/routes/index.tsx` and `src/styles.css`.
- 3, 6–10: `src/components/TreatsBlock.test.tsx` (17 tests), in the repeat run below.
- 4: `pnpm test` and `pnpm run build` from CI above; `pnpm exec harness check` here → `✓ tasks: 99 tasks, index in step`, `✓ decisions: 94 records, index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.
- New and affected tests, three runs, `--maxWorkers=4` (treats, ownChallenges*, challengeRings, TreatsBlock, OwnChallenges, ReadyChallenges, ChallengesPage*, Dashboard*, BookPanel*, the Waiting for you tests): `Test Files 21 passed (21)`, `Tests 185 passed (185)` each time. Nothing flaky.

**Trying to break it.** I used a throwaway test file, deleted afterwards and not committed:

- Old challenges (ordinary, `unit`/`and`, monthly in 2027, `untilDone` in 2025, an emoji name): `cleanChallenges` gives exactly the input back, and running it twice gives the same bytes.
- Extras entry with junk: renamed filler (`name: 'Hacked'`, target 99) goes back to `Extras`/1/`any`, an unknown key is dropped, a second extras entry is dropped, a duplicate treat id, a bad id, empty text, a 1-day streak and a goal year as a string are dropped, 80 emoji are cut to 60 without splitting one, and the result is stable on a second clean. An extras entry with only `treatEvery` (no `treatsFrom`), N = 1, or a wrong id is dropped. A regular challenge carrying `treatEvery`/`treats` loses them.
- Limits: 49 of her own + extras → 50 saved, all 49 kept; 50 of her own → extras left out, all 50 kept; `challengesFullLine` at 48 → nothing, at 49 with treats → the 49 line, at 49 without treats → nothing.
- Size: 49 challenges (10 monthly with UUID picks, 40-character names), extras with 30 maxed-out treats of 60 family emoji each → cut to fit: whole list 19,195 bytes (< 20,480), extras 5,117 bytes (< 5,120).
- Sleep reads (two in a series) and re-reads (an old first read, an undated first read) unlock nothing.
- Buying early: 2 wishes bought before the unlock → 1 still waiting; 2 bought after it → 0, never below 0; a wish bought before it was turned on is ignored; the same input twice gives the same answer.
- Extras never makes a ring and never adds a year to the year picker (extras with `year: 1999` → years `[2026]`).
- A book treat made after a finish doesn't count that finish; a later re-read counts it; a later sleep read doesn't.
- Deploy preview (e698595, demo data, signed out, computer 1280 and iPhone 13), with Playwright: focus goes to Treat; spaces only → Save greyed out; 71 characters typed → 60 kept; Enter twice → one treat; still there after a reload; N = 1, 101, empty and 2.5 → Save greyed out, 100 → allowed; nothing wider than the screen (1280/1280, 390/390); "Extras" appears nowhere on the Challenges page or the dashboard; no page errors. With a pre-treats challenge list in this browser: adding a challenge treat puts the extras entry first and leaves the other four entries byte-for-byte the same; the treat form lists her four challenges and not the extras; removing the treat asks `Remove the treat "Cake"?` (the same `window.confirm` that deleting a challenge uses), and the saved list is then exactly the old list again.

**Noted, not a send-back:**

- A treat whose challenge was deleted shows `A challenge · ended`, not the Design's `Fantasy year · ended`: D-0107 §4 stores no challenge name. The developer raised it; it is for the architect and UX designer to decide, not a fault in the build.
- The PR **conflicts with `main`** (after T-0134, #294): `src/components/Dashboard.tsx`, `src/routes/index.tsx`, `docs/decisions/index.md`, `docs/lessons.md`, `docs/tasks/index.md`. Before it goes in, the developer has to merge `main`, and the tester then re-checks Waiting for you, the Wishlist line and the dashboard on the merged code.

**Verdict:** passed on its branch. Left a draft as asked (one combined Netlify build later; everything stays local today). Open: the merge with `main` and its re-check, and Hanna's check on the preview (Done when 5 and *For Hanna* 1–3).

# Log

- 2026-11-28 architect: wrote the task and D-0107 (treats and later small settings ride in one extras entry of her challenges; N with the challenges, not the goals). Checked: no change to `src/server/shelf.ts`, `shelfMerge.ts` or `deploy/nas/` is needed. Size: full (a new part she sees and new saved data); to the UX designer.
- 2026-11-28 ux-designer: designed (Treat yourself block on the Challenges page, lines in Waiting for you and on the wishlist, Done when 6–10; three points for Hanna to confirm on the preview). To the developer.
- 2026-11-28 developer: built it. `src/lib/extras.ts` (the extras entry: types, `cleanExtras` with the 20-treat cap and 5 kB budget, oldest treats trimmed first, `withExtras`/`withoutExtras`), `cleanChallenges` keeps one extras entry wherever it sits; `src/lib/treats.ts` (wishlist unlocks in time order so a wish bought with none waiting never eats into the next one; series passes, streak runs, book finishes, challenge, goal; sleep reads never count; only from the moment it was made). `useOwnChallenges` hands every view the list without the extras and saves them first; `challengeRings` also skips it. `TreatsBlock` (block id `treats`, this year and next only), Waiting for you lines with Nice (per device), `🎁 N to buy` on the Wishlist line and on an open wish. No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or `deploy/nas/`. Check: `pnpm exec vitest run src/lib/treats.test.ts src/lib/ownChallenges.extras.test.ts` → `Test Files 2 passed (2) · Tests 22 passed (22)`; `src/components/TreatsBlock.test.tsx` (Done when 3, 6–10) → 15 passed; `pnpm test` → `Test Files 234 passed | 2 skipped (236) · Tests 2927 passed | 22 skipped (2949)`; `pnpm run build` ✓; `pnpm exec harness check` ✓. For the architect: (1) a challenge treat whose challenge was deleted shows `A challenge · ended`, as the treat doesn't store the challenge's name (D-0107 §4 has no field for it); (2) nothing in the app stops a 50th challenge, and with the extras entry first the 50th is then cut off on save (D-0107 §2 says 49); (3) with every field at its maximum (40-character ids, 100-character values, 80-character month picks) the challenges alone can pass 20 kB, before treats; the worst-case test follows D-0107 §6's sizes. Not fixed here.
- 2026-11-28 developer: her challenges are never cut off by the extras entry (the coordinator's fix for point 2 above). With treats saved, a new challenge (New challenge, Pile challenge, Add a series) is blocked at 49 of her own and the form says `49 challenges is the most: your treats use one place.`; at 50 of her own (`50 challenges is the most.`) the extras entry is not saved: the treats are kept on this device and the block says `Saved on this device only: 50 challenges leave no room.` (`listToSave`, `extrasFrom`, `challengesFullLine` in `src/lib/extras.ts`). Tests: `ownChallenges.extras.test.ts` (49 → extras first, 50 kept; 50 own → no extras, every challenge kept) and `TreatsBlock.test.tsx` (the form blocks the 50th; a treat with 50 challenges stays on the device, no challenge dropped). Check: `pnpm exec vitest run src/lib/treats.test.ts src/lib/ownChallenges.extras.test.ts` → `Test Files 2 passed (2) · Tests 25 passed (25)`; affected tests → 8 files, 86 passed; `pnpm test` → `Test Files 234 passed | 2 skipped (236) · Tests 2932 passed | 22 skipped (2954)`; `pnpm run build` ✓; `pnpm exec harness check` ✓.
- 2026-11-28 ux-designer: reviewed: back to the developer. On the preview at computer, phone and phone-sideways sizes, nearly everything matches the design. Must fix: on a phone each treat row is about 250 px tall with an empty gap. Should fix: the 🎉 sits apart from "1 wishlist book to buy". Optional: the wishlist line in Waiting for you isn't oldest first.
- 2026-11-28 developer: fixed what the UX review sent back. (1) On a phone `.treat-info` gets `flex: none` inside the 560px query, so the text is only as tall as its text: measured in Chromium at 390×844 on the dev server (demo data in the browser, no backend), rows are 92 px and 113 px (text 38 px and 59 px; was 252/192). (2) `🎉 N wishlist books to buy` and its words are one span, with `Open the wishlist ›` after them. (3) Waiting for you lists oldest earned first: `treatEarning` and `wishlistTreats(...).lastUnlock` give the day each was last earned, and `earnedNow` sorts by it (test: a treat earned on 3 Nov comes before the wishlist book unlocked on 15 Nov). Lesson added. Check: `pnpm exec vitest run src/lib/treats.test.ts src/lib/ownChallenges.extras.test.ts` → `Test Files 2 passed (2) · Tests 27 passed (27)`; affected tests (treats, extras, TreatsBlock, Dashboard) → 6 files, 55 passed; `pnpm test` → `Test Files 234 passed | 2 skipped (236) · Tests 2934 passed | 22 skipped (2956)` (two earlier full runs each had one timeout under machine load, `shelfLayout` "quick enough" and `shelfPanFraming` at 5 s, both untouched here and both passing on their own); `pnpm run build` ✓; `pnpm exec harness check` ✓.
- 2026-11-28 ux-designer: reviewed: matches. Re-checked the three points on the rebuilt preview (e698595): phone rows 98 px, the 🎉 wishlist line together, Waiting for you oldest first. To the tester.
- 2026-11-28 tester: passed (on its branch; see *Test*). Left a draft: no Netlify build minutes, and everything stays local today. Remaining: merge `main` into the branch (conflicts in `Dashboard.tsx`, `routes/index.tsx` and the indexes after T-0134) and re-check Waiting for you and the Wishlist line on the merged code; the architect/UX designer decide on `A challenge · ended` (the Design says the challenge's name); Hanna confirms on the preview that she can set N, add a treat and see it earned (Done when 5), and the three *For Hanna* points.
