---
id: T-0192
title: "Give the Someday bookcase order choices, a Tidy Someday session, a Let go cloud, Dream of the week and a growing dream sky"
description: "Someday round 2: six order choices; a 10-book Keep / Let go / To my pile session; let-go books kept in a searchable ☁️ cloud; a random weekly dream book (one swap) with a 'dream came true' moment; a night sky of gold (dream started) and silver (Someday finished) stars; a count line and a dashboard dream line."
status: Done
size: full
depends_on: [T-0186]
decisions: [D-0133, D-0138]
raised_on: 2026-12-10
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/352"]
---

# Decided with Hanna (feature-chat, 10 December 2026)

Builds on the Someday shelf (src/lib/someday.ts, src/components/Someday.tsx, D-0133/D-0138, the
cloud-themed Someday bookcase from T-0186). Nothing new on `Book` (existing `someday.letGo` and
`pileFrom`/`someday` patches); device-only marks are fine.

- **Order**: the pile's four orders (src/lib/pileOrder.ts: shortest, longest, waiting longest,
  series) plus **By author** and **Newest saved**; remembered per device, separate from the pile's.
- **☁️ Tidy Someday** button: one cover at a time, **10 a session**, **Keep / Let go / To my pile**
  (To my pile asks the swap question when full, PileSwap from T-0186). Stop any time; it resumes
  where she left off (device).
- **Let go cloud**: let-go books are hidden from Someday but **kept forever**. A small **☁️ with a
  count** at the top corner of the Someday bookcase opens it. Inside: a **compact list** (small
  cover, title, author), newest let-go first, **10 at a time + "show more"**, a **search box**.
  Each line: **Back to Someday** or **To my pile** (swap question if full). Nothing is ever
  deleted.
- **Dream of the week**: every Monday a **random** Someday book (never let-go, never a sleep read;
  same on every device) floats and sparkles on the bookcase with a "This week's dream" card. **One
  swap a week** ("Dream of another"; device-only is fine). If she **starts reading** the dream book
  that week: a short **"A dream came true ✨"** moment (the book drifts up, the star lands; reduced
  motion: a note) and a **gold star**.
- **Dream sky**: **one growing night sky** above the Someday bookcase (flat drawing, not 3D),
  stars joined by thin lines as they come. **Gold** = a dream book started in its week; **silver**
  = any other Someday book finished (from 2026-12-10 on). Tap a star: title + when the dream came
  true; second tap opens the book card (like the Aquarium). Worked out from her books.
- **Count line** on the bookcase: "48 dreams on Someday · 6 came true this year".
- **Dashboard**: one line "☁️ This week's dream: <title>" in the pile block; tap → the Someday
  bookcase.
- Unchanged: the Someday tournament, the Storytel "Still want it?" after 14 days.

# Done when

Tests for the order choices, the Tidy session (keep/let go/to pile, resume), the cloud (hidden from
Someday, search, back to Someday / to pile), the weekly dream (stable, random, one swap, gold star
when started that week), silver stars and the count line pass; full vitest, build and `harness
check` pass; it works on demo data.

# Test

- 2026-12-10 developer: `pnpm exec vitest run --exclude ".claude/**" src/lib/somedayDreams.test.ts src/components/SomedayDreams.test.tsx`
  → Test Files 2 passed, Tests 34 passed (order choices and device memory; the cloud: hidden from
  the Someday bookcase, newest first, search, Back to Someday, To my pile; Tidy: 10 a session,
  keep / let go / to pile, resume, new round; the dream: weeks from Monday, stable in any order,
  random over weeks, never let-go / sleep / wish / pile, one swap, stays put once started, gold
  star when started that week, none when swapped away or started later; silver stars; the count
  line; the dream sky's two taps; the dashboard line).
- Affected: PileCard, someday, shelfFilter, pileOrder, styles → 7 files, 141 tests passed.
- Full: `pnpm exec vitest run --exclude ".claude/**"` → Test Files 540 passed | 2 skipped (542),
  Tests 6581 passed | 22 skipped (6603). `pnpm exec tsc --noEmit -p .` → no output (clean).
  `pnpm run build` → built (routeTree.gen.ts unchanged).
- Demo data (`?demo=1`, Someday bookcase, desktop 1280 and phone 390 screenshots): the corner shows
  "☁️ 0 · ☁️ Tidy Someday", the sky with one silver star, "40 dreams on Someday · 1 came true this
  year" and This week's dream (A Garden Salt) with Dream of another.

# Log

- 2026-12-10 lead: grilled with Hanna (feature-chat, many rounds), she approved the plan and said
  to push it together with the rest once everything is finished.
- 2026-12-10 developer: built on the local branch (commits only, no push). New src/lib/somedayDreams.ts
  (orders, cloud, tidy session, dream of the week, stars, count line; device storage for the
  order, the tidy queue, the week's swap, the seen 'dream came true' and the let-go day) and
  src/components/SomedayDreams.tsx (SomedayCorner over the Someday bookcase: ☁️ cloud count,
  Tidy Someday, the flat SVG dream sky, the count line, the dream card; TidySomeday, LetGoCloud,
  DreamSky, the dashboard's useWeekDream). Wired in src/routes/index.tsx (Someday orders in Sort…,
  the corner, openSomedayCase), shelfFilter (a let-go book is off the Someday bookcase, still
  Someday), pileOrder (sortBySeries shared), Someday.tsx ("No, let it go" notes the let-go day),
  PileCard ("☁️ This week's dream: …" → the Someday bookcase). Choices beyond the plan: the
  dream is picked by a per-book score from the week and its id (highest wins), from the books
  that were on Someday that Monday, so it stays put when she starts it, and other books coming or
  going never change it; weeks from 2026-12-07. The dream card floats and sparkles as a flat card
  in the corner, not the 3D book. The tidy order is longest on Someday first; a kept book isn't
  shown again until every book had its turn. "Back to Someday" drops the Storytel mark, so "Still
  want it?" doesn't ask again. The corner folds away (remembered per device). A Storytel save
  moved to the pile and started the same week can drop out of that week's draw (the fields no
  longer say it was on Someday), so no gold star then; noted for the architect.
  Checks: see Test.
- Remaining: Hanna's check in the local app
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
