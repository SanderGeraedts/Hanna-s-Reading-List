---
id: D-0111
title: "A cosy book room: a weather window with her town's real weather, a lilac mug, favourite covers in frames and a fireplace, four more cosy extras kept per device"
description: "Four more cosy extras in the 🎨 panel, kept on the device like the rest of the room: a weather window above the bookcase showing the real weather in a town she types (Open-Meteo's free, keyless forecast and geocoding, through a server function, never the phone's location; on from the start, showing the app's own day/night until a town is set or when the weather can't be fetched); a steaming mug by her current book (pastel lilac with a white heart by default, tea by day, hot chocolate on winter evenings, steam in the evening); up to three of her top-rated covers in small frames on the wall, changing once a day; and a fireplace lit on September–February evenings or when her town is below 8 °C, a still glow with no light on a phone. Their own budget on top of D-0045's."
status: Accepted
date: 2026-11-29
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [room, bookshelf, weather, outside-service, performance, phone]
---

# Context

Hanna agreed this brief on 28–29 November 2026: four more things that make the bookshelf room
feel like a cosy book room. D-0045 set up the cosy extras (reading corner, day & night, plant,
seasonal decorations) as switches in the 🎨 panel, kept on the device, with a performance budget
for her phone. These four follow the same pattern, but three things are new.

**An outside service.** The weather window needs the real weather in her town. The guardrails
(`docs/hanna-guardrails.md`, group 1) allow a free public API that needs no key or login, called
through a server function, failing quietly, and named in the pull request. Open-Meteo
(`api.open-meteo.com` for the forecast, `geocoding-api.open-meteo.com` to turn a town into a
place) is free for non-commercial use, needs no key and no account. No question for Sander is
needed; nothing runs on his server and nothing needs a secret.

**Where the town lives.** The room is kept on the device (D-0022). Keeping the town on the
account would need a new field on the server at Sander's home (group 3). On the device is what
she agreed: on a second device she types it once more.

**Pictures.** D-0045 says the extras bring no pictures of their own. The frames show her
favourite covers, which are pictures. They get their own small allowance here rather than
widening D-0045's budget.

# Decision

1. **New fields on `Room`** (`src/lib/room.ts`), kept in `localStorage` with the rest of the
   room, put back to these defaults by *Reset*; a saved room without a field gets the default:
   ```ts
   weatherWindow: boolean   // default true: day/night until a town is set (Hanna, 29 Nov)
   weatherTown?: { name: string; country?: string; lat: number; lon: number }  // default none
   mug: boolean             // default true
   mugColour: MugColour     // default 'lilac' (a few pastels to choose from)
   frames: boolean          // default true
   fireplace: boolean       // default true
   ```
   They are four switches among the cosy extras in the 🎨 panel (`ROOM_EXTRAS`), not entries in
   the decorations list. The town field and the mug colour sit with their switch.

2. **The weather window** hangs on the wall above the bookcase, right of the middle, so it shows
   on an upright phone too; it never covers a book or T-0138's reading stack.
   - **Her town, typed once.** She types a town in 🎨; the server looks it up with Open-Meteo's
     geocoding and she picks the right one when there are several. The chosen place (name,
     country, latitude, longitude) is saved in the room on this device. The app **never asks
     for or uses the phone's location**.
   - **The weather** comes from Open-Meteo's forecast (`current`: temperature, weather code,
     day or night) through a server function in `src/server/weather.ts`, asked at most once
     every 30 minutes and when the app opens. Only the latitude and longitude are sent; nothing
     is logged or kept on the server.
   - **What it shows:** sun or a clear sky by day, stars by night, clouds, rain running down the
     glass, snow falling, fog as a pale glass; storms count as rain. On a computer the rain and
     snow move; on a phone the window is a still picture of the same weather (D-0045 §7).
   - **Fails quietly.** With no town yet, when the lookup fails, or when the weather is older
     than 3 hours, the window shows the app's own day/night (D-0045 §3, clear sky by day, stars
     by night) and nothing else changes: no error on the shelf. In 🎨 a short line says the
     weather couldn't be found and keeps her town.

3. **The steaming mug** stands next to her current book (the book she is reading that she
   started most recently, not a sleep read when another book is open), all day. It never moves
   a book. With no current book it stands with the reading corner (or, without it, at the end of
   the top shelf's free space). It is pastel lilac with a small white heart by default; she can
   pick another pastel in 🎨. **Tea by day; hot chocolate on winter evenings** (December–February,
   19:00–07:00, the D-0045 clock). **It steams in the evening** (19:00–07:00); by day no steam.
   On a phone the steam is still.

4. **Favourite covers in frames.** Up to **three** small frames on the wall, showing covers of
   her **top-rated books**: the books rated 4½ or 5 stars, or if fewer than three, 4 stars and
   up. Which ones hang is picked **once a day** from the device's date, so the wall changes now
   and then and stays the same through a day. Fewer favourites, fewer frames; none, no frames.
   The covers come through the existing cover route at a small size.

5. **The fireplace** stands on the floor against the wall, on the side of the bookcase away
   from the reading corner. It is **lit** when it is evening (19:00–07:00) in **September to
   February**, or at any hour when the weather window is on, has a town and the weather says
   **below 8 °C**. Otherwise it shows its logs, unlit. On a computer the fire flickers and may
   add **one** small warm light; **on a phone it is a still, emissive glow with no light**.

6. **Their own budget** (on top of D-0045's, which is not widened), measured with
   `pnpm run measure:shelf` at 390 × 844 with 150 and 400 books, all four new extras on against
   all four off, at night with a town and rain (the most to draw):
   - at most **+6 draw calls** a frame and **+0.3 MB** of geometry;
   - picture bytes: at most **3 covers**, together at most **200 KB**; nothing else new;
   - **no extra light on a phone**, day or night; **nothing animates on a phone**;
   - **0 draw calls behind the Dashboard**, as ever.
   An extra that would break this is simplified first and dropped second, said in the task and
   told to Hanna.

7. **The app never changes a switch for her**, and the weather never changes the room's own
   light (that stays D-0045's clock); it only decides what the window shows and whether the
   fire is lit.

# Rationale

Open-Meteo is the free, keyless weather service the guardrails allow, and its geocoding means
the town needs no second service. A town typed once is what she asked for and avoids asking for
the phone's location. Keeping it on the device follows D-0022 and needs nothing from Sander.

All four are on at the start. Hanna said "on, except the weather until I type my town": the
window is there from the start and shows the app's own day/night until she types a town, then the
real weather. (Corrected in place on 29 November 2026, before this record was merged: it first
said the window was off at the start, which misread her answer.)

The window hangs above the bookcase rather than beside it so that it shows on an upright phone,
where the wall beside the case is out of frame (T-0120).

8 °C is roughly where people light a fire; September–February matches the autumn and winter
bands of D-0045's seasonal decorations.

# Consequences

- `Room` grows by six fields; `cleanRoom` reads them with defaults, so every saved room loads.
- A new server function and its test; the pull request names Open-Meteo.
- Screenshots of the shelf must pin the clock and the weather.
- T-0140 (brighter evening, an amber glow layer at night) and T-0138 (a reading stack on top of
  the bookcase) change the same room; the combined version must keep the mug by the current book
  wherever T-0138 puts it, and measure all of them together.

# Guidance for agents

- Read the clock in one place (D-0045); the weather is one more input to that place, never read
  inside a 3D component.
- Never use `navigator.geolocation`. Only a typed town.
- Every outside call through `src/server/weather.ts`, with a timeout, and `null` on any failure.
- Merged geometry with the room's existing materials; covers are the only pictures.
- Measure before and after and put both numbers in the task.
