---
id: T-0208
title: "Give every small dartboard a real board's colours"
description: "The darts medals on the shelf, the nook dartboards and the darts bookend lose their pastels for black, cream, red and green, so they can be seen."
status: Done
size: small
depends_on: []
decisions: [D-0119]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/361"]
---

# Goal

Hanna (13 December 2026): the dartboards on the medals etc. are hardly visible in pastel; give them
a real dartboard's colours. The Dartboard card and the room's wall board already had them
(29 November). Now also: the darts-look medals on finished books and the small boards in the nooks
(`dartsMedalMaterial`, the earned ring bright, the others dimmed to 45 %), and the darts bookend
(`dartboardMaterial`, a whole board on a black stand). `PASTEL_BOARD` is gone.

# Done when

Type check and the darts/shelf tests pass; Hanna sees them on the live site.

# Design

Black and cream singles, red and green doubles and trebles, green outer bull, red bull.

# Test

# Log

- 2026-12-13 lead: built (src/components/darts/DartsLook.tsx, ShelfLife.tsx, Board.tsx); tsc clean, darts + shelf tests 84 passed.
- Remaining: Hanna checks the medals, nooks and bookend on the live site.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
