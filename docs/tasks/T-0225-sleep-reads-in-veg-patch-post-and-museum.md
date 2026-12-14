---
id: T-0225
title: "Give sleep reads a moonlit veg bed, a weekly goodnight postcard and a cosy night display in the museum"
description: "Veg patch: a tenth moonlit bed grown only by sleep-read pages, with night vegetables and bedtime recipes (check the extras size first). Book post: the first sleep read of each week brings a goodnight postcard. Museum: a night room with a cosy glass case (lamp, pillow, tea, her aquarium night creatures)."
status: Open
size: full
depends_on: [T-0223, T-0224]
decisions: [D-0002]
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna (14 December 2026, via feature-chat), parked for the next session together with T-0223 (veg
patch felt look) and T-0224 (aquarium felt fish, night creatures for sleep reads).

- **Veg patch** (T-0189, extras key `veg`): a **tenth bed, moonlit** (a moon above it), grown only by
  sleep-read pages (`sleepReadIds` / the reading log). It grows night vegetables (moon melon, glowing
  mushroom, lavender, chamomile...) that cook into a few bedtime recipes (e.g. warm milk with honey).
  Hanna chose its own bed over night seeds in normal beds, knowing the saved space is tight.
  **First** measure the extras worst case (it was ~4.6/5.12 kB for veg, total ~5006/5120 B in T-0198):
  if the bed does not fit, stop and ask Hanna (fallback she was offered: night seeds in normal beds).
- **Book post** (T-0168, `games` field, corkboard cap 30): the first sleep read of each week brings
  one goodnight postcard from a friend, a sleepy animal and a little night wish; it goes on the
  corkboard with the others.
- **Museum** (T-0178): a night room with a cosy glass display case: bedside lamp, pillow, cup of tea and
  her night creatures from the aquarium (T-0224).

Not doing: bookbinding or cover jigsaw sleep touches; other museum night-room items (wall, records,
most-loved book).

# Done when

- Demo: the moonlit bed growing from sleep reads and a bedtime recipe; a demo week with a goodnight
  postcard after its first sleep read; the museum night room with the case.
- The extras and `games` size tests cover the additions; her saved veg and postcards load unchanged.
- Full vitest + build + `harness check` green; Hanna tries it locally before the push.

# Notes

# Design

To be written by the UX designer when the task starts.

# Test

# Log

- 2026-12-14 Hanna: approved the plan via feature-chat; build in a later session with T-0223 and T-0224
