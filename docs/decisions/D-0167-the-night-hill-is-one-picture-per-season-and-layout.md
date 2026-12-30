---
id: D-0167
title: "The Night scene is pictures of 3D toys rendered beforehand: one hill per season and layout, and thirty moons"
description: "The hill with its trees, fence and orchestra shell is one file per season in four layouts (phone, computer, square and tall share picture), rendered for the places in flockSpots.ts; the moon has a picture per day of its round; stars, clouds, tufts, the toy dog and the knitted shelf are pictures by themselves. A plain drawing in the same colours stands under each. Constellations, words, places and buttons stay in the drawing. Adds to D-0162."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [night, look, performance]
---

# Context

Hanna loves the round 3D toy look and doesn't like the flat felt drawings (28 December 2026). On the Night page the sheep
(D-0153) and the quilt (D-0163) had changed; the scene around them was still felt. She saw example pictures on 30 December 2026
and said "The rest looks good". Three picks were confirmed to her: the hill follows the seasons, her dog becomes the Reading
nook's toy dog in her own dog's colours, and the constellations get little golden stars. The points marked *(team)* were picked by
the UX designer and the developer.

# Decision

1. **Rendered beforehand** by `scripts/render-night.mjs`, with the nook's kit (D-0162). No 3D code is added to the page.
2. **One hill picture per season and layout** *(team)*, with trees, far hills, fence and orchestra shell in it, because nothing passes
   behind them. The hill follows the season she is looking at.
3. **The places come from `flockSpots.ts`.** The script writes the places it used to `sceneArt.ts`, and a test compares them.
4. **Thirty moons** *(team)*, one per day of its round; the page loads the one nearest to `moonPhase(day)`.
5. **Points, lines, figures, names and buttons stay in the drawing.** Only the look of a star and of the cord changed.
6. **Plain first** *(team)*. Under every picture lies something plain in its colour: the hill in the season's colour with a simple fence
   and stage, a two-coloured moon, round stars, plain blankets. It stays when a picture doesn't come.
7. **The share picture** has hills of its own, square and tall, fetched only when she taps Share.
8. **Budget:** 150 kB for the scene, 120 kB for the shelf, 2 MB for all files, nothing in the first load.
9. **Dark letters on the blankets** *(team)*. The example had cream ones, with only 2 to 3 contrast on the knitting.

# Rationale

One picture per hill costs one small download and no work for her phone, and light and shadow of trees, fence and shell are right
because they stood on the same hill. Separate pieces would need a shadow each on four kinds of ground.

# Consequences

- A moved fence, shell or hill means rendering again: `pnpm run render:night`. The test says so.
- `public/night/` is kept on her device by the offline worker; every render gives the files a new address.
- `NightFelt` is no longer used here, only by the Passport.
- The instruments are still flat until T-0282.

# Guidance for agents

- Never draw a piece of the hill in the scene that the picture already has, except the plain one under it.
- Draw a picture only once it has come (`Piece`): a drawing shows a broken-picture sign for one that fails.
- Decoration in the scene takes no taps: the hill's picture reaches up over the lowest constellations.
- Ask Hanna before changing the look of a season or of the stars.
