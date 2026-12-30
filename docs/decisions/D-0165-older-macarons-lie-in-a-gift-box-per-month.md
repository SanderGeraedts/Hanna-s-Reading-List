---
id: D-0165
title: "The twenty newest macarons stand on the cake stand; every older one lies in the gift box of its month"
description: "No heap and nothing on the cloth: the 20 books finished last stand on the stand, older ones in open cardboard boxes in front of it, one per month, each macaron in exactly one place. A tap opens a box, a tap in it shows the macaron's label. Earlier years follow the same rule; nothing is saved. Adds to D-0164."
status: Accepted
date: 2026-12-30
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [macarons, look, layout]
---

# Context

In a year of more than thirty books the macarons were heaped on the stand's top plate, and the newest lay on the cloth. Hanna, 30 December 2026: "Not a
fan of the crowded top by the macarons". Of the ideas she chose: "Yes do C but I want to see the boxes", and of the pictures: "looks good". The points
marked *(team)* were picked by the UX designer.

# Decision

1. **The stand holds the 20 books she finished last,** nicely spaced, without a heap. With 20 or fewer there are no boxes.
2. **Every older one lies in the box of the month she finished it.** Every macaron is in exactly one place: stand and boxes are together the whole year. A
   month can be split; its box says how many are still on the stand.
3. **Soft pastel cardboard boxes, open,** each month its own colour, with a ribbon, a label with the month and the lid leaning against the back; in neat rows
   with the faces up. A box is as deep as its month is full; at most nine show, and the label then has the number *(team)*.
4. **A tap opens the box** in the app's own pop-up with every macaron in it; a tap on one shows its label there, and `‹` goes back into the box.
5. **An earlier year follows the same rule** *(team)*: its last 20 on the stand, so a year doesn't change when it is over.
6. **Nothing is saved.** It is worked out from her books each time.

# Rationale

Twenty faces can each be seen at real phone size; a heap hides them. A box per month keeps the older ones in sight and says when she read them.

# Consequences

- D-0164 stays true. Its stand model (point 5 there) gets a second use: in the boxes, closed and open.
- The page scrolls in a full year: twelve boxes are four rows of three on a phone.

# Guidance for agents

- Judge the boxes at real phone size too, on light and dark covers.
- A macaron must never be missing or in two places: `shareOut` in `src/lib/macarons.ts` decides it, with a test at every number of books.
- Ask Hanna before changing which macarons stand on the stand.
