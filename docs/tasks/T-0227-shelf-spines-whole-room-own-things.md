---
id: T-0227
title: "Give the 3D shelf spine titles and worn re-reads, a room to look around in, and her own things to place"
description: "Spine titles (gold foil on hardcovers) and wear that grows with times read; drag to turn around in the room, with a window seat, fireplace and armchair, a collections wall and a dog corner; a starter set of objects plus unlockables to place on shelves and room surfaces, saved on the device only."
status: Open
size: full
depends_on: [T-0222]
decisions: []
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna (14 December 2026, via feature-chat), parked for a later session. Three parts; the architect may
split them into separate tasks.

1. **Nicer books**: title and author readable on the spine (font/colour suiting the cover; gold foil on
   hardcovers). **Worn & loved** by times read: once = fresh, a few re-reads = softened spine, many =
   really worn with creases (deterministic, no new saved data).
2. **Look around the room**: drag/swipe to turn around in place from the middle; tap the bookcase to
   return. The other walls: a window seat (weather and time of day outside), fireplace with her
   armchair, blanket and side table with her current book, a collections wall (darts board, medals,
   year-poster frames, a small "this season" globe; the full globe shelf stays in its own globe room,
   T-0222), and a dog corner (basket, toys, bowl). Keep far walls light on phones (draw/triangle
   budget); reduced motion respected.
3. **Her own things**: a free starter set (plants, candles, bookends, photo frames, a mug) plus objects
   unlocked by reading (series finished, streaks...). Place them on the bookcase shelves and on room
   surfaces (window seat, mantelpiece, side table, floor). Saved **on this device only** (Hanna chose
   this over the nearly full synced extras or asking Sander for room).

Note: placing treasures by books (T-0052 poses, Arrange treasures) already exists; reuse its picking.

# Done when

- Spines show titles; re-read books look worn by count.
- She can turn around to see all four walls; tapping the bookcase returns.
- A candle on a shelf and a plant on the window seat stay after reload.
- Smooth on a phone (renderer counts recorded); full vitest + build + `harness check` green; Hanna
  tries it locally.

# Notes

# Design

To be written by the UX designer when the task starts.

# Test

# Log

- 2026-12-14 Hanna: approved via feature-chat; build in a later session
