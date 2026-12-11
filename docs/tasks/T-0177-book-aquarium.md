---
id: T-0177
title: "Give every finished book a fish in a drawn aquarium, one tank per reading year"
description: "A 🐠 Aquarium page under More: one flat pastel tank per reading year (newest on top) with a fish per finished book (kind by genre, colours by cover, size by pages), earned decorations, and bubbles when a fish is tapped."
status: Done
size: full
depends_on: []
decisions: []
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- Own drawn page under More, pinnable (`src/lib/pageTabs.ts`).
- A fish for **every book she ever finished**; **one tank per reading year**, newest first (keeps
  the number swimming at once sensible on the phone).
- **Genre → kind of fish** (fantasy seahorse, romance angelfish, thriller pufferfish, cosy mystery
  clownfish, classics goldfish, …; unknown genre a minnow), **cover → colours** (softened to
  pastel), **pages → size**.
- **Tap a fish:** it wiggles and blows bubbles, and its title shows as a small label (no card).
- **Earned decorations per tank:** a plant per month she read that year, a treasure chest for
  reaching that year's book goal, a little castle for that year's favourite series.
- Defaults: sleep reads are sleepy little fish near the bottom; reduced motion = still tank;
  a finish without a date counts in the year it was added. Worked out from her books only:
  nothing new saved, nothing on the server.

# Done when

Tests for the fish mapping (genre/colours/size) and the per-year tanks pass; build passes; Hanna
tries it on demo data at phone and computer width and says it's right.

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 developer: built on branch `aquarium-2026-12-09` (local only, no PR). New 🐠 Aquarium
  page under More after Village, pinnable (`?view=aquarium`; `src/components/AquariumPage.tsx`,
  logic in `src/lib/aquarium.ts`). One drawn pastel tank per reading year, newest on top, in a card
  with the year and what it earned; a fish per finished book (genre → seahorse/angelfish/pufferfish/
  clownfish/goldfish/jellyfish/sea turtle/minnow, cover colour and second colour → pastel body and
  fins, pages → size 0.7–1.4); sleep reads are smaller sleepy fish with closed eyes and a "z" just
  above the sand; plants per month read, a treasure chest when that year's goal (the one set on
  Challenges, counted like the goal ring) is reached, a castle for the year's favourite series.
  Fish drift gently, plants sway, a few bubbles rise; reduced motion = still. Tap/Enter on a fish:
  it wiggles, blows bubbles and shows its title on a small label; a second tap lets it swim on.
  Empty state: an empty tank and "Your aquarium is still empty. Finish a book and its fish swims in."
  Choices beyond the spec: cosy/cozy and mystery → clownfish, fantasy/myth → seahorse, romance →
  angelfish, thriller/crime/horror → pufferfish, classics/literary/poetry/historical → goldfish,
  sci-fi/dystopian → jellyfish, non-fiction/biography/memoir/self-help → sea turtle, else minnow
  (first genre that matches wins); a re-read in another year swims in that year's tank too (never
  twice in one tank); an undated finish's plant is the month the book was added; the favourite
  series needs at least two books finished that year (tie: the later finish); a busier tank is
  drawn taller (phone up to 640 px, computer up to 520 px). Also fixed on the way: the base branch's
  `styles.css` had the Spine sort's reduced-motion block left open by a merge, so every rule after
  it (More Packing's and the Aquarium's) applied only with reduced motion; closed it, with a test that
  styles.css closes every block (commit 0e88d94, worth taking on its own). Check output in *Test* below.
- Remaining: Hanna's check in the local app (demo data, computer and phone width).

# Test

- `pnpm exec vitest run --exclude ".claude/**"`: `Tests  1 failed | 6394 passed | 23 skipped (6418)`;
  the one failure was `PageTabs.test.tsx`'s list of what More holds (now with 🐠 Aquarium), fixed and
  re-run: `src/components/PageTabs.test.tsx src/components/AquariumPage.test.tsx` → `Tests  12 passed (12)`.
- `pnpm exec tsc --noEmit -p .`: no output (clean).
- `pnpm run build`: `✓ built in 1.51s` (`src/routeTree.gen.ts` restored, only its line endings changed).
- New: `src/lib/aquarium.test.ts` (18 tests: genre → fish, size, pastel colours, sleepy fish, steady
  places, tanks per year newest first, undated finish in the year added, re-reads, plants, chest
  incl. sleep read as half, castle, empty), `src/components/AquariumPage.test.tsx` (7 tests: empty
  state, tanks newest first, tap → wiggle/bubbles/label and second tap, keyboard button, sleepy fish,
  decorations, no chest short of the goal), the Aquarium block and "styles.css is whole" in
  `src/lib/colours.test.ts`.
- Screenshots on `?demo=1&view=aquarium` at 390 px and 1200 px (4 tanks, 91 fish on demo data),
  looked at: tanks, decorations, the tapped label and the text on the wallpaper all read well.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
