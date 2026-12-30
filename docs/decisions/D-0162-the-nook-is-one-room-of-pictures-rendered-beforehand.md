---
id: D-0162
title: "The Reading nook is one real room, made of pictures of 3D toys rendered beforehand, by day and by lamplight, in a wide and a tall layout"
description: "Room, window views, her 60 pieces and her dog are files rendered by a script in the repository, each piece in its own place with its own shadow, in two layouts and two lights; the blanket and wool basket keep their painter and lie in the room as layers; the room has a lamp, rug, table and books of its own that step aside for her pieces; free spots are outlined only while she is placing. No 3D code on the page."
status: Accepted
date: 2026-12-30
decided_by: ux-designer
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [nook, look, performance]
---

# Context

Hanna approved pictures of the nook as a real room (29 December 2026, T-0278): walls, floor, window, warm lamplight,
finished at every stage, never empty, outlines only while placing. Until now it was a felt drawing with dashed spots, and
a separate card with the daybed, blanket and basket. She has 60 pieces in 12 spots, and a phone of 390 px must show all spots.

Three ways to make the pictures were compared: files rendered beforehand, rendering in the browser, and the blanket's
painter. A trial with rough pieces in both layouts gave rooms of 50 to 93 kB and pieces of 2.5 to 27 kB.

# Decision

1. **One room** instead of a corner and a card. The blanket, wool basket and her dog lie in it as layers of their own.
2. **Rendered beforehand** by a script in the repository, from one scene with the approved models and light: the room,
   eight window views, and each piece in its own spot, cut out with its shadow.
3. **Two layouts:** `wide` from 700 px of room for it, `tall` below, each with its own camera and places. All 12 spots, the
   bed and the basket are in view in both.
4. **Two lights,** both rendered. The evening's lamplight always comes from the same point. The painted yarn is
   multiplied by that light in the browser.
5. **The room's own things.** Lamp, rug, side table and floor books stand there until a piece of hers takes that spot, and
   come back when she leaves it empty. The other eight spots look finished when free.
6. **Outlines only while placing.** Outside placing a free spot takes no taps, but stays there for keyboard and screen reader.
7. **Budget.** A visit in one light fetches at most 300 kB (`tall`) or 400 kB (`wide`) of room pictures, all files together
   are at most 4 MB, and nothing of it is in the first load.

# Rationale

Files look the same on every device and cost her phone one small download. Soft lamplight and shadows in the browser
would cost seconds and warmth at every visit. D-0154 lays its night over day pictures; here the lamp is the look itself,
with a warm and a dark side on every piece, which a layer over a day picture can't give.

# Consequences

- Moving a spot, the camera or the light means rendering again; the script writes the places the page uses.
- A new piece is a model and four pictures; a test fails when one is missing, too heavy or hidden behind another.
- Nothing new is saved. The piece `Yarn basket` becomes a lidded `Sewing box`, because of D-0159.

# Guidance for agents

- Never draw a nook piece by hand, and never import three.js in the nook page.
- Never put the granny blanket or the wool basket into a rendered file: they come from her books (D-0157, D-0159).
- Never show an outline or an empty place outside placing.
- Keep the order of `PIECES`: it is what is saved.
- Ask Hanna before changing the look of the room or the number of spots.
