---
id: T-0174
title: "Set next year's goals in four friendly steps on 1 January"
description: "From 1 January a 'Set your 2027 goals' card in Waiting for you walks through books, pages, monthly and pile goals, each with last year's result, Cosy / Same / Stretch buttons, typing her own number and Skip."
status: Done
size: full
depends_on: []
decisions: [D-0107]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Goal

Hanna (feature-chat, 9 December 2026) wants a fresh start on New Year: setting her goals for the
new year. The existing New Year bits (confetti, oliebollen, fireworks, the year line) stay.

# Decided with Hanna

- In **Waiting for you** from 1 January; it stays until she finishes or skips it (fine to open the
  app on the 3rd). Every year, not just 2027.
- **Four steps, one card:** books for the year → pages for the year → monthly goal → pile goal
  (the goals of `src/lib/moreGoals.ts` + the yearly book goal).
- Each step: last year's result ("2026: 42 of 50 books"), three buttons **Cosy** (a bit less),
  **Same**, **Stretch** (a bit more), a box to type her own number, and **Skip** (keeps the goal).
- Defaults picked: kind wording for a missed goal ("42 books, so close!"); sleep reads keep
  counting ½ in the book goal; last year's goals and results stay in the year compare on Stats.

# Not doing

First-book ribbon, words for the year, a clean slate for the games. No change on the server.

# Done when

Tests for the step suggestions and the "done/skipped for this year" mark pass with `pnpm test` and
`pnpm run build`; Hanna tries it locally with a faked 1 January and says it's right.

# Log

- 2026-12-09 lead: grilled with Hanna (feature-chat). Build after T-0173, before New Year.
- 2026-12-09 lead: built directly (branch games-fixes-2026-12-09): src/lib/freshStart.ts (+ test), FreshStartCard in Waiting for you from 1 January to 31 March at the latest, done mark `fs` in her more-goals (extras `goals`, a few bytes), books goal saved like the Challenges page's. Try it: `?preview=fresh-start` (2 January 2027; off with `?preview=off`). Targeted tests 7 passed; `tsc --noEmit` clean. Remaining: Hanna's local check.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
