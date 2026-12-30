---
id: D-0164
title: "The Macarons are crocheted in the cover's true colours, with a face that tells about the book"
description: "Painted by the blanket's painter from colourless artwork, in two models: a simplified one for the stand and the approved one in the label. Five stars gives happy eyes, size XL glasses, a sleep read always closed eyes and a moon. Glitter goes from this page only. Changes D-0157's note that the Macarons use feltOf."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [macarons, look, performance]
---

# Context

Hanna wanted the macarons to match the crocheted blanket (D-0157) and approved examples with little faces on 29 December 2026. On a phone a
macaron is only 28 to 48 px wide. The points marked *(team)* were picked by the UX designer.

# Decision

1. **Look:** chunky crochet, two equal halves with a braided edge, a clearly visible middle that is always lighter than the halves. The porcelain stand stays.
2. **Faces:** 5 stars has happy eyes; size XL (500 pages, or as long to listen to) has glasses; both has both; all others open eyes. A sleep read always has
   closed eyes and a sewn-on moon, whatever its stars or length. No glitter on this page.
3. **True cover colours** *(team)*, as in the blanket, no longer softened by `feltOf`.
4. **Painted, not rendered per colour** *(team)*: colourless artwork from `scripts/render-blanket.mjs`, coloured by the painter in `src/lib/blanket/`.
5. **Two models** *(team)*: one with thicker stitches, a higher middle and a larger face for the stand, and the approved one, large, in the label.

# Rationale

Rendered files cannot know her covers. The approved proportions give eyes of one pixel on the stand, so one model cannot serve both sizes.

# Consequences

- D-0157's consequence that the Macarons use `feltOf` no longer holds; the Sweet shop still does, and keeps its twinkling sweets.
- A change to the painter's light shows in the blanket, the sheep quilt (D-0163) and the macarons: look at all three.

# Guidance for agents

- Ask Hanna before changing what a face means.
- Judge the stand at real phone size, on light and dark covers.
- Never save a face: it is worked out from the book.
