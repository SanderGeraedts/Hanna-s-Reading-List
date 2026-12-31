---
id: D-0170
title: "Villagers, fish and bookshop customers are round 3D toys: pictures everywhere, and at most five moving in front"
description: "One set of models gives both the pictures (scripts/render-toys.mjs, 158 files in public/toys/) and the toys that move on one see-through canvas over them: the one villager who waves, the five fish nearest the front of the tank she looks at, the customers in the open bookshop. A plain drawing stands there first and stays when a picture fails. Fish keep apart; above 60 the pictures only swim. The shop's customers are animals in coats; its room stays drawn. Adds to D-0153 and D-0169."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [village, aquarium, bookshop, look, performance]
---

# Context

Hanna loves the round 3D toy look and doesn't like the flat felt drawings (28 December 2026). On 31 December 2026 she approved the
example pictures of T-0277 and chose "A": the bookshop's customers are animals in coats. The look is hers; how it is made *(team)* is
the developer's.

# Decision

1. **One set of models** (`src/components/toys/`): `villagerToy.ts` for villagers, shopkeepers and customers, `fishToy.ts` for the twelve
   kinds. The pictures and the moving toys come from the same models, camera and light (`toyTile.ts`).
2. **Pictures** are rendered beforehand (`pnpm run render:toys`), at most 10 kB each. Only what comes near the screen is fetched.
3. **Moving toys** *(team)*: three.js is fetched after the page, by the stage alone. The waving villager; the five newest fish of the tank
   with most of itself on screen (in the evening the night creatures); the customers of the open shop. Never more than five, on one canvas.
   A moving toy has its colours and shading baked into one small texture, so it costs few draws.
4. **Plain first.** The plain drawing stands until the picture is in, the picture until the toy moves. With reduced motion, without WebGL or
   offline the picture (or the plain drawing) is all of it. A canvas the phone took away is asked for again, three times at most.
5. **The buttons stay the page's own**: the canvas takes no taps. Names, spoken names and focus rings are unchanged.
6. **Fish keep apart** *(team)*: bigger fish would hide each other, so they give way softly (`aquariumSwim.ts`), and are up to 30 % smaller
   in a very full tank. Above 60 fish the pictures only swim; rocking and twinkling as well took half of every frame.
7. **The bookshop's room stays drawn.** Who lives in it (customers, cat, dogs) are toys.

# Rationale

- 120 moving models, or 40 villagers in a street, are too much for a phone, and she can't tell a still from a toy at that size.
- Measured on the built app, phone size, processor slowed down 4 times: 44 fish 24 ms a frame, 120 fish 31 ms (52 with rocking and
  twinkling), the waving villager 12 ms. A phone fetched 126 kB of pictures for a tank of 44, 155 kB for 120.

# Consequences

- A change of a model means `pnpm run render:toys`. The offline worker keeps `/toys/`; every render gives the files a new address.
- Moving toys differ a little from their pictures (5 to 10 of 255 on average): their light is three lamps instead of a whole sky.

# Guidance for agents

- A new animal or fish: its colours in `lib/toys/villagerColours.ts` or `lib/fishKinds.ts`, its shape in the toy, then render.
  `pictures.test.ts` fails while a picture is missing.
- Don't give a fish a class made from its kind: `aq-ray` is also the sunbeam, and the evening hid every ray with it.
- `toys.test.tsx` holds the cost of a toy. Measure on the built app before raising it.
- Ask Hanna before changing the look, or before making the shop's room of toys.
