---
id: T-0152
title: "Darts part 3: her darts calendar and Monday ticks, darts days and nights, tournaments with a countdown, the Order of Merit, the year in darts, a darts ranking of her books, and darts facts on darts days"
description: "Darts days from her darts-only Google calendar (read by a server function, failing quietly) or Monday ticks, with a ✓; darts nights with double pages, a room look and a between-legs goal; tournaments from her calendar (knock-outs and a Premier League table of creature players), a countdown, the Order of Merit, a darts page in the year wrap-up, a ranking bracket of her books, the December rule and darts facts or a checkout of the day on darts days."
status: Done
size: full
depends_on: [T-0150]
decisions: [D-0116, D-0117, D-0118, D-0119, D-0013, D-0045, D-0093, D-0002, G-0019, G-0026, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-01
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302"]
---

# Goal

Darts part 3 of 3 (backlog item 8 and Hanna's newer answers; D-0116 to D-0119). Builds on part
1's darts core (T-0150).

1. **Her darts calendar** (D-0118 §1–§3): a short guide to make a darts-only Google calendar and
   copy its secret iCal address; paste once (in the kick-off's calendar step and in the Darts
   settings); saved as `c` (D-0117), shown back only as "Linked ✓" with replace and remove.
   `src/server/dartsCalendar.ts` reads it (Google's host only, signed in, 5 s, 2 MB, never
   logged) and returns days and tournament windows; fails quietly.
2. **Monday ticks** (D-0118 §4): in a week without calendar days, a "Darts this week?" card in
   Waiting for you on Monday with the seven days to tick, changeable during the week; saved in
   `d`. Calendar days read are written into `d` for today and later (past days fixed, D-0117 §2).
3. **Darts days ✓** on the dashboard (in the darts line) and on the calendar page.
4. **Darts nights** (darts days, from 18:00 for the room): pages count double in 501 and
   tournament games (pass `isDartsNight` to part 1's engine); a darts-night room look (oche
   mat, lit scoreboard; phone rules D-0045); a "between legs" goal of 10 pages that night, a
   small darts badge per night counted on the Darts tab (not in `badges.ts`).
5. **Tournaments** from her calendar (D-0118 §5): knock-outs of 32 creature players and the
   Premier League table with a top-4 final night; tournament windows saved in `t`; shown on the
   Darts tab (bracket or table, her path) and as a shape per tournament in part 2's trophy
   cabinet; tournament-winner flights (part 2's rewards); the darts look on while a window runs
   (through `dartsLookOn`).
6. **Countdown:** "Worlds start in 12 days" in the dashboard darts line from 30 days before;
   tournament days marked on the calendar page.
7. **Order of Merit** (D-0118 §7) on the Darts tab, her best-ever place in `m`.
8. **Year in darts:** a darts page in the year wrap-up story (`src/lib/wrapup.ts`,
   `src/lib/yearStory.ts`): legs won, 180s, best checkout, trophies, Order of Merit place.
9. **Darts ranking of her books:** on the Darts tab, the top 16 books finished that year (by
   stars, then re-reads; sleep reads never) in a bracket; she picks each match's winner; picks
   kept on the device while she plays it, the champion saved in `w` (D-0117).
10. **December and facts** (D-0119 §3, §5): the December rule gets its darts days; on a darts
    day the Fact of the day is a darts fact; when they run out, a Checkout of the day
    (`checkoutOfTheDay`) and the "You've seen every darts fact!" line, darts days only.

# Done when

1. `pnpm test` passes, with new tests proving at least: the address check accepts only the
   Google secret iCal form and keeps only `<id>/<token>`; the server function never fetches
   another host, returns nothing on a timeout, an error or an oversize answer, and its result
   holds only days and windows (a test with a made-up token checks that the token appears in no
   result, error or log call); the iCal parser handles all-day, timed and weekly `RRULE` events
   and the Worlds window across New Year; a past darts day is not changed by a later calendar
   read; Monday ticks only in a week without calendar days; darts nights double 501 pages;
   a knock-out round result and a Premier League table; the countdown from 30 days; Order of
   Merit points and the yearly reset; the year in darts page; the ranking keeps sleep reads
   out; darts facts on a darts day, then the checkout of the day and the line.
2. `pnpm run build` and `pnpm exec harness check` pass.
3. The UX designer's review after the build confirms, on the local app with demo data (a local
   fake calendar answer, never a real calendar) at phone and computer widths: the guide and
   paste step, "Linked ✓"; the Monday card; the ✓ on dashboard and calendar; the darts-night
   room; a running tournament (bracket and table) and the countdown; the Order of Merit; the
   year in darts page; the ranking bracket; a darts fact and the checkout of the day on a darts
   day.
4. **Remaining for Hanna** (keeps the task Doing): pasting her real darts calendar link on her
   own device and seeing her darts days. Nobody else ever handles her link.
5. (UX) For a user, at 360 px and 1280 px wide, with the words in *Design*: the guide's six
   steps show under "How do I get it?"; a wrong address shows "That doesn't look like the secret
   iCal address" under the field and saves nothing; a right one turns into "Linked ✓" with
   "Replace" and "Remove", and no part of the address is visible anywhere afterwards (also not
   after a reload, in the field, or in a title or label); the Monday card sits inside Waiting
   for you (no pop-up), its seven day buttons work with Tab and Space and announce "ticked";
   the dashboard darts line shows "· Darts day ✓" on a darts day and "· Worlds start in 12
   days" from 30 days before; the calendar month marks darts days with ✓ and tournament days
   with a lilac band, with a legend; the knock-out bracket on a phone shows one round at a
   time; the Premier League table fits 360 px without sideways scrolling; the ranking picks
   work by tap and keyboard and "Back" undoes the last pick; the wrap-up has a "Darts" page;
   on a darts day the Fact of the day is labelled "Darts fact", and once all are seen it shows
   "Checkout of the day" with "You've seen every darts fact!"; nothing opens by itself and
   nothing plays a sound.

# Notes

- **Depends on T-0150's core commit** (shared module plan in T-0150 *Notes*). Start in parallel
  on files part 1 does not own: `src/server/dartsCalendar.ts`, `src/lib/darts/ical.ts`,
  `calendarLink.ts`, `tournaments.ts`, `orderOfMerit.ts`, `ranking.ts`, `nights.ts`,
  `src/components/darts/Tournament*.tsx`, `OrderOfMerit.tsx`, `BookRanking.tsx`,
  `DartsWeekCard.tsx`. Then merge `T-0150-darts-501` locally and wire into `DartsPage.tsx`,
  `DartsLine.tsx`, the kick-off's calendar slot, the calendar page and Waiting for you.
- Part 2 (T-0151) owns `look.ts`, `rewards.ts` and the trophy cabinet; the tournament
  auto-on and tournament flights are wired here once both are in (merge `T-0151-darts-board`
  locally for that last step only; the rest does not wait for part 2).
- Darts facts exist on local branch `T-0141-calmer-dashboard` (D-0109, `src/lib/facts.ts`,
  `generalFacts.ts`); merge it before item 10. Christmas (December rule) is on local branch
  `T-0146-christmas` (D-0113).
- The server function follows the guardrails' outside-service rule (fails quietly, named in the
  pull request: Google Calendar's private iCal feed). G-0026 / D-0118: never write a real
  calendar address or token anywhere; tests use a made-up token.
- Existing code: `src/server/openLibrary.ts` (a server function calling outside),
  `src/server/auth.ts`, `WaitingCard.tsx`, `CalendarPage.tsx` / `calendarPage.ts`,
  `wrapup.ts` / `yearStory.ts`, `creatures/` (creature players).

# Design

UX design, 29 November 2026. Fits part 1's slots (T-0150 *Notes*: the kick-off's calendar step,
the Darts tab's **tournaments / Order of Merit / ranking** slot, the settings corner,
`DartsLine`) and part 2's pieces (trophy cabinet, flights, the 🎨 "Darts look" line). Each
piece is a self-contained card, so it works whatever part 1's layout becomes.

**Throughout.** Pastel, lilac leading; few words; text at least 14 px. Cards are `dash-card`
sections with an `h2` and `aria-labelledby`. Nothing opens by itself and nothing asks (D-0013);
text only, no sound; with reduced motion nothing moves. Creature players use the creatures'
style and made-up names ("Pip the Hedgehog", "Moss the Frog"), never real players.

## 1. Her darts calendar

Same block in two places: the kick-off's step **"Your darts calendar"** (with **"Skip for
now"**, which moves on; Monday ticks then do the work) and a **"Darts calendar"** row in the
Darts settings corner.

- **Not linked:**
  - One line: "Put your darts nights in their own Google calendar. The app reads only that one."
  - **"How do I get it?"** (a disclosure; open in the kick-off, closed in settings):
    1. On a computer, open calendar.google.com.
    2. Next to "Other calendars", tap + and "Create new calendar". Call it "Darts".
    3. Add your darts nights to it. Put the tournament in the name, like "Premier League".
    4. Open the Darts calendar's "Settings and sharing".
    5. Under "Integrate calendar", copy "Secret address in iCal format".
    6. Paste it here.
  - A field labelled **"Secret iCal address"** (no autocomplete, no spellcheck, never
    pre-filled) and a **"Link"** button (Enter links too).
  - Wrong address: under the field, "That doesn't look like the secret iCal address" (linked to
    the field for screen readers); nothing is saved; the field keeps what she pasted so she can
    fix it.
- **Linked:** the field is gone; **"Linked ✓"**, then **"Replace"** (shows the empty field
  again, with "Cancel") and **"Remove"**. Muted: "Your link stays private." The address, or any
  part of it, is never shown again: not in the field, a title, a label or an error.
  - "Remove" removes at once and shows "Removed · Undo" for a few seconds (no confirm pop-up).
    Darts days already past stay.
- **Can't reach it:** one small muted line at the top of this task's Darts tab slot: "Couldn't
  reach your darts calendar". Nothing else changes; no error anywhere else.

## 2. Monday ticks (Waiting for you)

- Only in a week (Monday–Sunday) with no calendar days. Shown from Monday as a section inside
  Waiting for you, subtitle **"Darts this week?"**.
- Seven toggle buttons, "Mo Tu We Th Fr Sa Su" with the date under each; a ticked day is lilac
  with ✓. Days before today are shown but can't be changed. A tap saves at once.
- **"No darts this week"** (a link button) answers with nothing ticked.
- The section leaves Waiting for you once she has ticked a day or tapped "No darts this week";
  after that the same seven buttons stay changeable on the Darts tab (a row **"This week"** in
  this task's slot) until Sunday.
- **Keyboard / screen reader:** the days are a group "Darts this week"; each button is
  `aria-pressed`, read as "Thursday 4, ticked".

## 3. Darts day ✓

- **Dashboard line:** on a darts day, **" · Darts day ✓"** after part 1's and part 2's bits.
  The line wraps on a narrow phone; it never cuts a word.
- **Calendar page (month):** a small lilac ✓ in the corner of each darts day's cell (label
  "darts day"). Tournament days get a lilac band along the cell's bottom, with the short name
  on the first day ("Worlds"). Under the month a legend: "✓ darts day · ▬ tournament", shown only
  when the month has one. The year view adds nothing.

## 4. Darts nights

- On a darts day, the Darts tab's scoreboard gets a chip **"Darts night · pages ×2"** (all day,
  since the whole day's pages count double in 501 and tournaments).
- **Room from 18:00 to midnight:** a lilac oche mat with a throw line on the floor before the
  shelf, a lit scoreboard on the wall with her score and The Bookworm's, a soft light on part
  2's wall board. Phone (D-0045): mat and scoreboard only, no extra light.
- **Between legs** (a card at the top of this slot, darts days only): **"Between legs"**, "Read
  10 pages today", a bar "4 / 10". Done: "Night badge earned 🎯". Muted: "Night badges: 7".
  Badges are counted here only (not in the dashboard's badges).

## 5. Tournaments (Darts tab slot, first)

- **Countdown** (no tournament running, from 30 days before): a row **"Worlds start in 12
  days"**, other names singular ("Premier League starts in 3 days"); "… tomorrow" at 1 day. The
  same text is a bit of the dashboard darts line.
- **Knock-out running:** heading the full name and year ("World Championship 2027"); line
  "Last 16 · ends Sat".
  - **Her path** first: one row per match, "Last 32 · You 134 – 98 Pip the Hedgehog ✓", the
    current one "Last 16 · You 40 – 52 Moss the Frog". Her nickname replaces "You" in the
    bracket.
  - **"Whole bracket"** (button): on a computer a sideways bracket Last 32 → Final, scrolling
    inside the card; on a phone one round at a time, chosen with a segmented row "32 · 16 · QF ·
    SF · Final". Her name highlighted lilac.
  - Out: "Out in the last 16. Well played!" Won: "Champion! 🏆", with the caller line; the
    tournament shape goes into the trophy cabinet and the winner's flight into Flights.
- **Premier League running:** heading "Premier League 2027"; a table of 8: "#", player, "W",
  "Pts", her row lilac, fits 360 px. Above it "Next night: Thu · vs Fern the Fox"; under it the
  last night's result. Final night: "Final night · top 4" with semi-finals and final as a small
  bracket.
- **After a window ends:** one line until the next countdown: "Worlds 2027: quarter-final".
- **Darts look:** while a window runs, part 2's 🎨 line reads "On during tournaments".

## 6. Order of Merit (Darts tab slot, second)

- Heading **"Order of Merit"**, big **"#23"** with "of 64", then "86 points · best ever #12".
- A short table: the top 3, "…", 2 above her, her row (lilac), 2 below. **"Show all 64"**
  expands it (and "Show less").
- **"How points work"** (disclosure): "Leg 1 · Match 5 · Tournament round 2, 4, 8 … · Tournament
  win 25".
- In January: "New season. Everyone starts at 0."

## 7. Book ranking (Darts tab slot, third)

- Heading **"Book ranking 2026"**, line "Your top 16 of the year, head to head."
- One match at a time: "Last 16 · match 3 of 8", two covers side by side with their titles, each
  a big button ("Pick <title>"). A tap moves on. **"Back"** undoes the last pick. A small
  overview bracket under it on a computer only.
- Champion: **"Champion: <title> 🏆"** with its cover; **"Play again"** clears this device's
  picks (the champion stays until a new one is crowned). Earlier years: "2025 champion:
  <title>".
- Fewer than 16 finished: the biggest of 8, 4 or 2 that fits; under 2: "Finish 2 books this year
  to start your ranking."

## 8. Year in darts (wrap-up story)

- A page titled **"Darts"** after the reading pages, shown when the kick-off was in or before
  that year: "Legs won 23", "180s 4", "Best checkout 312 pages · <title>", "Trophies 2", "Order
  of Merit #18". Rows that are 0 are left out, except legs won. Same layout, swiping and screen
  reader text as the other pages.

## 9. December and darts facts

- **December:** nothing new to see beyond part 2's rule; with the Christmas look on, the tree,
  wreath and Advent calendar stay all day and the darts look joins at 14:00 on darts days.
- **Fact of the day on a darts day:** a small label **"🎯 Darts fact"** above the fact.
- **All darts facts seen:** label **"Checkout of the day"**, then "121 → T20, 11, Bull" (the
  number big), and under it, small and muted, **"You've seen every darts fact!"**. Darts days
  only; other days show the usual Fact of the day.

## Review

UX review after the build, 29 November 2026. I ran the local app with no `POCKETBASE_URL`, using
demo books kept only in the browser and the dev fake calendar (never a real one; the address I
pasted was made up). I pinned the browser's clock to four moments: 29 Nov, Tue 1 Dec 10:00 (no
link), Thu 3 Dec 20:00 and Thu 17 Dec 19:30 (linked, Worlds running). Widths: 1280, 390 and 360.

**Matches the design**

- **Calendar link (Darts settings):** the line, then "How do I get it?" with the six steps word for
  word, and the field "Secret iCal address" (autocomplete off, spellcheck off, empty) with "Link".
  A wrong address shows "That doesn't look like the secret iCal address" under the field, linked
  to it with `aria-describedby`; the field keeps what she pasted and nothing is saved. A right
  address linked with Enter and became "Linked ✓" with "Replace" and "Remove". No part of the
  address (id or token) is in the page after linking or after a reload. "Replace" shows an empty
  field with "Cancel". "Remove" shows "Removed · Undo", and Undo links again. (The token is in
  this device's local copy of her settings, which `c` requires by D-0117; it is never shown.)
- **Monday card:** "Darts this week?" inside Waiting for you (no pop-up), "Mo 30 … Su 6" with
  dates. Past days are disabled. Space on Thursday turned it lilac with ✓, read as "Thursday 3,
  ticked" (`aria-pressed`), and Tab moves to "Friday 4". "No darts this week" is there. Fits 390.
- **Dashboard line:** "· Worlds start in 12 days" on 29 Nov; "· Darts day ✓" on 17 Dec.
- **Calendar month (December):** ✓ on darts days, a lilac band from "Worlds" on 11 Dec, and the
  legend "✓ darts day · ▬ tournament". November has no marks after linking on the 29th, which is
  right: past days don't change.
- **Darts night:** the "Darts night · pages ×2" chip on Between legs, "Read 10 pages today", the
  bar and "0 / 10", "Night badges: 0".
- **Tournament:** "World Championship 2027", "Last 32 · ends Sat", her path row "Last 32 · You 100
  – 34 Biscuit the Badger", "Whole bracket". The phone has the round picker "32 · 16 · QF · SF ·
  Final" and no sideways scrolling at 390.
- **Order of Merit:** "#64 of 64", "5 points · best ever #64", top 3, "…", the rows above her,
  "Show all 64", "How points work".
- **Book ranking 2026:** "Your top 16 of the year, head to head.", "Last 16 · match 1 of 8". A
  pick with Enter moves to match 2, and "Back" undoes it.
- **Year story:** a "Darts" page after the reading pages: "Legs won 3", "180s 1", "Best checkout
  430 pages · The Fox of Shadow 20", "Order of Merit #64".
- **Darts fact:** on 17 Dec (a darts reading day) the Fact of the day shows "🎯 Darts fact".
- **December:** on 17 Dec at 19:30 the tree, wreath, window and Advent pieces stay, and the darts
  look (flight bookmarks, dartboard medals) is on.
- **Tab order:** "… Garden · Darts · Bookshop". Nothing opened by itself and nothing played a
  sound.

**Must be fixed before the task can pass**

1. **The darts-night room doesn't appear.** On Thu 17 Dec at 19:30, with the dashboard showing
   "Darts day ✓" and Between legs showing the darts-night chip, the room at 1280 has no oche mat,
   no throw line and no lit scoreboard. I checked with the Christmas decorations on and off, and
   zoomed out. The likely cause is that `dartsNight` in `index.tsx` needs `dartsGame.current`,
   which may be empty while the line falls back to the last leg. Please make the pieces show from
   18:00 on a darts day, and check that the mat doesn't hide under the tree.
2. **The Premier League table can't be checked.** The dev fake calendar has only the Worlds, and
   a Premier League window put straight into `t` (Thu 3 Dec, no link) showed no Premier League
   card. Please add a Premier League (darts nights on Thursdays around today) to the dev
   calendar, so that "fits 360 px without sideways scrolling" (Done when 5) and "Next night:
   Thu · vs …" can be seen.
3. **Computer layout: Between legs is in the wrong place.** It lands in the right-hand column next
   to part 2's Around the clock and Shanghai and stretches to their height, with a large empty
   area. The design puts it at the top of this task's slot. Fix: Between legs starts this task's
   cards, full width (`darts-wide`) or at its natural height, followed by the tournament, the
   Order of Merit and the ranking.

**Small, not blocking**

- The calendar legend is muted grey on the lilac page and hard to read, and its ▬ swatch is
  brown-grey instead of the lilac of the band.
- The tournament card's status line and path rows are about 13 px (14 px is the floor).
- On a computer the whole bracket is one tall Last 32 column, with the later round headings
  floating halfway down. Rounds side by side, starting at the top, would read better.
- The year story's "Darts" heading is small and muted next to the other pages' headings.
- Please check that the trophy cabinet still shows next to the case in December. At 1280 the
  spot right of the case shows a cream, lit piece and the tree, and I couldn't make out the
  cabinet.

**Not seen in the browser** (unit tests cover these): "Checkout of the day" with "You've seen every
darts fact!" (all facts must be seen first); knock-out out or champion; the ranking champion; the
look at 10:00 on a December darts day; the "Couldn't reach your darts calendar" line.

**Verdict:** back to the developer for fixes 1–3. Then I check the night room, the Premier League
table at 360 and the 1280 layout again.

**Second look, 29 November 2026 (after the developer's fixes in b705b24):** I used the same local
setup (no `POCKETBASE_URL`, dev fake calendar, clock on Thu 17 Dec 19:30), at 1280, 1800 and
360/390.

- **Night room: fixed.** At 19:30 on the darts day the lit scoreboard hangs above the wall board
  ("Hanna 501 / The Bookworm 245") and the board has its soft light, with the Christmas
  decorations on and off. The oche mat lies on the floor right of the case, mostly behind the
  tree or plant at 1280. On an upright phone the night pieces aren't drawn, like the other room
  pieces (T-0151); that's accepted. (In my first run the pieces only showed after I opened the
  Darts tab. That was my setup: I put the link in fresh that evening, so the day wasn't saved
  until the calendar was read. Once linked, future darts days are already saved.)
- **Premier League: fixed.** "Premier League 2027", "Next night: Thu · vs Pickle the Squirrel", a
  table of 8 with "#, Player, W, Pts" and her row lilac. It fits 360 with no sideways scrolling
  (page and card both 360 wide). The Premier League and the Worlds each get their own card.
- **1280 layout: fixed.** Between legs spans both columns before the Premier League, Worlds,
  Order of Merit and ranking cards.
- **Cabinet in December: fixed.** It stands beside the fireplace in her wood. At 1280 it is mostly
  past the right edge; at 1800 it's whole. Accepted (it's on the Darts tab too).

**Must be fixed before the task can pass**

1. **Between legs has lost its padding** (new, at every width). The heading, chip, bar and lines
   touch the card's edges. The cause: the card's class `darts-legs` is the same as part 1's list
   class `.darts-legs` in `styles.css` (`padding: 0; margin: 0; list-style: none; display:
   grid`), which strips the `dash-card` padding. Fix: give Between legs its own class name, for
   example `darts-between`.
2. **The lit scoreboard runs the opponent's name into its score:** "The Bookworm245". A 12-character
   name reaches the number. Fix: keep a gap before the score, by cutting the name earlier or
   making the text smaller, so a 12-character name never touches it.

**Verdict:** back to the developer for these two small fixes. Then I check the Between legs card
and the scoreboard again.

**Third look, 29 November 2026 (8fc77ca):** both fixes match. On the local app (no `POCKETBASE_URL`, dev
fake calendar, Thu 17 Dec 19:30, 1280), Between legs has its card padding back, with the heading, chip, bar,
"0 / 10" and "Night badges: 0" set in from the edges. The room scoreboard reads "Hanna 501" and
"The Bookworm 245" with a clear gap before each score. **Verdict:** passes UX; on to the tester.

# Test

Tester, 29 November 2026, on local branch `T-0152-darts-calendar` at 83c85ab (a separate
checkout, not the main one). Local only, per Hanna's standing rule: no pull request and no CI
run to read, so every check below ran here. No dev server: the UX designer's three looks covered
the screens, and everything I tried to break could be tested as pure logic. No real calendar
link or token was used anywhere; the made-up token was `fakeTOKEN…`.

**Checks (Done when 1 and 2)**

- Task and affected tests, run three times:
  `pnpm exec vitest run src/lib/darts src/server/dartsCalendar.test.ts src/lib/facts.darts.test.ts src/components/darts src/components/OwnChallenges.sync.test.tsx`
  → `Test Files 19 passed (19)`, `Tests 147 passed (147)` each run, no retries.
- `pnpm test` → `Test Files 271 passed | 2 skipped (273)`, `Tests 3316 passed | 22 skipped (3338)`.
- `pnpm run build` → exit 0 (`src/routeTree.gen.ts` put back afterwards).
- `pnpm exec harness check` → `✓ tasks: 107 tasks, index in step`, `✓ decisions: 103 records,
  index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.
- Protected files: `git diff main...HEAD` touches nothing in `src/lib/shelfMerge.ts`,
  `src/server/shelf.ts`, `deploy/nas/`, `.github/`, `netlify*`, `package.json` or the lockfile;
  `src/lib/library.ts` only gets T-0151's "Darts" sort, not its load, save or sync parts.
- D-0117 budget: `store.test.ts` packs every key at its longest (`c` 100 characters, two years
  of `d`, 16 windows a year in `t`, `b`, `w`, `m`) and stays under 800 bytes.

**What I tried (my own throwaway tests, deleted afterwards)**

Held up:
- The link: empty, a space, 10,000 characters, `http`, a query string, a look-alike host
  (`calendar.google.com.evil.io`), another host in front, `public-` instead of `private-`,
  `full.ics`, an encoded `/..` in the id and a `user@` in front were all refused; spaces and a
  line break around a right address were trimmed. The two saved parts can't steer the fetch:
  `../../x/<token>`, `a@evil.com/<token>`, a third part, `#`, `?`, `%2f`, a number, null and an
  object all give no address, and every address built is on calendar.google.com under
  `/calendar/ical/`.
- The server read (stand-in fetch): a fetch that throws (with the address in its message), a
  302 to another host, a 404, an HTML page, a bad `today`, a body that streams past 2 MB with no
  length (it stops reading before 3 MB), and a false `content-length` of 3 MB all give nothing.
  An event whose name holds the token returns only `{"days":["2026-12-03"],"windows":[]}`:
  neither the token nor the event's name comes back. `console.log/error/warn/info/debug` were
  never called. Signed out returns null before any fetch (read in the code).
- iCal: a UTC event at 23:30 on New Year's Eve counts as 1 January (Amsterdam); 22:30 UTC in
  July counts as the next day (summer time); a `TZID` time keeps its own day; a weekly Premier
  League on Thursdays 4 Feb–27 May with an `EXDATE` and a UTC `UNTIL`, its name folded over two
  lines, gives the 16 Thursdays and one window 4 Feb–27 May; `COUNT` without `BYDAY`, a monthly
  rule read once, a cancelled event, a broken date and a stray line all behave.
- Two tournaments at once (Worlds and a Grand Slam night) give two windows, and `t` round-trips.
- Calendar sync and ticks: a past day is never changed by a later read; the same read twice
  changes nothing; a week of ticks with no calendar days keeps its ticks; the card shows only
  in a week without calendar days.
- Countdown: nothing at 31 days, "Worlds start in 30 days", "… in 12 days", "Worlds start
  tomorrow", nothing once it starts; "Premier League starts in 3 days".
- December rule: on a darts day with Christmas on, no darts look at 13:59 (even with a
  tournament and her switch on), on at 14:00; a December day that isn't a darts day stays
  Christmas; in January a tournament turns it on again. Night room: off at 17:59, on at 23:59,
  off at 00:01 the next day.
- Book ranking: Back (one pick less) returns to the match before; a pick for a book no longer
  in the bracket is ignored; one book gives no champion.
- Shared settings between two views: view A saves a treat rule and a treat, then view B saves
  darts twice from its own copy; both views keep the treat rule, the treat and the newest darts
  settings, and the kept-days tests pass (run twice, 4/4).

**Failed**

1. **A Premier League runs all year.** `t` saves a window's length in one character, so a
   Premier League is saved as "35 days or more" and `decodeWindows` stretches it through every
   later darts day less than 45 days after the one before. With a darts night every week (or a
   tournament every few weeks, as the real calendar has), the window never ends. To see it:
   darts days every Tuesday from 2 Feb 2027, and a calendar answer with the window
   `p 2027-02-04 – 2027-05-27`, read on 1 Jan 2027. `savedWindows(d)` then gives
   `[{"code":"p","start":"2027-02-04","end":"2027-12-14"}]`, `tournamentRunning(d, '2027-10-20')`
   is `true`, and `countdownText` for a Worlds on 10 Dec 2027, asked on 20 Nov 2027, is `null`.
   For her that means the Premier League card in October, the darts look forced on all year
   ("On during tournaments"), the Premier League playing extra nights (and its points in the
   Order of Merit), and the Worlds countdown never showing. Needed: the window's real end must
   survive saving (for example a second length character, or the end of a long window kept in
   `t`, with a D-0117 note), and a test with darts days after the season.
2. **A darts night moved to another week leaves its old day behind.** When the only event of a
   future week is taken out of her calendar, its day stays a darts day: `mergeCalendar` only
   updates weeks that still have a calendar day. To see it: `mergeCalendar({}, {days:
   ['2026-12-10'], windows: []}, '2026-12-01')`, then the same with `days: []` →
   `dartsDays(...).has('2026-12-10')` is `true`. That day then gets "Darts day ✓", pages ×2 and
   the night room, and the Monday card won't show that week because the day looks ticked. The
   file's own comment says "an event taken out clears its day". Needed: from today on, inside
   the range the calendar answers for (60 days ahead), a day the calendar no longer has is
   cleared, while she's linked; plus a test. (If this needs ticks and calendar days told apart,
   that's a question for the architect.)
3. **The Worlds' real name isn't recognised.** An event called "PDC World Darts Championship"
   (the tournament's official name) is not a Worlds event, because the names list has "world
   championship" and "worlds" and neither is in it. In my test the Worlds window started on
   27 Dec (the next event called "worlds") instead of 11 Dec. Small, but it's the first name
   she is likely to type; adding "world darts championship" fits D-0118 §5.

Minor, not blocking: an endless daily rule that started more than about 5½ years ago gives no
days (the 2,000-repeat cap counts from the first one); a moved single repeat (`RECURRENCE-ID`)
keeps the old day as well as the new one; on a day that isn't a darts day, T-0141's line can
still say "You've seen every darts fact!" as for any topic.

**Verdict: sent back** to the developer for 1–3. When they're fixed I re-check those three, their
new tests, the task's tests twice, `pnpm test`, the build and `harness check`.

**Re-check after the send-back, 29 November 2026** (local 1299195 and the decision note e030e81;
no dev server, no real calendar link).

- Fix 1 (long windows): a window over 35 days is now saved with an end piece. My scenario again
  (weekly darts days from 2 Feb 2027, a Premier League 4 Feb–27 May, passed through `cleanDarts`
  and JSON): `savedWindows` gives `[{"code":"p","start":"2027-02-04","end":"2027-05-27"}]`;
  running on 27 May, not on 20 Oct; on 20 Nov 2027 the countdown reads "Worlds start in 20
  days". Also held: a long window across New Year round-trips; 15 short windows plus a long one
  stay within 64 characters and pass `cleanDarts`; the same read twice changes nothing.
- Fix 2 (a removed calendar night): with the last answer as `before`, the only event of a future
  week taken out is cleared; a ticked day in an empty week stays; a past day stays. The gap the
  developer named (another device that never read the old calendar keeps the day until a device
  that did read it reads again, and the bitmap syncs) is acceptable: it is rare, it fixes itself,
  and it never touches past days.
- Fix 3: "PDC World Darts Championship" (11–23 Dec) and "worlds" (27 Dec–3 Jan) now give one
  Worlds window, 11 Dec–3 Jan.
- Seen-all line: on a day that isn't a darts day the darts line is now filtered out (read in
  `DashboardExtras.tsx`; no new test for it, and it was a non-blocking note).
- D-0117 and D-0118 were edited, not replaced. That's allowed here: neither is on `main` yet,
  and both edits say "before merge".
- New tests (`part3.test.ts`: the Premier League's last night with weekly darts days after it;
  a removed night cleared while ticks and past days stay; the Worlds' official names) are in
  the runs below.
- Task and affected tests, twice:
  `pnpm exec vitest run src/lib/darts src/server/dartsCalendar.test.ts src/lib/facts.darts.test.ts src/components/darts src/components/OwnChallenges.sync.test.tsx src/components/OwnChallenges.kept.test.tsx`
  → `Test Files 20 passed (20)`, `Tests 152 passed (152)` both runs, no retries.
- `pnpm test` → `Test Files 271 passed | 2 skipped (273)`, `Tests 3319 passed | 22 skipped (3341)`.
- `pnpm run build` → exit 0 (`src/routeTree.gen.ts` put back).
- `pnpm exec harness check` → `✓ tasks: 107 tasks, index in step`, `✓ decisions: 103 records,
  index complete, 4 overrules valid`, `✓ engineers: 2 listed`, `✓ generated files: current`.

**Verdict: passed** (local). Still for a human: Hanna pastes her own darts calendar link on her
own device and sees her darts days (Done when 4), so the task stays Doing. Per Hanna's standing
rule nothing is pushed: the pull request, its CI run and the merge wait for her say-so, and CI
must then be read green before the pull request is marked ready.

# Log

- 2026-11-29 architect: darts part 3 written (calendar link and server function, Monday ticks, darts days and nights, tournaments from her calendar, countdown, Order of Merit, year in darts, ranking, December rule, darts facts); builds on T-0150's core, wires tournament auto-on with T-0151; Hanna's own link check remains for her; size full.
- 2026-11-29 ux-designer: designed (calendar link block with guide and "Linked ✓", Monday ticks in Waiting for you, darts day ✓ on dashboard and calendar, darts nights, tournaments with countdown, Order of Merit, book ranking, year in darts page, darts facts and checkout of the day).
- 2026-11-29 developer: built locally on branch `T-0152-darts-calendar` (no push, no pull request, per Hanna's standing rule), with T-0150 (core 46ba306 and the built head), T-0141 (darts facts), T-0146 (December rule) and, as the last step, T-0151 (part 2's hooks) merged in. Logic in `src/lib/darts/`: `calendarLink.ts` (only the Google secret iCal form, keeps `<id>/<token>`, rebuilds on calendar.google.com), `ical.ts` (all-day, timed, daily/weekly RRULE with INTERVAL/COUNT/UNTIL/BYDAY, EXDATE), `tournaments.ts` + `players.ts` (windows under 45 days apart, the `t` encoding, a knock-out of 32 and a Premier League of 8 with creature players, the countdown), `orderOfMerit.ts`, `ranking.ts`, `nights.ts` (darts nights, Between legs, night badges, the Monday card rule), `calendarSync.ts` (past days and ended windows never change), `season.ts` (one place for days, 501 with darts nights doubled, tournaments, Order of Merit, year in darts), `tournamentRewards.ts` (part 2's hooks); `facts.ts` takes darts days (a darts fact, then the Checkout of the day). Server function `src/server/dartsCalendar.ts` (Google Calendar's private iCal feed: POST, signed in only, 5 s, 2 MB, no redirects, returns only days and windows, null on any failure, never logs). UI: the calendar block (guide, field, "Linked ✓", Replace, Remove with Undo) in the kick-off's step and in Darts settings; "Darts this week?" in Waiting for you and "This week" on the Darts tab; "· Darts day ✓" and the countdown in the darts line; ✓ and a lilac band with a legend on the calendar month; Between legs with the "Darts night · pages ×2" chip; the darts-night room from 18:00 (oche mat, lit scoreboard, soft light not on a phone); the tournament card (her path, whole bracket with a round picker on a phone, Premier League table); Order of Merit; Book ranking; the Darts page in the year story; "🎯 Darts fact" and the Checkout of the day. Part 2's hooks wired: the darts look on while a window runs ("On during tournaments" under the 🎨 switch), `christmasOn` is now the room's seasonal decorations in the Christmas season, winner flights through `tournamentWins`, a taller cup per won tournament in the cabinet with its trophy card. Merge fixes: Darts added to T-0141's `PageTabs` (Garden · Darts · Bookshop), a `styles.css` rule cut by the T-0146 merge closed, two older tests updated (the Advent block in a saved layout, the tab order), part 1's page test knows the fourth kick-off step and part 3's cards. A local fake calendar for the UX review: in dev, `localStorage['hannas-reading-list:dev-darts-calendar'] = '1'` (Tuesdays and Thursdays, Worlds 11 Dec to 3 Jan), never a real calendar. Checks: the task's tests (`pnpm exec vitest run src/lib/darts src/server/dartsCalendar.test.ts src/lib/facts.darts.test.ts src/components/darts/part3.test.tsx`) 16 files, 131 tests passed; `pnpm test` 270 files passed, 2 skipped; 3309 tests passed, 22 skipped; `pnpm run build` exit 0; `pnpm exec harness check` all ✓. Dev server not run. Notes for the architect: a window's length in `t` is one base-36 character (35 days at most), so a Premier League season is saved as `z` and runs on through her darts days under the same 45-day rule (D-0117 may want a note); the Bookshop button now comes after Darts, not straight after Garden; a darts fact comes with a darts *reading* day (the seen-facts rule), so before she reads on a darts day the card still shows the last fact; the darts-night chip sits on the Between legs card, not on part 1's scoreboard; a year with no finished book has no wrap-up pages, so no Darts page either; "No darts this week" is remembered on the device only (D-0117 has no key for it).
- 2026-11-29 ux-designer: reviewed: changes needed (no darts-night room pieces at 19:30 on a darts day; Premier League table not checkable, as the dev calendar has none; Between legs misplaced on a computer). Everything else matches; see *Review*.
- 2026-11-29 developer: send-back fixed, with T-0151 merged again (df15a9c). (1) The darts-night room: the room's view held a stale copy of her settings (each `useOwnChallenges` read storage only on mount), so the dashboard's newly saved darts days never reached it; the views of one page now tell each other after every save (`OwnChallenges.sync.test.tsx`), and the room's scoreboard comes from `dartsNightRoom` in `nights.ts` (from 18:00 on a darts day; the leg being played, or the one won today), tested at 17:59, 19:30 and the next day. The trophy cabinet now stands beside the fireplace when that is on (it hid inside it, which is what the cream piece right of the case was), and the mat starts clear of the tree. (2) The dev fake calendar has a Premier League of 8 Thursday nights around today; overlapping tournaments get a card each (the Premier League no longer hides the Worlds). Past nights stay off by D-0117 §2 (the calendar never changes days before today), so after a first link the table starts at 0 points with "Next night: Thu · vs …". (3) Between legs spans both columns (`darts-wide`) at its natural height, before the tournament, Order of Merit and ranking. Small ones: the calendar legend is plum on the page with a lilac band swatch; tournament text 0.9 rem; bracket rounds start at the top side by side; a big "Darts" heading in the year story. Checks: affected tests 73 passed; `pnpm test`, `pnpm run build` and `pnpm exec harness check` `pnpm test` 271 files passed, 2 skipped; 3314 tests passed, 22 skipped; `pnpm run build` exit 0; `pnpm exec harness check` all ✓. Dev server not run.
- 2026-11-29 ux-designer: reviewed: changes needed (second look: night room, Premier League at 360, 1280 layout and cabinet fixed; Between legs lost its padding through a class-name clash with part 1's .darts-legs; the scoreboard runs "The Bookworm" into its score).
- 2026-11-29 developer: second-look fixes: the Between legs card's class is now `darts-between` (it clashed with part 1's `.darts-legs` list, which took its padding away), and the lit room scoreboard draws the score first, then fits the name into the room left (26 px down to 18 px, then cut with "…"), so "The Bookworm" keeps a gap before its score. Tests for both in `part3.test.tsx`. Checks: darts component tests 25 passed; `pnpm test` 271 files passed, 2 skipped; 3316 tests passed, 22 skipped; `pnpm run build` exit 0; `pnpm exec harness check` all ✓.
- 2026-11-29 ux-designer: reviewed: matches (third look: Between legs padding back; scoreboard name and score apart).
- 2026-11-29 tester: sent back: a Premier League saved in `t` runs on through every later darts day (all year with weekly darts nights: its card in October, the look forced on, no Worlds countdown); a darts night taken out of the only event of a future week stays a darts day; "PDC World Darts Championship" is not read as the Worlds. Everything else held; see *Test*.
- 2026-11-29 developer: tester's send-back fixed. (1) A window longer than 35 days is now saved as its 4 characters with length `z` plus an **end piece** of 4 more (the same code, the end day of the year, `0`), so a Premier League ends on its real last night (across New Year too); nothing stretches through later darts days any more. It passes `cleanDarts` unchanged and stays inside the 64 characters a year, so the 800-byte budget holds (`store.test.ts` passes). (2) A coming darts day that was in the last calendar answer this device read and is gone from the new one is cleared, also in a week left with no event; a day she ticked was never in an answer and stays, and past days never change. (3) "World Darts Championship" (so "PDC World Darts Championship") is read as the Worlds; "PDC World Championship" already was. Also: "You've seen every darts fact!" shows on darts days only. Tests in `src/lib/darts/part3.test.ts` ("tester send-back": weekly darts nights all year around a Premier League, the Worlds countdown in November, exact lengths up to 330 days, a lone event removed, ticks and past days kept, the official names). For the architect: D-0117's `t` row needs a note for the end piece (8 characters for a long window, still at most 64 a year), and D-0118 §5 for the extra Worlds name. The bitmap still can't tell a ticked day from a calendar one, so another device that never read the old answer keeps a removed day until a later answer replaces its week (a separate "ticked" bitmap would break the 800-byte budget). Checks: affected tests 186 passed; `pnpm test` 271 files passed, 2 skipped; 3319 tests passed, 22 skipped; `pnpm run build` exit 0; `pnpm exec harness check` all ✓.
- 2026-11-29 tester: passed (re-check, local: long windows keep their real end, a removed coming calendar night is cleared, the Worlds' official name is read; task tests twice, pnpm test, build and harness check pass).
- Remaining: Hanna pasting her own darts calendar link on her own device and seeing her darts days (Done when 4); pushing, the pull request and its CI run wait for her say-so.
- 2026-12-09 lead: went live in the combined squash #302 on 1 Dec 2026; in daily use on the live site since; closed in the to-do tidy-up Hanna asked for on 9 Dec 2026. Done.
