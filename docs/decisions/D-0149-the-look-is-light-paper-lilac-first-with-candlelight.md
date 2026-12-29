---
id: D-0149
title: "The look is light paper: cream cards, round letters, lilac first and the only theme, gold only for what is special, and candlelight from sunset to sunrise"
description: "Replaces D-0112: one design system in styles.css, now smooth cream cards on plain lavender with dark plum text and Nunito titles; lilac for buttons, titles and what is chosen; one pastel per kind of card; gold only for stars, trophies and finished books; warmer and dimmer from sunset to sunrise in the Netherlands. The dashboard and book panel first (T-0275), the other pages in T-0290."
status: Accepted
date: 2026-12-28
decided_by: requester
overrules: []
replaces: [D-0112]
replaced_by: []
resolves: []
tags: [look, design-system]
---

# Context

D-0112 kept the walnut cards with cream text, gold for actions and Hanna's pastels as accents. By
December 2026 the app showed two styles at once, and she wanted one, prettier. She turned down flat
felt drawings with stitches, and likes the round 3D toy look of her creatures and her dog.

T-0275 built the light paper look on two sample pages, the dashboard and the book panel. Hanna saw
them on a phone and a computer, by day and in the evening, and approved on 28 December 2026: "Love
it take this look for the app".

# Decision

1. **One design system,** defined once as tokens in `src/styles.css` and checked by tests: colours,
   text sizes, spacing steps, corner kinds, the 44 px minimum tap size and the `--wall-*` colours.
2. **Paper cards:** smooth cream, round corners, a soft shadow, dark plum text. No grain, stitches
   or drawn borders. The page behind them is one plain colour (soft lavender, or dark blue with the
   midnight wallpaper of D-0022); the stripes stay on the 3D room's wall.
3. **Round letters** for titles and numbers: Nunito 800, served by the app itself (SIL Open Font
   License 1.1, `public/fonts/OFL.txt`), loaded only by pages in this look. No serifs, except on a
   book's own cover.
4. **Lilac leads and is the only theme:** buttons, titles and chosen things. A chosen colour theme
   doesn't show on a page in this look; the theme picker goes when every page has it (T-0290).
5. **One soft pastel per kind of card** (lilac, peach, mint, pink, blue, butter). Colour alone never
   tells things apart.
6. **Gold only for what is special:** stars, trophies and finished books. Never for actions.
7. **Big numbers, flat covers, few toys:** one big number leads the page; covers are sharp and flat,
   equally high side by side, never stretched or cropped; at most one 3D toy per page, standing
   still. Things move only in answer to her, and not at all with reduced motion.
8. **Candlelight from sunset to sunrise:** the same pages turn warmer and dimmer by themselves. The
   times come from a sun formula for the Netherlands (`src/lib/daylight.ts`), without asking for a
   location or an outside service. Night mode (D-0085) keeps it on all day while it is on.
9. **Book spines (D-0027) and her wood and wallpaper (D-0022) keep their own colours.**
10. **Contrast is tested,** by day and by candlelight: text at least 4.5:1, rings, bars and outlines
    at least 3:1 (`colours.test.ts`, `look.test.ts`).

# Rationale

It is Hanna's choice about how her app looks, made from real pictures of the built pages. One
leading colour keeps the pages calm, and gold means something again when it is rare. Following the
sun fits the season, which a fixed hour would not.

# Consequences

- The two sample pages go live together with the other pages (T-0290), not on their own.
- **The paper tokens in `:root` are the app's look.** Since T-0290 every normal page has it, the colour
  themes and their picker are gone, and a theme still standing in a saved room is ignored.
- **The worlds, the games and Darts keep the walnut cards for now,** as a whole: `OLD_LOOK_VIEWS` in
  `src/lib/look.ts` and the one `[data-look='walnut']` block. T-0291 (pop-ups), T-0292 (worlds) and
  T-0296 (games and Darts) take names off that list; with the last one the block goes.
- `lookGuard.test.ts` fails on a loose size, corner, shadow or colour on a normal page.
- `scripts/measure-contrast.mjs` measures every normal page by day, by candlelight, on midnight and in
  night mode.

# Guidance for agents

- A normal page needs nothing to join: use the tokens at the top of `styles.css` (shown on `/style`) and
  the shared parts (`.dash-card`, `.btn`, `.segmented`, `.input`, `.tag`, `BarFill`). `data-tint` picks a
  card's pastel. No one-off colours, sizes or shadows; a new one is a new token, and a design.
- Never add a view to `OLD_LOOK_VIEWS`, or a section to the guard's lists. A pop-up that goes to
  `document.body` spreads `useLookAttr()`, so one opened from a world stays walnut as a whole.
- Text straight on the page is `--header-ink` or `--header-muted`, also in a world; `--text` is for cards.
- Lilac when in doubt. Never gold for a button or for selection.
- Every new colour pair goes into the contrast test in both states. Never weaken `colours.test.ts`
  or `look.test.ts` to get a colour in; change the colour.
- The first paint is right by a small script in the `<head>` (`firstLook`); a new look state goes in there too.
- Another leading colour, a new theme, a second toy on a page, or other candlelight times: ask Hanna.
