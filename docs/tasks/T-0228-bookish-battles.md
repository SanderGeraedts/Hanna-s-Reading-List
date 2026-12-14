---
id: T-0228
title: "Add Bookish Battles: a calm turn-based game where her reader-hero meets a new creature each week, made stronger by a reading skill tree"
description: "A Games page card: turn-based fights (attack, defence, spell, heal) of her felt reader-hero against a new mischievous wild creature each week (only after the last is beaten), harder each time with bosses; a loss rests the hero until tomorrow; skill points from reading days (1), finishes (3), series (10) buy weapons, attack/defence/magic, healing/helpers and outfits; saved with her games."
status: Open
size: full
depends_on: []
decisions: [D-0136]
raised_on: 2026-12-14
done_on: ""
result: []
---

# Goal

Hanna's own idea (14 December 2026, via feature-chat), parked for a later session. Our own game, not a
copy of an existing one.

- **Where**: a new card on the 🎲 Games page; flat felt drawings; phone-friendly.
- **Fights**: calm, turn-based: she picks attack, defence, a spell or healing, then the creature acts. No
  timer or reflexes.
- **Hero**: her own felt reader-hero.
- **Opponents**: new mischievous wild felt creatures (ink goblin, dust bunny, page-eating moth, grumpy
  bookend golem...), each a little tougher; a boss now and then. Her 20 creatures stay friends.
- **Pace**: one new creature per week, but the next only comes once the current one is beaten (it
  waits; she never misses one).
- **Losing**: the hero rests until tomorrow (one try a day after a loss); nothing is lost.
- **Skill points**: reading day 1, finished book 3, finished series 10; sleep reads count as reading days.
  Derived from her reading; only spending is saved.
- **Skill tree**: weapons that change look as they level (bookmark sword, quill wand, hardcover shield,
  ink bow); attack / defence / magic branches (spells like "plot twist" = confuse, "cliffhanger" =
  stun); healing (tea and biscuits) and a helper (a creature friend or her dog) once per fight; outfits
  (knitted cloak, reading-glasses helmet, slipper boots).
- **Saving**: in the `games` field with Bookbinding and Book post (D-0136), same on every device. Measure
  first against the field's budget (brackets already use most of 31 kB, D-0139): if it doesn't fit, stop
  and ask Hanna (alternative offered: this device only).
- **Reward** (second round): a beaten creature is befriended and wanders the village lane, saying a little line when tapped (no building; cottages and shops earned as before; T-0173 village page).
- **Fight length**: 2–4 minutes, about 6–10 turns.
- **Hero look**: chosen once at the start (hair, skin tone, favourite colour); outfits and weapons from the tree change it.
- **Outside the game**: a dashboard card (pinnable like other blocks) with the current creature and the hero's health / rest state.
- **Tricks**: every creature has one special move to learn to answer (dust bunny makes you sneeze = skip a turn, moth eats a spell, ink goblin blinds you).
- **Bosses**: every 5th creature (e.g. Grand Dust Dragon, Moth Queen), two phases: halfway it changes its trick; beating it gives a special outfit piece.
- **Name**: "Bookish Battles" unless Hanna names it otherwise.

# Done when

- Demo: a hero with points beats the first creature, loses to a tough one and must rest until the next
  day; spending points changes weapon and outfit; playable at 390 px.
- Size test for the saved state; full vitest + build + `harness check` green; Hanna tries it locally.

# Notes

# Design

To be written by the UX designer when the task starts.

# Test

# Log

- 2026-12-14 Hanna: her idea, approved via feature-chat; build in a later session
- 2026-12-14 Hanna: second round: befriended creatures wander the village, 2–4 min fights, hero look chosen at start, a dashboard card
- 2026-12-14 Hanna: a trick per creature; a two-phase boss every 5th creature with an outfit piece
