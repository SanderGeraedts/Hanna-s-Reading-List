---
id: T-0170
title: "Darts predictions: a bracket tab around big real tournaments, picks for her and up to three others"
description: "A 🔮 bracket tab from 7 days before to 3 days after a ticked tournament: the real draw, picks round by round for her and up to 3 people, real results, points + right picks, last-16 archive for 2 years, a trophy when she wins."
status: Done
size: full
depends_on: []
decisions: [D-0107, D-0117, D-0118, D-0136, G-0019]
raised_on: 2026-12-06
done_on: 2026-12-09
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/342", "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/347"]
---

# Goal

Hanna (6 Dec 2026, feature-chat) wants to play a prediction game around the big **real** PDC
tournaments: fill in the real draw, pick winners for herself and for up to three other people
(she types their picks in herself), enter the real results, and see who guessed best.

Everything below was decided with her, question by question.

## When the tab shows

- Only for tournaments she **ticks** in Darts settings ("Prediction brackets": a tick per
  knock-out tournament in `TOURNAMENTS`, so **not** the Premier League, `format: 'pl'`). None
  ticked by default.
- A ticked tournament's window from her darts calendar (`decodeWindows(darts.t, …)`, the same
  windows the darts tournaments use) shows the tab from **7 days before its start** until
  **3 days after its end**.
- **Start a bracket by hand** (Darts settings): choose a knock-out tournament and its first day,
  for a tournament missing from the calendar (or when the calendar can't be reached). It then
  behaves like a calendar window: tab from 7 days before the chosen day until 3 days after the
  final's result is entered, or at most 45 days after the start.
- The tab: its own page (`view: 'bracket'`, icon 🔮, label e.g. "Worlds bracket"), shown
  **in addition to** her five tabs (not counted in MAX_TABS, not in Pick my tabs) and in the
  phone's bottom bar the same way, only while a window is on. Outside a window `?view=bracket`
  falls back to the dashboard.
- **Dashboard line** while the tab shows, e.g. "🔮 Worlds: 12 picks to fill in · you lead 41–37"
  (or "starts in 5 days · fill in the draw"), tapping it opens the tab. A dashboard block or a
  line in an existing darts block, whichever fits the dashboard's pattern; a block must be
  hideable like the others.

## The bracket

- **Always the full draw.** Standard size per tournament, changeable when she sets it up
  (8, 16, 32, 64, 128): Worlds 128, Players Championship Finals 64, UK Open 128, Matchplay 32,
  Grand Prix 32, European Championship 32, World Masters 32, **Grand Slam 16** (its groups come
  first; the bracket starts at the last 16), **World Cup 32** of **team names** ("England").
- Names typed in **draw order**: slot 1 meets slot 2, 3 meets 4, and so on. While typing,
  **suggestions only from names she typed before** (the current draw and every kept bracket);
  no built-in list of players (her choice).
- **Picks round by round** between the players who really got through: a match can be picked
  once both its players are known (round 1 from the draw, later rounds from the real results).
  A pick **locks** when that match's real result is entered. A real result can be **undone**
  (a wrong tap); undoing it unlocks the picks and clears later results that depended on it.
- **People**: her (her darts nickname, `nickOf`) plus **up to three** people with a name she
  types per tournament. On each match card a switch says whose picks she's entering.
- **Score**, per person, both shown: **points** 1, 2, 4, 8 … doubling per round (round 1 = 1,
  the final the most), and **right picks** "71 of 127" (right ÷ matches with a real result).
  Ties: more right picks wins; still equal: a shared win.

## Looks

- Round buttons (R1 … Final, named "Last 16", "Quarter-finals", "Semi-finals", "Final" for the
  last four). Each round: match cards with two names; tap your pick (per selected person); a
  separate "Winner" control for the real result. Readable on a phone (390 px) without sideways
  scrolling of the page.
- **From the last 16 on, a small tree drawing** of those rounds too (may scroll sideways inside
  its own box on a phone).
- A score table at the top (people, points, right picks, leader).
- Empty state: before the draw is filled in, the setup (size, names, people) is the page.

## Afterwards and keeping

- When the window has passed (the tab gone), the bracket is **archived**: the full draw is
  cleared; kept are the **last-16 part** (16 names, every person's picks and the results for
  those 15 matches) and the **score line** (per person: name, points, right, decided).
- Kept brackets stay **in full for 2 years** (by the tournament's start); older ones keep only
  the score line, forever.
- A **"Past brackets"** card on the Darts page lists them (score line; tap to see the kept
  last-16 tree).
- **Trophy**: when she wins (or shares the win), a trophy with the tournament name and year
  in her darts room's trophy cabinet / the Trophies album, as the existing tournament trophies
  are (read `src/lib/darts/part2.ts` `CabinetTrophy`, `TrophyCard.tsx`). Nothing when someone
  else wins.

## Where it is saved (D-0136)

The extras entry (D-0107, 5 kB inside the 20 kB `challenges` field) is full (Q-004): nothing
of this goes in it, also not the ticks.

1. **On this device** (localStorage, one key), always. This is what makes it work right away.
2. **On the server at Sander's home**, in a new `games` JSON field on `libraries`
   (Q-004 option 1, which Sander agreed to on issue #335), under its key `predict`, once that
   field exists: read with `fields=id,games`; a server without the field leaves it out of the
   answer → `kept: false` → the device keeps its own (the favourites pattern,
   `src/server/favouritesStore.ts`). A save PATCHes only `games`, keeping its other keys.
   Each saved value carries `at` (ms); on load the newer of device and server wins, and a newer
   device copy is sent up.
3. The migration (`deploy/nas/pb_migrations/<ts>_games.js`, JSONField `games`, maxSize 64 kB,
   add-only, idempotent like the favourites one) goes in a **separate draft PR** labelled
   `needs-sander` + `waits-for-engineer`. Moving the other game keys there is a later task.

Budget: the `predict` value stays under **24 kB** worst case (a 128 draw at 30-character names,
4 people, plus 2 years of archives); a test proves it, and the cleaner trims the oldest full
archives to score lines first.

# Done when

- `pnpm test` and `pnpm run build` pass; new logic in `src/lib/darts/predict*.ts` has tests:
  match/round maths, picks only between known players, lock on result, undo cascading, scoring
  (points + right, ties), window/visibility (calendar and by hand, 7 before / 3 after, ticks,
  never the Premier League), archiving (last 16, score lines after 2 years), the cleaner
  (bad input, caps, worst-case size), device/server merge by `at`.
- Hanna tries it on her computer with the dev darts calendar (Worlds from 11 December) and
  says it's right.

# Notes

- Darts code: `src/lib/darts/tournaments.ts` (TOURNAMENTS, windows), `src/components/darts/*`,
  `useDarts.ts`, `useDartsCalendar.ts` (dev calendar: `localStorage['hannas-reading-list:dev-darts-calendar']='1'`).
- Tabs: `src/lib/pageTabs.ts`, `src/components/PageTabs.tsx`, `src/routes/index.tsx` (`View`,
  `validateSearch`, the page switch).
- Never the production server (G-0019): local tries use plain `pnpm run dev`.

# Design

Written into Goal from the conversation with Hanna; the developer keeps to the app's existing
card styles (`dash-card`, darts cards) and checks colour contrast with the existing tests.

# Test

# Log

- 2026-12-06 architect: grilled with Hanna (feature-chat, ~14 questions); storage moved to a
  `games` field with a device fallback (D-0136) after the extras turned out full.
- 2026-12-06 developer: built the 🔮 bracket tab (`src/lib/darts/predict.ts` with
  `predict.test.ts`; `src/components/darts/predict/`: page, tree, dashboard line in Reading today,
  Past brackets card, Prediction brackets in Darts settings; extra tab in `PageTabs.tsx`; a cup in
  the trophy cabinet; `src/server/games.ts` + `gamesStore.ts` for `games.predict`, device-only
  while the server lacks the field), and `?bracket=demo` / `?bracket=off` on the dev server. Chosen
  here: a trophy needs at least one other person (winning alone is no win); the person switch on
  each card changes whose picks every card shows. `pnpm test`: 503 files passed, 2 skipped
  (6157 tests passed, 22 skipped); `pnpm run build`: built; `harness check`: passes after
  `tasks-index`. The migration is on its own branch `games-field` for the separate PR.
  Remaining: Hanna tries it locally with the dev darts calendar and says it's right.
- 2026-12-06 developer (session, after Hanna tried it locally): her changes, each tried by her in
  the local app: 🔮 instead of 🏹; a darts-on-TV look (board green, red, gold) with snow and fairy
  lights for the Worlds; one sticky bar (Picks / 🏁 Results, "Picking for"); coloured initials per
  person with ✓/✗; results on their own page; played matches at the bottom; right picks only (no
  points; most right picks leads and wins); score table with the leader on top and Latest results
  beside it; match days on the draw page that close picks at midnight before the day; in-app
  reminders (red dot on the tab, dashboard line) for yesterday's winners and tomorrow's picks;
  Today's games on the page and as a dashboard block on match days; picking and results in the
  tree too; the big tree from the last 32 with four folding quarter trees before it (draws over
  32); flags per name (drawn SVGs for 39 countries, covering the 2026/27 Worlds field; her
  remembered pick first), seeds she types plus the PDC top 32 by itself (`src/lib/darts/top32.ts`,
  updated when she asks, no scheduled helper), a scrollable Top 32 beside Today's games; short
  names on cards and trees; equal-width cards. `vitest --exclude ".claude/**"`: 503 files passed,
  2 skipped (6167 tests passed, 22 skipped); `pnpm run build`: built. Hanna said push.
- Remaining: the `games` field (PR #341) for Sander to merge; until then the brackets stay on
  the device they are filled in on.
- 2026-12-06 developer: merged as #342 (squash 94ed20e); the `games` field (#341) was merged by
  Sander the same evening, so the brackets now also save on the server. This docs-only PR deploys #342.
- 2026-12-09 lead: Sander merged the games field (#341); the brackets went live in #342 and the official draw in #347. Hanna confirmed on 9 Dec that her bracket page works, with Claude's column. Done.
