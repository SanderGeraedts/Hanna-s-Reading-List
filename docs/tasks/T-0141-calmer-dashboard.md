---
id: T-0141
title: "Make the dashboard calmer: drop Hidden today, the counts line and three cards, and give the Bookshop a tab"
description: "Removes the Hidden today line, the plain counts line under the shelf title, and the Added today, Pick of the day and Today in your world cards (old layouts still load), and adds a Bookshop tab on the computer so the shop keeps a way in."
status: Done
size: small
depends_on: []
decisions: [D-0109, D-0093, D-0092, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Hanna finds the app too busy and wordy, the dashboard most of all (28 November 2026). Her
choices are recorded in D-0109:

1. **No "Hidden today: …" line** under the dashboard's cards (`src/components/Dashboard.tsx`,
   around `quietToday` and the `Hidden today:` paragraph). Quiet cards still hide; in arrange
   mode every card still shows.
2. **No plain counts line under the shelf title** ("112 books · 3 reading · …"):
   `src/routes/index.tsx`, the `summary-long` and `summary-short` spans in the `<p className="muted">`
   under `<h1>`. Keep the filtered line ("12 of 112 books · …"), the Wishlist bookcase line and
   "An empty shelf, waiting for stories". When nothing filters a non-empty shelf, render no line
   at all (not an empty paragraph that leaves a gap).
3. **Added today (`recent`), Pick of the day (`pick`) and Today in your world (`yourworld`) leave
   the dashboard for good:** out of `DEFAULT_LAYOUT`, into `OFF_DASHBOARD` in
   `src/lib/dashboardLayout.ts`, out of the block map and the `quiet` checks in `Dashboard.tsx`.
   A saved layout or star that contains them still loads, without them. Delete the components and
   helpers only those cards used (`RecentCard`, `PickOfTheDay`, `YourWorldCard`, `addedToday`,
   `showPick`, `hasWorldNews` and the like) when nothing else imports them, with their tests.
4. **The Bookshop keeps a way in on the computer.** How it is today:
   - **Creatures** and **Garden**: tabs at the top on a computer (`VIEWS` / `PageTabs`), and
     More › Creatures / Garden on a phone. Unchanged; nothing to do.
   - **Bookshop**: on a phone More › Bookshop (`BottomBar`'s `onBookshop`: `requestBookshop()` and
     go to the dashboard, where `BookshopHost` opens the shop). On a computer the only way in was
     the shop line in Today in your world, which goes.
   - So: add a 🪙 **Bookshop** button at the end of the page tabs (after Garden), shown only on a
     computer (the tabs are hidden at 720 px or less, where More › Bookshop already does this). It
     does exactly what More › Bookshop does. It is a button, not a page: it is never `aria-current`.

# Done when

1. `pnpm exec vitest run src/lib/dashboardLayout.test.ts src/components/Dashboard.today.test.tsx`
   passes, and includes tests that show by name:
   - a saved layout with `recent`, `pick` and `yourworld` in its sections, in `hidden` and in
     `favourites` loads through `cleanLayout` with none of the three anywhere, and every other
     block where it was;
   - `DEFAULT_LAYOUT` holds none of the three;
   - the dashboard on a day with quiet cards shows no text matching `/Hidden today/`, and the
     quiet cards are not on the page; in arrange mode they are.
2. A test of the shelf header (new or existing) shows: with no filter, no text matching
   `/\d+ books? · /` under the title; with a filter on, "N of M books · …" is there; an empty
   shelf shows "An empty shelf, waiting for stories".
3. A test shows the page tabs hold a button named "Bookshop" after "Garden", and that clicking it
   calls the same thing as More › Bookshop (goes to the dashboard and asks for the shop).
4. `pnpm test` and `pnpm run build` pass; `git diff --stat origin/main` lists nothing under
   `deploy/nas/`, `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `.github/`.
5. What Hanna sees, on the deploy preview, on a computer: under "Hanna's Reading List" no line
   counting books (until she filters); on the dashboard no "Hidden today" line and no Added
   today, Pick of the day or Today in your world card; at the top, after Garden, a 🪙 Bookshop
   tab that opens the shop. On a phone: no counts line, the same dashboard, and More › Bookshop
   still opens the shop.
6. *(Added 28 November 2026, Hanna.)* Fact of the day has facts about dogs, clarinet & oboe, darts
   and music, about 25 each, well-established and short, with no living people named. A test shows
   each new topic is there with no duplicates (also not against the existing facts), that the facts
   before the new topics start stay exactly the same, and that a fact never comes round twice while
   a topic has facts left.
7. *(Added 28 November 2026, Hanna.)* When she has seen every fact of one topic (book,
   general-knowledge, dog, clarinet & oboe, darts, music), the card shows “You’ve seen every <topic>
   fact!” and the other topics keep the card going; the line goes when new facts for that topic are
   added; when every topic has run out the facts start over as before, with the lines. A test shows
   it, on the card too.

# Notes

- Sized **small** (G-0031): removals within existing screens plus one button next to the
  existing tabs; no new data, route or outside service. No design before the build; the UX
  designer reviews after (what she sees changes).
- Group 1 under `docs/hanna-guardrails.md`: app code only, nothing for Sander.
- Earlier work it builds on: T-0124 (the today dashboard, D-0093: `quiet`, Hidden today, the
  three cards), T-0121 (the phone's page bar and More › Bookshop, D-0092), T-0120 (the short
  counts line on a phone).
- **Overlap, whichever merges second rebases:** T-0137 (PR #295, branch
  `T-0137-your-week-and-welcome-back`) adds a `yourweek` block and changes `Dashboard.tsx` and
  how cards are named in Hidden today; T-0139 (PR #296) adds lines to Waiting for you. If T-0141
  merges after T-0137, the `yourweek` rule "never in Hidden today" simply falls away with the
  line. If T-0137 merges after T-0141, T-0137 rebases and drops its Hidden today changes.
- Do not edit `docs/backlog.md`.

# Design

Nothing designed before the build (small). The UX designer reviews after.

## Review after the build (2026-11-28)

Looked at the running app: `pnpm run dev` in this branch, no `POCKETBASE_URL` (the shelf lives in
the browser), a demo shelf of 112 books put in the browser's storage, on a computer (1280 × 800)
and a phone (390 × 844, touch), with the clock pinned where a state needed it. Compared with
*Done when* and D-0109, state by state.

**Matches**

- **Under the title, nothing filtered:** no counts line on the shelf, the dashboard or any other
  page, on computer and phone; the page tabs (computer) or the filter row (phone) sit straight
  under "Hanna's Reading List", with no empty gap where the line was.
- **The lines that stay:** with the language filter on Dutch, "23 of 112 books · Dutch" under the
  title (computer and phone); filter cleared, the line goes again. Wishlist bookcase with no
  wishes: "Nothing on your wishlist yet". Empty shelf: "An empty shelf, waiting for stories".
- **Dashboard:** no "Hidden today" text anywhere; no Added today / Newly added, Pick of the day or
  Today in your world. On a quiet day it shows Reading today, This month's challenge, Waiting for
  you and Fact of the day: two columns on a computer, one on a phone, and still looks balanced.
- **🪙 Bookshop tab (computer):** last in the tab row after Garden, same look as the other tabs,
  never marked as the current page. Clicked from Creatures it goes to the dashboard and opens
  "Your bookshop", with focus on the close button. On a phone the tab row is hidden as before and
  More › Bookshop opens the same shop.
- **Creatures and Garden:** their tabs on a computer and More › Creatures / Garden on a phone
  open them as before.
- **Hobby facts:** with the clock pinned to 8 December 2026 the card takes turns as described:
  music ("A piano has 88 keys: 52 white and 36 black."), darts, clarinet & oboe, dog, with book
  and general facts in between. I read every new fact: short (one sentence), warm, plain words,
  no living person named.
- **Seen-all lines:** with reading days up to 20 October 2027 the card shows "You’ve seen every
  dog fact!", "… clarinet & oboe fact!", "… darts fact!" and "… music fact!" under the hint, in
  the same small muted text, and the card keeps going with general and book facts. Same on a phone.

**Differences**

- None from *Done when* or D-0109.
- *Not a must-fix, a suggestion for later:* when several topics have run out, the lines stack
  (four in the state above), which is a bit wordy for a task about fewer words. One line could
  list them ("You’ve seen every dog, darts and music fact!"). That is a change to the words Hanna
  asked for, so it is hers to choose; it needs to wait until she has seen the lines, and it can't
  happen soon anyway (a topic only runs out after about 250 reading days).

Verdict: **matches**; on to the tester.

# Test

Tester, 2026-11-28, on the local branch at `434f5e1` (rebased on `origin/main` `7f864a2`; no CI
run exists for this code, so the full checks ran here). Clean install:
`CI=true pnpm install --frozen-lockfile` → `Done in 6.8s`.

**Done when, as written**

1. `pnpm exec vitest run src/lib/dashboardLayout.test.ts src/components/Dashboard.today.test.tsx`
   → `Test Files 2 passed (2)`, `Tests 27 passed (27)`. By name: "DEFAULT_LAYOUT holds none of
   Added today, Pick of the day and Today in your world", "a saved layout with recent, pick and
   yourworld in its sections, hidden and favourites loads without them, every other block where
   it was", "hides the cards with nothing to say today without a Hidden today line; in arrange
   mode they show (T-0141)". Read: they assert what *Done when* asks (no `/Hidden today/` in the
   page, quiet Lent out and On this day absent, present after Arrange).
2. Header: `src/lib/shelfHeader.test.ts` (no line with nothing filtered, "12 of 112 books ·
   Fantasy" with a filter, the empty-shelf line, never `/\d+ books? · /`); 3. tabs:
   `src/components/PageTabs.test.tsx` (Bookshop last, right after Garden, never `aria-current`,
   click → `requestBookshop` once and `dashboard`, through the same `openBookshop` the phone's
   More uses); 6–7. facts: `src/lib/facts.test.ts`, `src/components/FactCard.seenAll.test.tsx`.
   Together → `Test Files 4 passed (4)`, `Tests 31 passed (31)`.
4. `pnpm test` → `Test Files 237 passed | 2 skipped (239)`, `Tests 2953 passed | 22 skipped (2975)`,
   three times (twice while a build and the dev server ran alongside); no retries are configured.
   `pnpm run build` → `✓ built in 7.31s` / `✓ built in 4.18s`, exit 0. `git diff --stat
   origin/main -- deploy/nas src/lib/shelfMerge.ts src/server/shelf.ts .github` → empty.
   `src/routeTree.gen.ts` unchanged after build and dev server (`git status` clean).
5. Hanna's check on the deploy preview: not mine; stays open (see Log).

`pnpm exec harness check` → `✓ tasks: 100 tasks, index in step`, `✓ decisions: 95 records, index
complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.

**Repeated (flakiness)**

- New and affected tests (the 10 files above plus Dashboard.favourites, favouritesSync,
  didNotFinish, todayDashboard), 5 runs, 4 workers → `Tests 126 passed (126)` each time.
- Other tests that render the dashboard or the shop (BirthdayBadge.waiting, BookshopCard,
  CreaturesPage, Dashboard.hiddenChips, MyYearCard, PileCard) with the developer's one-off
  failures (StatsPage, StatsPage.break, BooksWorldMap, creatures.stress), 5 runs, 4 workers →
  `Tests 191 passed (191)` each time; the last four alone, 6 runs, 12 workers →
  `Tests 113 passed (113)` each time. None of them failed in the three full runs either; the
  one-offs did not come back and this change doesn't touch those files.

**Tried to break it**

- *Old layouts and stars:* in the browser (local dev server, no `POCKETBASE_URL`, shelf in the
  browser), a saved layout with `recent`, `pick`, `yourworld` in its columns, `recent` in hidden
  and `pick`, `yourworld` among the stars: the dashboard loads with no error, none of the three,
  the star on Fact of the day kept. Stars coming from the account go through `cleanLayout` too
  (`adopt`), which drops off-dashboard ids.
- *Facts before 1 December unchanged:* a throwaway test (deleted after) compared this branch's
  `unlockedSequence` with `origin/main`'s for 400 random reading histories up to 30 November 2026,
  each with a random mark (`atLeast`): identical every time. A history running past 1 December
  keeps every fact up to 30 November.
- *No duplicates, no repeats:* two years of daily reading from 1 December: each of the 101 hobby
  facts shows exactly once. The suite's check compares all lists, also on the first six words.
  Read every new fact: none twice in meaning against the book or general facts (looked for
  Mozart, Beethoven, dogs, noses, 440 and the like), and no living person named (the people
  named: Denner, Mozart, Stadler, Bach, Schubert, Brahms, Mühlfeld, Ravel, Vivaldi, Handel,
  Haydn, Stradivari, the Hill sisters, John Cage; and the dogs Laika, Chaser, Hachikō).
- *Bookshop tab on a computer (1280 × 800):* tabs Bookshelf … Garden, Bookshop, all visible;
  from Creatures, Bookshop goes to the dashboard and opens "Your bookshop"; Dashboard stays the
  current tab. Twice in a row: closed with ×, clicked again → opens; Escape, again → opens; from
  Garden → opens; a double-click → one shop. No page errors.
- *Phone (390 × 844, touch):* the tab row is hidden; no counts line; same dashboard;
  More › Bookshop opens the shop. No page errors.
- *Dashboard:* no "Hidden today", Added today/Newly added, Pick of the day or Today in your world
  on computer or phone. Empty shelf: "An empty shelf, waiting for stories", no gap otherwise.
- *Leftovers:* no code still imports the removed cards or helpers.

**Seen, not blocking** (for the UX designer or a later task; none breaks *Done when* or D-0109)

- Between about 721 and 950 px wide (a small laptop window, a tablet) the 🪙 Bookshop tab wraps
  onto a second row on its own under the other tabs; from about 1000 px it fits on one row.
- The `.recent-covers` styles in `src/styles.css` are left over; nothing uses them.

Verdict: **passed**. Only *Done when* 5 (Hanna on the deploy preview) remains.

# Log

- 2026-11-28 architect: written from Hanna's choices (calmer dashboard); D-0109 recorded,
  building on D-0093. Found that on a computer the Bookshop was reached only through Today in
  your world, so the task adds a Bookshop tab; Creatures and Garden keep their tabs. Size: small.
- 2026-11-28 developer: added scope from Hanna (28 November 2026, through the coordinator, to save
  a separate build): facts about her interests in Fact of the day (dogs, clarinet & oboe, darts,
  music; Done when 6), and a "You’ve seen every <topic> fact!" line when a topic has run out
  (Done when 7). Built in `src/lib/interestFacts.ts` and `factRun` in `src/lib/facts.ts`: from
  `INTERESTS_FROM` (1 December 2026, a day still to come, so every fact already given stays the
  same) the general turn goes dog, clarinet & oboe, darts, music, general-knowledge, with a book
  fact in between as before; a topic that has run out is skipped; when all have, they start over
  as before. For the architect: the start day and the turn order are a reversible choice made
  here; if this merges after 1 December, reading days from then on get the new order.
- 2026-11-28 developer: built in a draft PR. Dashboard: no Hidden today line; `recent`, `pick` and
  `yourworld` in `OFF_DASHBOARD` and out of `DEFAULT_LAYOUT`; `YourWorldCard`, `PickOfTheDay`,
  `RecentCard`, `src/lib/recent.ts`, `addedToday`, `showPick`, `pickKind` and their styles and
  tests removed. Header: `shelfLine` (`src/lib/shelfHeader.ts`) gives no line with nothing
  filtered. Page tabs moved to `src/components/PageTabs.tsx` with a 🪙 Bookshop button after
  Garden; it and More › Bookshop both call `openBookshop(showView)`. Check:
  `pnpm exec vitest run src/lib/dashboardLayout.test.ts src/components/Dashboard.today.test.tsx`
  → `Test Files 2 passed (2)`, `Tests 27 passed (27)`; header, tabs and facts
  (`src/lib/shelfHeader.test.ts src/components/PageTabs.test.tsx src/lib/facts.test.ts
  src/components/FactCard.seenAll.test.tsx`) → `Test Files 4 passed (4)`, `Tests 31 passed (31)`.
  `pnpm run build` passes. Remaining: Done when 5 (Hanna on the deploy preview) after the UX
  review and the tester.
- 2026-11-28 ux-designer: reviewed: matches (computer and phone, local dev server with a demo
  shelf): no counts line or gap, the filter, Wishlist and empty-shelf lines stay, no Hidden today
  and none of the three cards, 🪙 Bookshop tab opens the shop, Creatures and Garden reachable, the
  hobby facts and seen-all lines read as intended. Suggestion only, for Hanna later: one combined
  seen-all line instead of several.
- 2026-11-28 tester: passed (locally, on the rebased branch: task check, new and affected tests
  repeated, `pnpm test` three times, `pnpm run build`, `harness check`; old layouts and stars,
  facts before 1 December, no duplicates, Bookshop tab and More › Bookshop tried in the browser).
  Not pushed or marked ready: the pull request needs a CI run on this code first.
  Remaining: Done when 5, Hanna on the deploy preview (computer and phone).
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
