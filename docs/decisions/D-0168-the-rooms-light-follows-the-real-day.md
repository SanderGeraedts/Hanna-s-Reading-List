---
id: D-0168
title: "The book room's light follows the real day: evening from when it is really dark, a quiet night from 22:30, and sunlight through the window under a clear sky"
description: "Changes D-0045 §3 and D-0111 §3, §5 and §7: lamp, fairy lights, candles, fire, steam, window and light follow the sun (src/lib/daylight.ts, no place asked) instead of 19:00 to 07:00; the light glides between morning, noon, afternoon, evening and a quiet night (src/lib/roomMoment.ts, the only place with the light's numbers); sun and moon patches lie on wall and floor when the sky is clear in her town, or when no town is picked; bedtime, the summer sounds and the bookshop keep the 19:00 to 07:00 clock. Spines keep at least 80 % of their plain daylight at every hour. Nothing new saved, no light and no picture file added."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [room, bookshelf, look, performance, phone]
---

# Context

Hanna approved the example pictures of the room's new furniture and light on 30 December 2026 ("The rest
looks good", T-0286). She chose that evening starts when it really gets dark, that late in the evening there is
a quiet night of its own from 22:30, and lilac curtains. Until now evening was 19:00 to 07:00 (D-0045 §3), in
June in full daylight and in December two and a half hours after sunset.

# Decision

1. **Dark is when the sun is down**, worked out on the device from the date and the time (`isDark`, T-0275),
   for the Netherlands. No location is asked and no service called.
2. **These follow it** when Day & night is on: the room's light, lamp, shelf lights, fairy lights, candles and
   the glow over the drawing. The fire (its months stay), the mug's steam and hot chocolate, and the window
   without a town follow it too.
3. **These keep the 19:00 to 07:00 clock:** the bedtime tray and pillow, her dog going to sleep, the summer
   evening sounds and the bookshop. They are about her evening, not about the sun.
4. **Morning, noon, afternoon, evening and night are five looks** in `src/lib/roomMoment.ts`; the room always
   mixes two of them, so the light glides. Evening comes in over the last half hour before sunset; the lamp, shelf
   lights, fairy lights, candles, fire, their glow and the shelf's header come on over the last ten minutes of it
   (`lampShare`), so they lift the books while the daylight still goes and nothing jumps at sunset. The sky in the window and the round buttons glide along with them. The quiet
   night glides in round 22:30 and out round 07:00: lower lamp, low flames, a little moonlight.
   Off is one plain light at every hour, as it was.
5. **Sun and moon through the window** are soft patches on floor and wall, never on a spine. They show only
   with the weather window on, when the sky is clear in her town, or when no town is picked, which counts as
   clear; never with clouds, rain, snow or fog, nor while her town's weather isn't known. They
   come and go over about three quarters of an hour, evenly in the brightness she sees, and are gone at sunset
   and sunrise. The weather still
   never changes the room's own light (D-0111 §7).
6. **Spines stay readable** (T-0140): at every hour of the year at least 80 % of the plain light for each spine
   colour, by day 88 %, on phone and computer, in the key light and in shadow; titles stay 4.5:1. The lower fill of
   the fairy lights (`GLOW_DIM`) is gone: the evening look has it built in.
7. **The budgets of D-0045 and D-0111 stay.** All patches of light are one see-through mesh, small on
   purpose. The wide warm glow is painted into the wall's own corner colours: as see-through patches it made
   the frame slower.

# Rationale

The app already worked out when it is dark for the candlelight on the pages. One number per light and look, in
one file, is what lets a test add up the spines' brightness for every half hour of the year.

# Consequences

- In December the lamp and fire are on from about half past four; in June not before ten.
- On a dark winter morning after seven the lamplight is on until sunrise.
- Abroad the light still follows the Dutch sun.
- The one place that says whether they show is `shinesIn` in `src/lib/weather.ts`.

# Guidance for agents

- Read the moment with `roomMoment`, once, in `BookshelfScene`; pass `lamps` (0 to 1), `quiet`, `look` or `hour` down.
- A new light or a changed number goes into `LOOKS`; `roomMoment.test.ts` checks the spines.
- A new patch of light goes into the list of `RoomGlow`, not into a mesh of its own; fade it with `shareOf`, never by
  multiplying its strength: small strengths show far more than their number (0.02 is 38 of 255).
- Room furniture is built with `src/components/soft.ts`: shapes keep their own smooth normals and an index.
