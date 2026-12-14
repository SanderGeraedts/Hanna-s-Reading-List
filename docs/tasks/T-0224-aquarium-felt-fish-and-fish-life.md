---
id: T-0224
title: "Redraw the aquarium's fish as detailed felt fish of real kinds, with series schools, play and night rest"
description: "Every fish a detailed felt fish (waving fins, stitched scales, bead eyes) of a real kind and a pretty colour, random but fixed per book; same-series fish swim as a school, now and then two play chase or hide in a plant; in the evening the light dims and they rest by the plants. Nothing new saved."
status: Open
size: full
depends_on: []
decisions: []
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna (14 December 2026, via feature-chat), plan approved and parked for a later session ("save").
The aquarium (T-0177, T-0185, `?view=aquarium`) today has felt fish per finished book; she finds them
too flat/simple, too alike and in off colours (from the book covers).

- **Style: detailed felt**, matching the app: separate fins that wave, stitched scales, shiny bead
  eyes, soft shading. Real kinds: clownfish, angelfish, puffer, betta, goldfish, tang, lionfish (and
  similar).
- **Which fish**: random but fixed per book (deterministic from the book's id, the same on every
  device), kind and colour from a pretty palette, not the cover. A 5-star book stays the golden fish.
- **Friends**: fish of the same series swim together as a little school; now and then two fish play
  chase or hide in a plant.
- **Night**: in the evening the light dims and the fish rest near the plants; in the morning they
  wake. Respect reduced motion.
- Unchanged: feeding, tap → open its book, shells, diver, starfish. Nothing new saved.

- **Sleep reads become night creatures** (Hanna, second round): jellyfish, seahorse, lanternfish with a tiny glowing light, moon-coloured ray; random but fixed per book (kind and soft glow colour), like the day fish. Daytime: they float calmly near the bottom and glow softly. Evening: while the day fish rest, they wake up, glow brighter and drift around, so the tank becomes a soft night-light. Replaces the little sleepy fish.
- **Night plants** (Hanna, third round): each month with a sleep read grows a soft glowing sea plant (glowing seaweed) beside that month's normal plant; brighter in the evening with the night creatures.
- **Diver**: a day with a sleep read keeps the 14-days-in-a-row diver going (check whether `readingDays` already counts sleep-read days; if so, nothing changes). Sleep reads stay out of the shells, starfish and castle; they keep counting as half a book for the chest.

Not doing: night versions of the shells, starfish, golden fish or chest; decorating the tank, new sea creatures, greeting, growing up.

# Done when

- A demo tank shows varied felt kinds in good colours and a series swimming as a school; play now and
  then; evening dim and rest (previewable).
- Her real fish keep their books; tapping still opens the book (existing tests green).
- Readable and smooth at 390 px and 1280 px; full vitest + build + `harness check` green; Hanna tries
  it locally before the push.

# Notes

- Pick the time-of-day rule the app already uses for evening (Night page / room day and night).

# Design

To be written by the UX designer when the task starts.

# Test

# Log

- 2026-12-14 Hanna: approved the plan via feature-chat; build in a later session
- 2026-12-14 Hanna: sleep reads as glowing night creatures, awake and brighter at night (feature-chat)
- 2026-12-14 Hanna: night plants for sleep-read months; sleep reads keep the diver going, nothing else (feature-chat)
