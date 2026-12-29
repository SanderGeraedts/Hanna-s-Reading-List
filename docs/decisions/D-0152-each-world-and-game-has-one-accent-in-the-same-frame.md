---
id: D-0152
title: "Each world and each game has the same paper frame with one soft accent of its own, from one table and one attribute"
description: "Titles, the main button and what is chosen take the page's accent; the header, + Add, 📖 and shared pop-ups stay lilac. Ten accents (four existing pastels and six new ones) stand in `ACCENT_OF` in `src/lib/look.ts` and reach the page as `data-accent`. A scene or board keeps its own colours. Narrows D-0149 §4 and D-0151 §4."
status: Accepted
date: 2026-12-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [look, design-system, worlds, games]
---

# Context

D-0149 made light paper with lilac first the look of every normal page and left the worlds, the games and
Darts on their walnut cards. Hanna chose for those "Same frame, own accent colour" (28 December 2026), the
scenes unchanged, games and Darts the same way, gold only for stars, trophies and finished books. D-0149 §4
says lilac is the only leading colour, so this needs a record. The colours themselves were picked by the UX
designer while she was at work; she may change them.

# Decision

1. **The frame is D-0149's.** A world or game brings no card, button, letter or corner of its own.
2. **One accent per page,** in one table, `ACCENT_OF` (`src/lib/look.ts`), put on `<main>` as `data-accent`.
   One CSS rule turns it into the tokens the shared parts already read.
3. **The accent shows** on titles, the main button, what is chosen, links, bars and focus on a card. It does not
   show on the header, the page tabs, "+ Add", 📖, messages, plain buttons, text or the page behind.
4. **A pop-up the app shares is lilac** wherever it opens (D-0151). One that only one world or game opens
   takes that page's accent.
5. **At most two pages share an accent,** never two in the same menu, and Darts shares its with nobody. Every
   page also has its emoji and its name: colour never tells things apart alone.
6. **A scene or board keeps its own colours,** written on the scene itself, so that the look around it can't change it.
7. **The darts look (D-0119) is not an accent.** It dresses the 3D room; Darts is coral on every day.

# Rationale

An attribute that renames existing tokens needs no rule per page, and a new world costs one line. Ten soft
colours are about as many as stay clearly different at the same lightness; sharing one between two pages that
never stand side by side is better than seventeen that look alike.

# Consequences

- Lilac stays the colour of everything the app shares, so the way out of a world always looks the same.
- With the last of the games converted, `OLD_LOOK_VIEWS` and `ViewLook` go. The films over the whole screen
  (year story, season story, shelf replay) stay dark and keep a small set of tokens of their own.

# Guidance for agents

- A new world or game: one line in `ACCENT_OF`, a colour its menu neighbours don't have. No CSS of its own for it.
- Never write `[data-accent='…'] .something`: read `--title`, `--accent`, `--button-*` or `--tint-*`.
- A new accent is four values by day and four by candlelight, and goes through `look.test.ts`.
- Never gold or butter as an accent. Another colour for a page: ask Hanna, then change the table.
