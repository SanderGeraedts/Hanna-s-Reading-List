---
id: T-0141
title: "Make the dashboard calmer: drop Hidden today, the counts line and three cards, and give the Bookshop a tab"
description: "Removes the Hidden today line, the plain counts line under the shelf title, and the Added today, Pick of the day and Today in your world cards (old layouts still load), and adds a Bookshop tab on the computer so the shop keeps a way in."
status: Doing
size: small
depends_on: []
decisions: [D-0109, D-0093, D-0092, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/300"]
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

# Test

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
