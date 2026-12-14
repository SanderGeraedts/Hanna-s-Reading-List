---
id: T-0218
title: "Add European Tour picks and stats, Players Championship stats, and a year view per series"
description: "Per European Tour event a picks bracket with the Worlds' stat blocks, per Players Championship the stats only, a year view per series with totals and a prize-money race with its qualifying line; full stats only around an event, then a short line per event; filled by Claude through the MCP."
status: Doing
size: full
depends_on: [T-0209, T-0210, T-0211, T-0212, T-0214, T-0216]
decisions: [D-0136, D-0137, D-0139, D-0140]
raised_on: 2026-12-13
done_on: ""
result: []
---

# Goal

Hanna (13 December 2026), approved via feature-chat, to build as its own update after the current push (recorded only; not started):

1. **European Tour** (13 events a year, 48-player draws, the top 16 seeds enter in round 2): a picks bracket and stats. **Players Championships** (about 30 a year, 128 players): stats only, no picks.
2. Per event the same stat blocks as the Worlds: averages, checkout %, highest checkouts, 180s/big fishes/9-darters (with who, no record bars), the doubles board, legs, leaderboards with first 9, comebacks counted in legs (no sets).
3. **A year view per series**: totals over all events, and a race table by prize money with a line at the qualifying place (top 32 → European Championship, top 64 → Players Championship Finals).
4. **When**: a tab appears a few days before an event and stays a few days after. Between events a small "European Tour 2026" / "Players Championships 2026" link on the darts page opens the year view.
5. **Storage**: full stats only while the event is on and shortly after; then a short line per event (winner, final score, top numbers) plus the year totals and the race. It must fit the `games` field; no change for Sander or the NAS (Hanna chose this over extra storage).
6. **Data**: Claude fills it through the MCP. European Tour from the Sport1 GraphQL ticker (sportRadar IDs in the PDC fixtures); Players Championships from the PDC fixtures/timeline API (legs format; Sport1 has no data there); the PDC tournament list from the PDC tournaments API filtered on the 2026 season.

# Done when

A demo with a running European Tour event (picks and stats), a Players Championship event (stats only), and both year views with the race and its qualifying line; the size budget test covering a full year of short lines plus one full event; full vitest + build + `harness check` green.

For a user (from the design):

- In the demo, a European Tour event shows a 🔮 tab with its event name from 7 days before to 3
  days after; a PC pair shows one "📊 PC" tab with two chips from 2 days before to 3 days after;
  outside both, neither tab shows and the darts page has the two year-view links.
- The European Tour page has no draw-size card; its R1 chip lists 16 matches, its 32 chip lists 16
  seeds against "Winner of match n", and the tree starts at the last 32 with a "bye" tag per seed.
- The PC page has no picks, score or edit button; results and stats are read-only.
- Neither event page shows a record bar or a set; comebacks are counted in legs.
- Each year view shows totals, the events list and the race table with the dashed line after place
  32 (European Tour) or 64 (Players Championships) and its sentence; on a 375 px wide screen it is one
  column without sideways scrolling.
- A screen reader reads the race as a table with a caption, the line row's sentence, and
  "qualifies" on the rows above it.

# Notes

- Status Open: the coordinator asked for "Todo"; the harness knows Open, Doing, Done and Dropped, and Open means not started.
- Bracket shapes: the European Tour draw has byes for the 16 seeds in round 1 (T-0217's round-by-round draw may help).
- Recheck D-0139's 31 kB budget: a year of short lines for two series comes on top of the open brackets.

# Design

Builds on the Worlds bracket page (`BracketPage`, its `StatsSection` and stat cards, `BracketTree`)
and the 🔮 tab as it works today. Nothing new in look: same TV page, dash cards, chips and tables.
No snow or fairy lights (those are the Worlds only).

## 1. When the tabs show

- **European Tour event:** a 🔮 tab labelled `<event short name> bracket` (e.g. "Baltic Sea Open
  bracket"), with the same red count of picks to make and winners to enter as the Worlds tab. It
  shows from 7 days before the first day to 3 days after the final (the existing bracket window).
- **Players Championship:** a tab labelled `📊 PC <number>` (e.g. "📊 PC 17"). It shows from 2 days
  before to 3 days after. PCs come in pairs on back-to-back days: one tab covers the pair, and the
  page has two chips at the top (`PC 17`, `PC 18`), the one being played today chosen.
- Still one bracket tab at most. When windows overlap, the order is: a bracket started by hand, the
  Worlds or another major, a European Tour event, then a PC. The page that lost out is reached from a
  line under the heading of the page that is shown: "Also on: PC 17 →".
- **Between events:** on the darts page, in the card above "🔮 Past brackets", two small links:
  "European Tour 2026 →" and "Players Championships 2026 →". Each opens that series' year view
  (section 4). The links show from the first event of the season; before it they read
  "European Tour 2026 · first event 12 March" (muted, not a link). The plural "Players
  Championships" keeps it apart from her own "Players Championship" game card on the same page.

## 2. The European Tour event page

The Worlds page, top to bottom, with these differences:

- Heading `🔮 <event name> bracket`; the line under it reads "European Tour 5 of 13 · <days>".
- Set-up: no "How big is the draw?" card (it is always 48). The draw card has two parts:
  "The seeds (they start in round 2)" with 16 numbered fields, and "Round 1" with 16 matches of two
  fields. "Fill in the official draw" works as on the Worlds; Claude fills the rest through the MCP.
- Picks/results bar, Score, Today's games, Latest results: as on the Worlds.
- **Stats** (the collapsible section, its summary line as on the Worlds), the same cards in the same
  order: Averages, Best checkout %, Highest checkouts, 180s and big fishes, Legs (doubles board,
  quickest legs, darts per leg), Leaderboards (with first 9). Differences:
  - "180s and big fishes" shows the counts and who threw them, **no record bars** and no record
    fields. 9-darters keep their own "✨ A 9-darter!" list with who and in which match.
  - Comebacks are counted in legs ("from 1–4 down to win 6–4"); no sets anywhere.
  - The round stepper (Back / Next) runs over "Round 1, Last 32, Last 16, QF, SF, Final".
- Round chips: `R1`, `32`, `16`, `QF`, `SF`, `Final`.

## 3. The 48-player draw in the bracket

- **R1 chip:** the 16 round-1 matches as match cards, numbered 1 to 16.
- **32 chip:** 16 matches, each a seed against the winner of one round-1 match. The seed's name
  carries its seed number "(3)" as today. Until round 1 is played, the other side reads
  "Winner of match 5" (muted, italic, not tappable for a pick until a pick or result fills it; her
  own round-1 pick fills it for her picks, the real winner for results).
- **Tree** ("The tree", as for draws up to 32): starts at the last 32. A seed's box has a small
  muted "bye" tag on its left instead of a line; the other box has a short line to a small round-1
  box pair to its left. Phone: the tree scrolls sideways inside its card, as today. Computer: it fits
  without scrolling from about 1100 px wide. No "The quarters" card for 48.
- Scoring for picks works as on the Worlds; the seeds have no round-1 pick.

## 4. The Players Championship page (stats only)

- Heading `📊 Players Championship 17`; the line under it reads "128 players · <day>".
- No picks/results bar, no Score, no people, no "Edit the draw" button: Hanna reads, Claude fills.
- **Results** card: round chips `128`, `64`, `32`, `16`, `QF`, `SF`, `Final`; per match one line,
  "Player 6–3 Player", winner in bold; not played yet: names with the start time, muted.
- The **Stats** section, the same cards as on the European Tour page (no record bars, legs only).
- A tree "From the last 16".
- Empty (draw not in yet): one card, "The draw comes in on the day. Claude fills in the results as
  the matches finish." Partly filled: the stats count what is there, and the summary line says
  "after 64 of 127 matches".

## 5. The year view (one per series)

Opened from the darts page link, and from a link at the bottom of an event page
("European Tour 2026 →"). A page with a Back button to where it came from; its heading
`European Tour 2026` / `Players Championships 2026` gets focus on open.

- Line under the heading: "8 of 13 events played · next: <event name>, 12 Sep".
- **Totals** card: 180s, 9-darters (with who), highest checkout (with who), best match average
  (with who), most titles (with who); one line each, the number big as in the Worlds cards.
- **Events** card: one line per event, newest first: "ET 8 · <event name> · <winner> 8–6
  <runner-up> · 🎯 <highest checkout> · 180s: <n>". The event that is on now links to its tab's page.
  Events still to come follow, muted: "ET 9 · <name> · 12 Sep".
- **Race** card ("Prize money race"): a table with Place, Player, Prize money (£), Titles. After
  place 32 (European Tour) or 64 (Players Championships) a full-width dashed line with the words
  "Top 32 go to the European Championship" / "Top 64 go to the Players Championship Finals". Rows
  above the line read normally, rows below in muted text. Shows the top 40 / 72 first, with a
  "Show all" / "Show less" link (as the existing PC card's).
- Empty states: before the first event, "The first event is on 12 March." in place of all three
  cards; after one event the race has one event's money and the line already shows.
- **Phone:** one column, Totals, Events, Race; the race drops the Titles column; long names wrap,
  nicknames on their own line (T-0220). **Computer:** two columns as in `bracket-flow`, Totals and
  Events on the left, Race on the right.

## 6. Keyboard and screen reader

- Tabs, chips and the stats stepper work as today (buttons with `aria-pressed`, the PC pair chips
  too). "Winner of match 5" is plain text, not a button.
- The race is a real table with the caption "Prize money race, European Tour 2026". The line is a
  row of its own whose one cell reads the qualifying sentence; each row above it ends with a
  visually hidden "qualifies".
- In the tree, a seed's box is read as "(3) <name>, bye in round 1".
- Every link opens its page and moves focus to its heading; Back returns focus to the link.

# Log

- 2026-12-13 Hanna: European Tour and Players Championship stats, a year view per series, approved via feature-chat (to build after the current push)
- 2026-12-14 ux-designer: designed
- 2026-12-14 Hanna: approved the design (commit 76ad2ff5)
- 2026-12-14 developer: built on branch `et-pc-2026-12-14` (not pushed, no PR yet: Hanna tries it locally first). Data: `predict.tour` per series (`x` European Tour, `y` PCs) with one encoded short line per event and the race (`src/lib/darts/tour.ts`); a European Tour event is a 64 bracket (seed k in slot 4(k-1), an empty bye slot after it, round-1 match k in the next two; byes are never played), a PC a 128 bracket without people or picks. Tabs from the seasons (ET 7 days before to 3 after, a PC pair one tab 2 before to 3 after; order hand, major, ET, PC; "Also on" switches); after its window an event bracket folds into its short line and goes. Pages: the ET event (no size card, seeds + round 1 draw, R1/Last 32 with "Winner of match n", bye tags in the tree, no quarters, no record bars, comebacks in legs), the read-only PC page (pair chips, results, stats, tree from the last 16), the year views (totals, events, race table with the dashed line after 32/64, caption, "qualifies") and the two links above Past brackets. MCP (add-only, through `commit`/`keepsHerData`): `set_tour_events`, `set_tour_results`, `set_tour_race` (newer day only), `start_tour_event` (then the existing tools fill it); `set_draw` refuses bye slots; `keepsHerData` now pairs brackets by id (Claude may add a tour bracket; only a PC may go, folded) and guards the seasons. Size (`src/lib/darts/tour.test.ts`): a full year of short lines for both series and both races full plus one full ET event at every maximum = 26,200 bytes; with one full PC instead = 29,056; budget 31,744. Demo (dev server): `?bracket=demo-et`, `?bracket=demo-pc`, `?bracket=demo-tour`, `?bracket=off`. Checks: `pnpm exec vitest run --exclude ".claude/**"`: Test Files 577 passed | 2 skipped (579), Tests 6893 passed | 23 skipped (6916); `pnpm run build`: ✓ built; `pnpm exec harness check`: ✓ tasks: 186 tasks, index in step · ✓ decisions: 130 records, index complete, 5 overrules valid · ✓ engineers: 2 listed · ✓ generated files: current
- 2026-12-14 developer, for the architect: (1) a full Worlds bracket at its D-0139 worst case (31,075 bytes) plus a full year of tour data does not fit: the cleaner then drops the races first, then the oldest short lines, never an open bracket; realistic values fit, but the year can be cut in December. (2) Only one PC is kept full: opening the next PC folds the one before, so in a pair the first chip shows its short line once the second has started. (3) Not built: her own round-1 pick filling "Winner of match n" for her picks (path picks), start times on unplayed PC matches, the year view's "on now" event linking to its tab (it says "on now"), focus back to the link after Back.
Remaining: Hanna tries the demo locally; then the draft pull request, CI and the UX designer's review.
