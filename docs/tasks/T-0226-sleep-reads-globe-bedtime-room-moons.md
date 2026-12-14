---
id: T-0226
title: "Add sleep-read night pieces to the snow globe, a bedtime look for the room every evening, and moons per month on Stats"
description: "A sleep read adds a glowing night piece to the season's globe; every evening the 3D room gets ready for bed (lamp on, dog asleep in her basket, tea) and a sleep read adds the book on a pillow; a Sleep part on Stats with 12 moons that fill with the month's sleep-read nights."
status: Open
size: full
depends_on: [T-0222]
decisions: [D-0141]
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna (14 December 2026, via feature-chat), parked for the next session with T-0223..T-0225.

- **Snow globe night pieces** (T-0222): a sleep read adds a night piece inside the season's globe (a lit
  window, a lantern, a little moon or stars), softly glowing; derived from the reading data like the
  rest of the globe (D-0141), nothing saved.
- **Bedtime in the room**: every evening (from about 21:00, by the app's existing evening rule) the 3D
  room gets a bedtime look: reading lamp on, her dog asleep in her basket, a cup of tea; on an evening
  with a sleep read, the book also lies on a pillow. Mind the room's draw/triangle budget; reduced
  motion respected.
- **Sleep stats**: a Sleep part on Stats with a row of 12 months, each a little moon that fills with how
  many nights she read to sleep that month (beside the existing Night card).

Not doing: quick 'read myself to sleep' button, favourites/records/night-time stats.

# Done when

- Demo globe with night pieces after sleep reads; the room's bedtime look in the evening (previewable)
  with the pillow book after a sleep read; Stats' moons per month on demo data.
- Readable at 390 px and 1280 px; full vitest + build + `harness check` green; Hanna tries it locally.

# Notes

# Design

To be written by the UX designer when the task starts.

# Test

# Log

- 2026-12-14 Hanna: approved via feature-chat; build in a later session
