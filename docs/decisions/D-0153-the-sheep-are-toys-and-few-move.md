---
id: D-0153
title: "The sheep are round 3D toys from the creatures' recipe: one model, at most five move, and the rest are pictures of that same model"
description: "One model per kind in the shared felt material; the Night page draws at most five moving sheep in a see-through canvas over the drawn scene, each in its own tile with the pictures' camera and light, so picture and moving sheep match exactly. Everywhere else, with reduced motion and without 3D the sheep are pictures. Takes the place of the stitched sheep of T-0229."
status: Accepted
date: 2026-12-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [night, garden, creatures, performance, look]
---

# Context

Hanna loves the creatures and the dog and does not like the stitched felt sheep (28 December 2026). She
chose real moving 3D for characters and pictures for things. A month brings up to 31 sheep to the hill, and
the Night scene stays a flat drawing until T-0278. Thirty-one moving 3D sheep are too heavy for her phone,
and a 3D sheep beside a picture of it must not look like another sheep. The numbers and looks were
picked by the UX designer while she was at work.

# Decision

1. **One model** with five kinds, built with the helpers of `src/components/creatures/`. Nothing on a page
   draws a sheep by hand any more, except the stitches on the quilt and the Book post friend.
2. **At most five move at once,** on the phone and on the computer, only on the Night page. The rest are pictures.
3. **A moving sheep is drawn in the tile of its picture,** with the same camera and light. The canvas lies over
   the drawing and takes no taps; the buttons and names stay in the drawing.
4. **Pictures first.** The 3D code comes after the page and fades in over the pictures. With reduced
   motion or without 3D it is never fetched.
5. **Nothing new is saved,** and the kinds, names and counts stay as they are worked out now.

# Rationale

One canvas over a drawing keeps the drawing's taps, names and share picture. Tiles with one camera cost
nothing extra and make the change from picture to moving sheep invisible; one big camera would show each
sheep at a slightly different angle than its picture.

# Consequences

- The pictures must be rendered again, with a new version, whenever the model or its light changes.
- The villagers, fish and customers (T-0277) can use the same canvas and tiles.

# Guidance for agents

- Pictures live in `public/creatures/sheep/`, which the offline worker keeps for good: raise the version.
- Never put a canvas per sheep, and never a sheep's button in the canvas.
- More than five moving, or a moving sheep elsewhere: measure on a phone first, then change this record.
