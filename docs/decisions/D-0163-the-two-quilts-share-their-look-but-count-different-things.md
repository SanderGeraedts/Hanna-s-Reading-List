---
id: D-0163
title: "The Night page's sheep quilt and the reading blanket share one crocheted look, but count different things"
description: "Both are painted by the same painter from yarn artwork rendered beforehand, with cream joins. The quilt still counts finished months and sleep-read nights, the blanket finishes. A rare sheep always differs from a plain one by at least 3 contrast. Adds to D-0157."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [night, nook, look, performance]
---

# Context

Hanna loves the crocheted blanket of the nook (D-0157) and asked on 29 December 2026 to "give the night quilt a similar
look". She saw an example and said "Good". D-0157 tells agents to keep the two quilts apart. The points marked *(team)*
were picked by the UX designer.

# Decision

1. **Same look:** thick crocheted yarn, cream joins and border, pictures and sheep crocheted and sewn on.
2. **Same way of making** *(team)*: artwork without colour, rendered by `scripts/render-blanket.mjs` and coloured by the
   painter in `src/lib/blanket/`. No live 3D, nothing saved. The quilt has artwork files of its own, so neither page loads the other's.
3. **Different meaning, unchanged.** The quilt has a square per finished month and a sheep per sleep-read night
   (`src/lib/night/quilt.ts`); the blanket has a square per finish. Neither takes its count, order or squares from the other.
4. **A rare sheep stands out by more than its colour** *(team)*: light wool gets a dark crocheted edge, and its darkest large part has at
   least 3 contrast with all twelve month colours and with plain wool. Its colours follow `SHEEP_LOOK`.

# Rationale

One painter keeps the yarn the same everywhere and costs the least to download and maintain. Lilac wool on a lilac square and
pyjama blue on a blue one have almost no contrast, so no choice of wool alone can work in every month.

# Consequences

- D-0157's guidance to keep the quilts apart now holds for what they count, not for how they look.
- A change to the yarn's light or painter shows in both: look at both.
- The exception in D-0153 for the stitches on the quilt now means these crocheted sheep.

# Guidance for agents

- Don't merge `src/lib/night/quilt.ts` with `src/lib/blanket/finishes.ts`, or the Quilts album with the Blankets album.
- A new month colour or rare kind must pass the contrast test of point 4.
- Raise the artwork's version with every new render: the files are kept on her device for good.
