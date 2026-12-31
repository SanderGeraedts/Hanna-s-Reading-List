---
id: D-0169
title: "The Sweet shop is pictures of 3D toys; a day read's jar is rendered for a dark and a white cover, and the page works out every colour between them"
description: "Shop, jars and shiny sweets are rendered beforehand by scripts/render-sweets.mjs. Three heaps of sweets per jar size for day reads, two for sleep reads. A day jar's file holds the same jar twice, as plain light, for a dark grey and a white cover; the page mixes the two per red, green and blue and then does the camera's tone mapping. Shadows, wall, planks, awning and sign are pictures of their own. A plain drawing stands there first and stays when a picture fails. Adds to D-0162 and D-0167."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [sweetshop, look, performance]
---

# Context

Hanna loves the round 3D toy look and doesn't like the flat felt drawings (28 December 2026). On 30 December 2026 she said "Yes" to
example pictures of the Sweet shop, with the shiny sweets. Every jar takes its book cover's colour, and a cover can have any
colour, so the jars can't be rendered in their colours beforehand. The look is hers; how it is made *(team)* is the developer's.

# Decision

1. **Rendered beforehand** by `scripts/render-sweets.mjs` from the models of the approved pictures. No 3D code on the page.
2. **Two pictures per day jar, as plain light** *(team)*: for a dark grey cover and for a white one. How much red light a spot gives grows
   evenly with how red the cover is, and so for green and blue, so every cover lies between the two (`paintJar.ts`). Only then comes the
   tone mapping, which mixes the three. What has no cover colour (glass, twine, shine) is the same in both and stays as it is.
3. **A sleep read's jar is used as it is**: its colours are always the same. A few stars get a light over them that twinkles.
4. **Three heaps of sweets per size for day reads, two for sleep reads** *(team)*. The book's id picks one; a jar with the same heap as
   the last one of its size takes the next.
5. **One unit for everything.** `shopRoom()` says how many px a jar's unit is: 2 on a wide screen, 1.32 on a phone, less where nine or
   five jars would not fit. The same pictures serve every width.
6. **Only what is near sight** is fetched, painted or drawn, a shelf at a time. A shelf changes as a whole.
7. **Plain first.** Jars, planks, awning and sign have a plain drawing in the same places. It stays when a picture doesn't come.
8. **Budget:** 36 kB per jar file, 35 kB for the shop, 520 kB for all files, nothing in the first load.

# Rationale

- Mixing finished photos (after the tone mapping) was tried first. It was wrong by 7 of 255 on average for a pink cover, because that
  step takes the smallest of red, green and blue off all three. Mixed as light it is 1 to 3, which can't be seen.
- A third picture, for a middle grey, made it 1 on average and half as heavy again: not worth it.
- A colour laid over one grey picture would tint the glass and the shine, and turn dark and pale covers flat.

# Consequences

- Every jar is painted once per visit, 1 canvas per day read. A change of the models means `pnpm run render:sweets`.
- `public/sweets/` is kept on her device by the offline worker; every render gives the files a new address.
- In a big shop the same heap comes back in other colours.

# Guidance for agents

- Never paint from finished photos: the light comes first, `paintJar` makes the photo.
- The painted spots go into an ordinary canvas with `putImageData`, never through an ImageBitmap (T-0311).
- What a shelf paints hangs on a key of what shows, not on her books, which are made anew all the time.
- Ask Hanna before changing the look of jars, sweets or shop.
