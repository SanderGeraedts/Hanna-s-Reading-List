---
id: T-0178
title: "Open a museum in the village once she has ten treasures: a Creature hall and a Darts hall"
description: "A special village building earned at 10 treasures (shiny or rare/legendary creatures, darts trophies) with a tortoise curator; inside, a Creature hall of statues and a Darts hall of trophy cabinets, each treasure with a plaque."
status: Done
size: full
depends_on: [T-0173]
decisions: []
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- **Earned special building** on the village lane (T-0173 page) at **10 treasures**; if she already
  has 10 on build day, it opens at once with a welcome card. Curator: a wise old tortoise villager
  with hello lines like the others.
- **Treasures:** shiny creatures + rare/legendary creatures she hatched; darts trophies
  (tournament wins, nine-darters, Order of Merit titles).
- **Two halls:** Creature hall (statues on plinths), Darts hall (trophies in glass cabinets);
  each hall grows as it fills.
- **Tap a treasure:** a plaque with its name, the day and how it was earned ("Won the Worlds 2026
  with <book>").
- Not in the museum: badges, keepsakes, souvenirs. Worked out from existing data: nothing new
  saved, nothing on the server.

# Done when

Tests for the treasure list and the 10-treasure opening pass; build passes; Hanna tries it on demo
data and says it's right.

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 developer: built on local branch `museum-2026-12-09` (no push, no PR). Pure logic in
  `src/lib/museum.ts`: treasures = her creatures that are shiny (any tier) or rare/very rare/epic/legendary
  (the pets she still has, by hatch day), and darts trophies from the darts season (tournaments she won
  that are over, day of the final round; nine-darters in legs she won; a whole ended year at place 1 of the
  Order of Merit, dated 31 December); newest first; opens at 10 (the opening day is the 10th treasure's
  day); plaques ("Won 13 January 2026", "Won the Worlds 2026 with <book>", the book being the one she read
  the most darts pages of in that tournament); curator Professor Shellby (tortoise) with hello lines like
  the residents (museum lines + the season/clock lines). `src/components/MuseumPage.tsx`: the museum
  building as a tile beside the plot on the Village page with the curator's hello and "Step inside"; inside
  (in place of the hillside, "← Back to the village"): a welcome card the first time on a device
  (`hrl-museum-welcome` in localStorage), the Creature hall (creature pictures on stone plinths, shiny
  ones twinkle) and the Darts hall (cup, nine-darter medal, Order of Merit shield in glass cabinets); each
  hall fills its last row with empty places and always keeps one for the next; tap or Enter reads the
  plaque, Escape/× closes it and returns focus. `?view=village&museum=1` opens it; on the dev server
  `?museum=all` lends 13 example treasures while she has fewer than 10. Reduced motion stops the twinkle
  and the glass glare. The Village page gets the darts season as a new `darts` prop (one line in
  `src/routes/index.tsx`). Styles appended at the end of `src/styles.css`.
  Remaining: Hanna's local check on demo data (`?demo=1`, then `?view=village&museum=all`).

# Test

- `pnpm exec vitest run --exclude ".claude/**" src/lib/museum.test.ts src/components/MuseumPage.test.tsx src/components/VillagePage.test.tsx src/lib/colours.test.ts`:
  `Test Files  4 passed (4)`, `Tests  251 passed (251)` (after the hall-size change: museum, MuseumPage
  and colours `Tests  244 passed (244)`).
- Full run `pnpm exec vitest run --exclude ".claude/**"`: `Test Files  531 passed | 2 skipped (533)`,
  `Tests  6437 passed | 23 skipped (6460)`.
- `pnpm exec tsc --noEmit -p .`: no output (clean).
- `pnpm run build`: `✓ built in 1.71s` (`src/routeTree.gen.ts` restored, only its line endings changed).
- `pnpm exec harness check`: tasks, decisions, engineers and generated files all ✓.
- New: `src/lib/museum.test.ts` (14 tests: shiny/rare creatures in, common/uncommon out; tournament wins
  only when won and over, with the star book and the final's day; nine-darters only in legs she won; no
  Order of Merit for the year still running; sort; opens at 10 not 9 and on the 10th treasure's day; halls
  grow with one empty place; plaque lines; curator and preview), `src/components/MuseumPage.test.tsx`
  (6 tests: welcome card once per device, both halls with an empty place, plaque on tap, Escape closes and
  focus returns, the building's door, closed at 9 and open at 10 on the Village page and back again).
- Playwright screenshots at 390 px and 1200 px (`?demo=1`, then `?view=village&museum=all`), looked at:
  the building tile beside the plot, the welcome card, both halls and an open plaque read well on the
  lilac wallpaper and the cards.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
