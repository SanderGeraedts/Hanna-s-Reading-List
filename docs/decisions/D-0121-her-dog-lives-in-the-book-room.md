---
id: D-0121
title: "Her dog lives in the book room: one realistic golden retriever girl, lilac things, a daily mood, tricks on a tap, petting on a stroke, and a companion switch"
description: "Only her own dog's breed, a small nearly white-gold golden retriever girl, more realistic than the creatures, whose 3D model alone is made by a Fable agent; lilac collar, leash and basket cushion with pastel accents; sleeps in her basket, trots to the armchair and wags when pages are logged, brings the next book on a finish; happy on reading days, sleepy or longing otherwise, never sad; tap = trick, stroke = petting; toys; a 'Dog or shelf pet' choice in the room panel decides who does the shelf pet's jobs."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [dog, room, 3d, companion]
---

# Context

Hanna's own dog, backlog item "Your dog and reading walks" (28-29 November 2026). She chose:
only her dog's breed, done really well; more realistic than the plush creatures; the Fable
model for the dog's 3D model; pastel things with lilac first; the dog's name typed by her in
the app, never written by the team.

# Decision

1. **One dog, her breed.** A small golden retriever girl with a very light, nearly white-gold
   coat (the model's own colours). No breed picker; she can name her and adjust up to three coat
   colours (D-0120 `n`, `c`). Before she has met her dog, tapping the basket opens "Meet your
   dog": name, colours, done; nothing is saved before done.
2. **More realistic, still friendly.** A real retriever's shape (muzzle, soft drop ears,
   feathered tail and legs, the proportions of a small adult), natural movement (trot, sit, lie,
   sleep curled, tail wag, ear and head tilt). Not plush-like, not the creatures' style.
3. **Who builds what.** A Fable agent (model `fable`) builds **only the 3D model** (geometry,
   materials, and the poses and moving parts the behaviour needs) in its own module; everything
   else (behaviour, care, friendship, walks, UI, tests) is the normal team. This is apart from
   D-0114, which keeps Fable out of the creatures' redesign.
4. **Her things.** Collar, leash and basket cushion in pastel lilac (D-0112's lilac accent);
   bowl, toys, scarf and bath bubbles in the other pastels (pink, mint, baby blue, peach, butter
   yellow). The Best-friend heart (D-0122) is a small gold or white heart on the lilac collar.
5. **In the book room** (the 3D room around the shelf, with the armchair):
   - she has a basket with a lilac cushion and sleeps there when nothing happens;
   - when pages are logged she trots to the armchair and wags, then goes back;
   - when a book is finished she brings the next book in her mouth (the read-next rules,
     `src/lib/readNext.ts`: never book 3 before book 2, never a sleep read), after the finishing
     party (D-0102);
   - a few toys lie around (more come from walks, D-0123);
   - **mood for the day**, from her books: happy and playful on a day she read, a bit sleepy on
     a day without reading yet, longing (looks at the door, perks up when she comes) after two
     or more days without. **Never sad, sulky or reproachful**, in looks or words.
   - **tap = a trick** from the tricks she knows (D-0122 §5); **stroke = petting** (drag over
     her with mouse or finger; a long press on a phone works too): she leans into the hand,
     closes her eyes, wags, sometimes rolls over for a belly rub, and little hearts float up. A
     drag of more than a few pixels is a stroke, never a tap.
6. **Companion choice.** In the 🎨 room panel, one choice "Your companion: Dog / Shelf pet",
   saved in her extras (`m`) so it follows her to every device; left out = the shelf pet, so
   nothing changes until she chooses. The chosen one keeps her company and does the shelf pet's
   jobs: the cheer in the finishing party, the welcome-back greeting and carrying the bookshop
   order note. The other steps back (the creatures stay in their den; the dog stays in her
   basket in the room).
7. **Her full view** is a panel ("<name> and you") opened from the basket (and later from the
   dashboard line, D-0123 §7), not a new tab: friendship, care, tricks, and later the walk, the
   map and the postcard album.
8. **The phone.** The dog keeps the room within the phone budget (T-0031 §10: 60 draw calls and
   20,000 triangles for the scene): the dog with her basket and toys at most **8 draw calls and
   6,000 triangles**, checked by a budget test like the den's; on a phone she mostly rests and
   moves on a tap, a stroke or an event; reduce motion keeps her still apart from a wag;
   rendering stops when the page is hidden (D-0033 §13, D-0040).

# Consequences

- The shelf pet code gets one place that answers "who is the companion?"; the finishing party,
  the welcome card and the bookshop order note go through it.
- No server change; what is saved is D-0120.

# Guidance for agents

- Never write the dog's real name in code, tests, tasks, pull requests or logs.
- Never give the dog a sad, sulky or reproachful look or line.
- Only the 3D model goes to the Fable agent; keep its brief to the model.
