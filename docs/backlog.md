# Backlog: agreed with Hanna, waiting to be started

This is the queue of work Hanna agreed in feature chats, most of it on 22 November 2026,
that has **not been started yet**. On 23 November 2026 she asked the team to stop once the
book creatures are finished (T-0031 shop, T-0032 creatures come alive, T-0033 creature on
the shelf). On 23 November 2026 she asked for the next two items as well, the book panel
tabs and tropes & characters, which became T-0047 and T-0048. Later that day she asked for
the three shelf-and-room items — bookcases & filters, book poses and the cosy room extras —
which became **T-0051, T-0052 and T-0053**, built together on one branch because all three
are the 3D shelf and its room. The rest of the queue stays **paused until Hanna says to
continue.**

How to use it:

- Work through the items **in the order below**, one at a time.
- When an item is picked up, the architect turns it into a task file in `docs/tasks/`
  (with its size, *Done when* check and decisions), then removes the item from this list
  in the same pull request. An item marked "several tasks" may become more than one file.
- The briefs below are what Hanna agreed, including the team defaults she approved. Where
  a brief says "the architect decides", that choice was left to the team.
- Already done or in progress, so not listed: the book creatures, the world map, the
  badges, the hardcovers on phones, the header, the listening hours, the Arrange bar, the
  shelf polish, the country spellings, the book panel tabs (T-0047), tropes &
  characters (T-0048), the reading garden (T-0060 … T-0065, agreed 23 November 2026 and never
  part of this queue), the bookcases & filters, book poses and cosy room extras
  (T-0051, T-0052, T-0053), all of better adding — covers & series (T-0070), batch scan
  (T-0071) and the wishlist (T-0072) — the Stats tab with year compare and the year wrap-up
  story (T-0080 and T-0081, taken off this queue on 23 November 2026 and built together on one
  branch, because the wrap-up's entry point sits on the Stats page), and the better challenges
  (T-0090 … T-0093, taken off this queue on 23 November 2026 and built together on one branch,
  because all four are the Challenges page).

## The queue

Everything Hanna agreed on 22 November 2026 has been taken off it and built. On
28 November 2026 she agreed the ideas below in a feature chat ("reasons to read every day
and finish books and series"), and later that day a second round of them. The first, a
reminder that talks about her books, became **T-0133**. The next three — next in the series,
the rescued-book shop bonus and the finishing party — became **T-0134** on 28 November 2026,
built together because they all happen at the moment a book is finished (D-0102). None of the
rest needs Sander as far as the team can tell: everything is worked out from her books, like
the shop and the eggs (for the treats, see the note under item 5). If one turns out to need a
change in `deploy/nas/` or to how the shelf is saved, tell Hanna before building it.

**Sleep reads never count** for any of these (Hanna, 28 November 2026, said twice): not
for the rescued-book bonus, not as the "newest book", not for series eggs, not for the
finishing party, the week's look-back or the treats.

**Suggested grouping, to save build minutes** (one task and one pull request per group,
pushed once when done; a group may still become more than one task file):

- **(a) Finishing a book** — next in the series, rescued-book bonus, finishing party: **T-0134**.
- **(b) The garden path** — item 1.
- **(c) Bookshop orders and series eggs** — items 2 and 3, and the series egg hatching in the
  finishing party once eggs exist.
- **(d) Your week and welcome back** — items 4 and 6: both are what the dashboard says about
  her recent days.
- **(e) Shelf nudges** — item 7.
- **(f) Real-life treats** — item 5.

1. **Stepping-stone path in the garden.** One stone per reading day, in the colour of the
   book read, winding through that year's garden; one path per year, old years keep theirs.
   A missed day is grass, nothing wilts. Gold stone on a day a book was finished (tap shows
   the book), a lantern on the day a series was finished, a bench for every 7 days in a row.
   On the flat phone garden and the 3D computer garden. The finishing party (T-0134) then
   names the gold stone in its line of what a finish earned.
2. **Customer orders in the bookshop.** One order at a time, for a book she's reading or
   the next in a series, only one she can realistically finish within a week at her pace
   (`finishEstimate`). Her shelf pet brings the order note and cheers when it's filled.
   Soft deadline: a bigger tip within a week; after that the customer still waits and tips
   normally. A new customer comes the day after an order is filled. The finishing party
   names an order filled.
3. **Series eggs.** Starting book 1 of a series (2+ books) **from now on** gives a special
   egg (series she's already in don't get one). It wobbles more with each book finished and
   hatches when every book of the series that is out has been read; the creature matches
   the series' genre. Every series finished after that gives all her series creatures a
   small growth step. The egg hatches inside the bigger party for the last book of a series
   (T-0134), and its wobble is named in the party's line.
4. **Your week.** On Sunday the dashboard shows a look-back on her week: the week's stones
   (once the garden path exists), pages, books finished, and what the creatures and the shop
   did. It ends with **one** small, quiet goal for next week, based on that week (no penalty
   if she misses it, and no separate page). A **Share my week** button makes a picture, like
   the year wrap-up's share image (`src/lib/shareImage.ts`).
5. **Real-life treats.** A "Treat yourself" part:
   - Every **N** finished books (Hanna sets N; sleep reads and re-reads don't count) unlocks a
     book from her wishlist to buy.
   - Her own treats, in her own words ("spa day"), attached to finishing a series (any, or a
     specific one), a streak length, a specific book, a challenge or the year goal.
   - Saved **as part of her own challenges** (`src/lib/ownChallenges.ts`).

   *Does this need Sander? The team checked on 28 November 2026: no, as long as it is built
   like D-0066, D-0094 and D-0099.* Her own challenges are saved by the server through
   `cleanChallenges` in `src/lib/ownChallenges.ts`, which keeps only the fields it knows. A
   treat therefore needs new optional fields read there, the way "a book a month" and "until
   I reach the goal" were added without Sander. `src/server/shelf.ts`, `shelfMerge.ts` and the
   server at Sander's home don't change, and challenges are saved separately from the shelf, so
   her books are not at risk. Watch-outs for the task: every new field optional and left out
   by default (an old challenge stays byte-for-byte the same), a test that a challenge saved
   before treats survives `cleanChallenges` unchanged, and treats count towards
   `MAX_CHALLENGES` if each is its own entry. If the design ever needs `src/server/shelf.ts`
   or a new place on the server to keep treats, it becomes a `needs-sander` draft and Hanna is
   told before building.
6. **Welcome back.** After one missed day her shelf pet waves with a short "nice to see you".
   After 3 or more days: a full, warm welcome, with no guilt and no broken-streak talk, that
   suggests the easiest way back (the book nearest its end, or a short one).
7. **Shelf nudges**, each with its own on/off switch:
   - a glow on books being read, stronger nearer the end;
   - series gaps: the unread books of a series she is reading are slightly see-through;
   - a "currently reading" spot in the room; where it goes is proposed by the UX designer, and
     Hanna sees it before it is built.
8. **Darts** 🎯 (Hanna is a big darts fan). To be built after the items above, in the three PRs below. Hanna may add more darts ideas later; fold them in when she does. Nothing needs Sander as far as the team can tell; nickname, flights and opponent name would be saved with her own challenges (like the treats), checked first. Sleep reads never count. Suggested three PRs: (1) 501 + the show + Darts page; (2) dartboard + wall board + trophy cabinet + flights shop + around the clock + Shanghai; (3) tournaments + darts nights + creature players.
   - 501 challenge: pages read (Storytel pages by the app's estimate) count down from 501; at or below 0 the leg is won on the day she finishes a book (no bust). 3 legs = set, 3 sets = match (~4,500 pages), then a trophy and a new match. Opponent "The Bookworm" (renamable; a worm creature) reads at her usual pace.
   - Dartboard challenge: 20 numbers = reading goals with single/double/treble as easy/harder/hardest versions (e.g. 1/2/3 books from her pile), bull 25/50 = big goals (e.g. finishing a series); darts scoring, aim for highest score; one board per year; ready-made goals, swappable like bingo.
   - Book room: wall dartboard mirrors the dartboard challenge (tap opens it); trophy cabinet next to it, a shape per tournament, tap for details. Also a Darts page: scoreboard, bracket/table, trophies, stats.
   - The show: caller TEXT ONLY, never sound ("Game shot, and the leg, to <nickname>!"); her own nickname; a walk-on screen once per new leg (tap skips); her own flights.
   - Big moments: 180 = triple her usual daily pages in a day (with "Ton!" 100 / "Ton-forty!" 140 relative steps); nine-darter = leg won within 9 days reading every day; 170 big fish = checkout with a 170+ page book; bullseye finish = winning a leg the day she finishes a series; whitewash = set won 3–0.
   - Tournaments on the real darts calendar, dates built into the app (updated yearly, may be days off): Worlds (mid-Dec–early Jan), Premier League (Thursdays Feb–May, one match a week + league table), UK Open, World Matchplay, Grand Prix, Grand Slam etc. as knock-out brackets of made-up (creature) players reading a bit faster each round. Pages count for every game at once.
   - **Change (Hanna, 28 Nov 2026): no built-in darts dates for darts nights.** Every Monday the app asks her "Darts this week?" (a card in Waiting for you, not a pop-up, D-0013) with the seven days to tick; the ticked days are this week's darts nights and show a ✓ (on the dashboard and the calendar). She can change the ticks during the week. These ticks replace the built-in calendar for darts nights. Saved with her other small settings (D-0107 extras; one character per day like the practice ticks). Open question for Hanna: do the tournaments (and the countdown, and the darts look turning on automatically) also follow her ticks instead of built-in dates?
   - Darts nights (the days she ticked): pages count double in 501/tournament games; darts-night room look (oche mat, lit scoreboard); "between legs" mini goal of 10 pages, a small badge per night.
   - Flights & barrels: common ones bought with bookshop coins (darts corner in the shop); special ones only from big moments (180 flight, nine-darter gold barrel, tournament winner flights).
   - Creatures: the crowd (180 signs, cheering, one in a shirt with her nickname during tournaments) and the opponents.
   - Around the clock: each finished book moves one number 1→20→bull; 400+ pages = double (2 numbers); bull = a series book.
   - Shanghai (daily): single = a third of her usual day, double = usual day, treble = twice her usual day; reaching treble = Shanghai. Day number is for show.
   - Checkout on the bookmark: when a book she's reading has 170 pages or fewer left, its paperclip bookmark shows the darts checkout for that number (e.g. 170 "T20 T20 Bull", 32 "D16"); no checkout shown for numbers that have none (e.g. 169, 168, 166, 165, 163, 162, 159). Goes with PR (1).
   - Order of Merit: a year-long ranking where she climbs past made-up (creature) players by winning legs, matches and tournaments; resets each year; shows her best-ever position. Goes with PR (3).
   - Darts facts: darts trivia (records, famous finishes, rules; no real players' names) mixed into the existing daily facts on the dashboard (src/lib/facts.ts / generalFacts.ts; a fact never comes round twice). Goes with PR (1).
   - 3-dart average: her pages per reading day shown like a TV "three-dart average", plus best leg average and season average, on the Darts page. PR (1).
   - Doubles practice: when a book she's reading is close to the end (her "double", e.g. ≤ 170 pages left, matching the bookmark checkout), a "practice doubles" goal: finish it within 3 days for a small bonus (coins); missing just means trying again, no penalty. PR (2).
   - Year in darts: an extra darts page in the year wrap-up story (src/lib/wrapup.ts / yearStory.ts): legs won, 180s, best checkout, trophies, Order of Merit position. PR (3).
   - Trophies in the book nooks: part of the darts look (below; it replaces a separate off-by-default switch), showing her darts trophies and medals in the places of the shelf's book nooks, one per nook on a little stand with its name, keeping the group's sign above; nook spots beyond the number of trophies show a small dartboard. PR (2) (with the trophy cabinet).
   - Flight bookmarks: on books she's reading, the paperclip bookmark becomes a little dart flight in her own flight design, poking up out of the pages at her current page.
   - Dartboard medals: the medal at the bottom of a finished book's spine becomes a tiny dartboard: outer ring = read once, inner ring = twice, bullseye = three times or more.
   - Arrange by darts: a new "Arrange by" option grouping the shelf by how each book did in her darts games (e.g. checkout books that won a leg, 180-day books, tournament books, bull/series finishers, not in a game yet); the architect decides the exact groups.
   - The "darts look" (flight bookmarks + dartboard medals + trophies in the book nooks): turns on AUTOMATICALLY while a darts tournament from the built-in calendar is running; outside tournaments ONE switch turns the whole darts look on or off. (This replaces the separate off-by-default switch for trophies in the nooks.) PR (2), with the tournament auto-on wired up in PR (3).
   - Darts block on the Today dashboard: a small TV-style scoreboard with her 501 score left, The Bookworm's score and today's Shanghai number. PR (1) (Shanghai number from PR (2)).
   - Tournament countdown: "Worlds start in 12 days" on the dashboard, and the darts events marked on the calendar page, so she can have books ready. PR (3).
   - Lucky dart of the day: each day one dart is thrown at her want-to-read pile; where it lands is a suggestion of what to read next (read-next rules: never book 3 before book 2, never a sleep read). PR (1).
   - Not doing: sound, real players' names, bust rule, dates fetched from a website, playing against Sander or friends.
9. **Challenges, badges, map, series, dashboard, facts, look and feel** (Hanna, grill of
   29 November 2026; nothing needs Sander as far as the team can tell). Probably several tasks:
   - **A–Z:** 26 letter tiles, each filled one showing the mini cover of its book; open letters
     suggest a pile book with that letter; all 26 → a badge, a fresh round, finished alphabets kept.
   - **Bingo:** a full card → confetti + badge, then a new card by itself with slightly harder
     squares; finished cards in an album (which book filled each square).
   - **Monthly challenge:** a theme per month that follows the season (the separate seasonal
     challenge is folded in and removed), a ring on the dashboard, a stamp in a "year of months"
     card, 12 stamps → badge. She can always make the month's challenge herself instead; that
     earns the stamp too.
   - **World challenge** moves onto the world map: countries read light up in pastel, a badge per
     new continent.
   - **Own challenges:** ready-made ideas to pick from (editable), "repeat every year", and she
     picks the badge picture and colour.
   - **Badges:** bronze/silver/gold levels on many badges; an "Almost there" list (3 closest,
     with what's left); more secret badges; a pop-up with confetti when one is earned (bigger
     for silver and gold). Not wanted: a 3D trophy cabinet for reading badges.
   - **World map:** pins for books on her pile; "14 countries · 4 continents" with a badge every
     10 countries. Not wanted: tap a country for its books; the dog's route on this map.
   - **Series page:** the next book to read with an "add to pile" button, "3 of 7" progress,
     a badge and a "Completed" shelf for finished series. Not wanted: new-release alerts.
   - **Dashboard:** a morning view (today's plan, fact of the day, checkout puzzle) and an
     evening view (read today, streak, "read a bit more?") switching at 17:00; at the top: current
     book, streak + Your week, challenge rings. Not wanted: dragging/hiding blocks.
   - **Facts of the day:** about her reading, her books/authors (Open Library, fails quietly),
     book-world trivia and darts; one a day, tap for another.
   - **Look and feel:** a theme picker (Pastel lilac, Cosy wood, Library green, Seasonal) and a
     font choice (bookish serif, round, clean, handwritten for titles only; free fonts). Text
     stays readable in light and night mode; never recolour book spines (D-0027). Not wanted:
     night mode by time, a text-size setting.

Not doing (she decided): a "previously on…" recap of a series, a warning when starting a
new book, extra reminder times, a series display table in the shop, a "finish this series"
challenge.

## Small follow-ups found by the team

Small fixes the testers and UX reviews found. Each can be a small task; pick them up when
the queue continues.

- **F13 (from T-0030, eggs and album; a known edge case):** two devices offline with
  different books, both hatching eggs, can reorder the hatches, so a named pet may go back
  to "waiting" (Keep restores it; nothing is lost). The full cure would be storing the hatch
  result, which D-0033 forbids. The architect may look at this again once Sander's #239
  events are live.
- **F14 (from Hanna, 2026-11-23, her phone):** in the creatures' den the cushion the creature
  sits on swallows its feet: the cushion's top is higher than the creature's seat, so the feet
  (and the bottom of the body) sink into it. Seat the creature on top of the cushion (raise it
  by the cushion's height at that spot, per growth stage) or lower and flatten the cushion,
  for every species and stage, in the den, the hatch view and the dashboard block's picture.

## Waiting for Sander

- **#165, a reading reminder at 20:00 on days without reading:** a draft pull request
  labelled `needs-sander`. Hanna asked for it (#163) and said Sander agreed on
  19 November 2026 to look at it. Only Sander can make the notification keys and put them on
  Netlify, check the changes to the server at his home (a new collection) and the scheduled
  function, and merge it. The team does not merge it or mark it ready.

## Agreed with Hanna, 28–30 November 2026

Everything Hanna asked for and decided between 28 and 30 November 2026 (darts, her dog and walks, music, the cosy room, celebrations, counting, challenges, badges, dashboard, the look of the books, the darts rules) is written down in [handover-2026-11-29.md](handover-2026-11-29.md), with what is built and what is still open. What went live on 1 December 2026 is listed at the top of that file.
