---
id: D-0130
title: "The world map carries the world challenge: a count line, this year's countries in pastel and pins for her pile; covers stay, numbers only in the two challenge lines"
description: "Where your books are set keeps D-0026's covers, but now shows the country count (\"14 countries · 4 continents\"), this year's Around the world line, a pastel outline on this year's countries and small pins where her pile books are set; the separate Around the world list on the Challenges page goes."
status: Accepted
date: 2026-12-02
decided_by: requester
overrules: []
replaces: [D-0026]
replaced_by: []
resolves: []
tags: [world-map, challenges, covers]
---

# Context

D-0026 kept every number out of the world map block, at Hanna's request, and left any number
there to her. In the grill of 29 November 2026 (`docs/handover-2026-11-29.md`, *Challenges* and
*World map*) she chose: keep the world challenge but move it onto the world map, with no
separate list; each country read lights up in pastel; a badge per new continent; the country
count "14 countries · 4 continents" with a badge at every 10 countries; small pins for books on
her want-to-read pile.

# Decision

- Everything in D-0026 stays (covers in the countries, lands as rows of covers, no counts on the
  map, in hover text, in the list, after the lands, in the map's label or the waiting line),
  except two lines above the map that may hold numbers:
  - the count line: "14 countries · 4 continents", and how many more countries to the next
    country badge (5, 10, 20, 25, 30, 40, 50);
  - this year's world challenge: "Around the world 2026: 5 of 12 countries".
- This year's countries get a pastel pink outline and tint over their covers.
- Books on her pile (want to read, not a wish, never read) with a map country get a small lilac
  pin in that country, and a line "Next trips from your pile: …" names those countries.
- The Around the world card leaves the Challenges page, and its ring leaves the ring row; the
  ring still counts for the challenge badges and the confetti, so nothing she earned goes.
- Country badges at 20, 30 and 40 join 5, 10, 25 and 50. The continent badges (Postcard from …)
  already existed.

# Rationale

Her own choice, which D-0026 left open to her. Two lines above the map keep the picture itself
free of numbers.

# Consequences

- `worldChallenge.ts` gains `mapCount`, `countLine` and `pilePins`; the map test leaves the two
  lines out of its no-digit checks.

# Guidance for agents

- Numbers on the world map block go only in the `.world-count` and `.world-trip` lines; the rest
  of D-0026 still holds.
