---
id: D-0154
title: "The garden is one painted map on phone and computer, made of pictures of 3D plants, with the evening painted over it"
description: "Replaces D-0051: no live 3D and no hand-drawn plants any more. Every plant kind, thing and ground is a picture rendered from a 3D model (one camera 40 degrees up, one light), painted once on a canvas; night is a light laid over the same pictures. Budget: at most 550 kB for a full garden on a phone, 4 MB of files, painted within 250 ms on a slowed phone."
status: Accepted
date: 2026-12-29
decided_by: architect
overrules: []
replaces: [D-0051]
replaced_by: []
resolves: []
tags: [garden, performance, look]
---

# Context

Hanna finds the garden a plan with bare squares, rows and, in winter, dark lumps. She wants plants "as real as possible
and toy". D-0051 drew everything twice, flat for the phone and in simple 3D for the computer, and the fullest 3D garden
stood at 19,728 of its 20,000 triangles: nothing prettier fitted. A plant that looks real takes 200 to 700 leaves.
The UX designer tried pictures of such plants with 40 and 130 books, in four seasons, by day and night, and picked this
while Hanna was at work.

# Decision

1. **One map for both.** Phone and computer paint the same garden, in a tall and a wide layout. No live 3D in the garden.
2. **Pictures of 3D models.** Every kind has one picture per season, rendered beforehand by a script in the repository;
   so have the things in the garden and the ground. One camera (orthographic, 40 degrees up) and one soft light for all of it.
3. **Painted once** on one canvas, back to front; only a few things move, each in a small piece of its own.
4. **Night is light, not pictures:** a blue evening with warm pools round the lamps is laid over the day's painting.
5. **Budget.** A plant at most 25 kB and 9 kB on average, a ground at most 240 kB (tall) or 330 kB (wide). A garden of 130 plants fetches
   at most 550 kB on a phone, once. All files together at most 4 MB. Painting takes at most 250 ms at four times slowed.
   Nothing of it is in the first load.
6. **The buttons stay real buttons** over the painting, so keyboard and screen reader have all of it.

# Rationale

A picture costs the phone the same whether it shows ten leaves or seven hundred, so the plants can be as rich as the
creatures. One view to build and test instead of two. Light over pictures halves the number of pictures.

# Consequences

- Nobody can turn or enter the garden; nobody could before either, the camera was fixed.
- A new kind or thing is a model in the garden's kit plus a render; a test fails when a picture is missing or too heavy.
- A computer without WebGL now sees the same garden as every other.

# Guidance for agents

- Never draw a plant by hand in SVG, and never put a three.js import in the garden page.
- Files live in `public/garden/` and are kept for good by the offline worker: raise `GARDEN_ART` after a render.
- Never a second picture for night, for a re-read or for a sleep read: use the light and the shared small pictures.
