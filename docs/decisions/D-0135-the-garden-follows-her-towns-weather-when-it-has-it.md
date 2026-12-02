---
id: D-0135
title: "The garden follows her town's real weather when the weather window has it, else its own; today's surprises, visitors and her dog's doings are worked out, never saved"
description: "Garden part 2: with the room's weather window on, a town set and fresh weather, the garden's weather today is her town's sky (clear, cloudy, rain, snow, fog as sun, cloud, rain, snow, mist); otherwise the invented weather of D-0083 §1. Weather surprises, visitors, her dog's doings and the seasonal album are derived from the day, the weather and her books; only device-only seen marks are kept."
status: Accepted
date: 2026-12-02
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [garden, weather, dog, album]
---

# Context

D-0083 §1 gave the garden a weather invented from the date, never fetched. In the garden grill of
29 November 2026 Hanna chose: "Use the real town weather when set (T-0144), else the garden's
weather." Since D-0111 the room's weather window already fetches her town's weather through the
app's own server function (Open-Meteo, free, no key) and keeps it on the device.

# Decision

- **Today's garden weather** is her town's sky when the weather window is on, has a town and its
  weather is fresh (`windowView(...).live`, under three hours old); otherwise the invented weather
  of D-0083 §1. Nothing new is fetched: the garden reuses what the window already has, and it fails
  quietly (no town, offline, stale: the invented weather). Yesterday is always the invented weather.
  A look at another weather (D-0083 §1) still wins over both.
- **Something new each day** (`src/lib/garden/gardenDay.ts`): at most one weather surprise
  (rainbow, puddle with bathing birds, mushrooms, frost patterns), a visitor about one day in three
  (hedgehog at night outside winter, deer, fox cub in spring and summer) and what her dog is doing
  (greets visitors, digs up a treasure, walks the stepping stones, chases butterflies, rolls, naps
  in the sun, rests). Worked out from the day, the weather, the season and the hour; never saved.
- **The garden album** (`src/lib/garden/album.ts`): a picture per finished season of each year,
  redrawn from her books whenever it is opened; only a device-only "seen" mark is stored.
- A treasure her dog digs up is shown in the garden that day and is **not** added to her saved
  toys (that would be a new saved write; the walk toys of D-0123 stay as they are).

# Consequences

- On a device with the weather window on, the garden and its sounds can show rain that the
  invented weather would not; on another device without the window they may differ. Hanna chose
  this.
- Everything is derivable, so the budget and the tests can cover every combination.
