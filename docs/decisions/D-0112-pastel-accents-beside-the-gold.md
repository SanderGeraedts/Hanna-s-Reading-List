---
id: D-0112
title: "The look is one design system: cosy library, warm gold for actions, Hanna's pastels (lilac first) as accents, checked for contrast by a test"
description: "Replaces D-0020: the same tokens at the top of styles.css, but beside the gold there are six pastel accent tokens (lilac, pink, mint, baby blue, peach, butter yellow) for selection, progress and highlights; every pastel pair is in colours.test.ts, in light and night mode."
status: Replaced
date: 2026-11-29
decided_by: requester
overrules: []
replaces: [D-0020]
replaced_by: [D-0149]
resolves: []
tags: [look, design-system]
---

# Context

D-0020 made gold the one accent of the app and said a new accent colour is Hanna's choice. On
28 November 2026 Hanna asked for her pastel palette in the app: pastel purple/lilac as her
favourite, with pastel pink, mint, baby blue, peach and butter yellow as accents, "where you think
it would look nice and still keeps everything readable". Several local branches (T-0137, T-0138,
T-0139, T-0141, T-0144) add new UI at the same time, so the colours need one shared name each, or
every branch invents its own.

# Decision

Everything D-0020 decided still holds, except that gold is no longer the only accent:

- **One design system,** defined once as tokens at the top of `src/styles.css`: colours (walnut
  surfaces, cream text, warm gold, the pastel accents, warning amber, danger red, the `--wall-*`
  wallpaper colours), six text sizes (`--fs-tiny` only for dense grids), spacing steps, three corner
  kinds and a 44 px minimum tap size. `/style` shows every token and building block.
- **Gold stays the colour of actions:** primary buttons and the medals keep `--accent*`.
- **Six pastel accent tokens** sit beside it: `--pastel-lilac` (the main one), `--pastel-pink`,
  `--pastel-mint`, `--pastel-blue`, `--pastel-peach`, `--pastel-butter`, each with a `-soft` wash
  for backgrounds, and `--pastel-ink` for text on a pastel fill. They are for selection (chosen
  chips, the active page tab), progress (bars, challenge rings) and highlights (Waiting for you,
  treats, badge backgrounds). Lilac is the default; the others mark kinds or rotate.
- **The pastels are accents, not a redesign:** the walnut cards, the cream text and the wallpapers
  stay as they are. Book spines (D-0027) and her chosen wood and wallpaper (D-0022) are never
  recoloured by them.
- **The contrast test stays:** every pastel pair used is in `colours.test.ts`: text at least 4.5:1,
  rings, bars and outlines at least 3:1 against what is behind them, in light and night mode
  (D-0085) and on both wallpapers.

# Rationale

The lilac-and-gold look was Hanna's choice, and so is adding her pastels; gold keeps the actions
recognisable while the pastels make the rest feel like hers. Named tokens let every branch use the
same colours, so the combined app looks like one app.

# Consequences

- New styles use the tokens, not their own values; a new colour pair is added to the contrast test.
- Branches that add UI use the `--pastel-*` tokens for selection, progress and highlights instead of
  new colours.

# Guidance for agents

- Use the tokens (`--accent*`, `--pastel-*`, `--wall-*`, `--fs-*`, spacing, corners) for every new
  style; don't add one-off colours or text sizes.
- Gold for actions, pastel for selection, progress and highlights; lilac when in doubt.
- Never put a pastel on a book spine, the bookcase wood or the wallpaper.
- Never weaken or skip `colours.test.ts` to get a colour in; change the colour instead.
- Another accent colour, another wallpaper or a different text-size scale is Hanna's choice: ask her.
