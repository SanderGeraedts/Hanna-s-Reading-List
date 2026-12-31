---
id: D-0175
title: "Now and then one of her worlds answers a book she just finished: worked out from her books, one at a time, and seen is a mark on the device"
description: "About one in three fitting books finished from 1 January 2027 on brings a small scene: an animal of the village reads it aloud, the fish look at it on the sand, or the cat sleeps beside it in the nook. A gold dot on Worlds shows where, until the scene was on her screen for a second. src/lib/worldAnswers.ts knows which book fits and is loaded after the page. A sad or heavy book gives none. Nothing is saved on the shelf."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [village, aquarium, nook, surprise, worlds]
---

# Context

Hanna said "Yes to all three" to the example pictures of T-0295 on 31 December 2026, and picked "about one in three fitting books" and a
gold dot on Worlds. The look and her two picks are hers; what is marked *(team)* is the developer's.

# Decision

1. **Which book, which world.** An animal of the village in the title or genre whose house stands: the village. The sea: the aquarium. Cosy,
   tea, gardens or winter: the reading nook, from 1 January 2027. Otherwise the next that fits, or none. Whole words, in English, Dutch and German.
2. **About one in three**, fixed by the book's id and the finish day. Only books finished from `ANSWERS_FROM` (1 January 2027) on.
3. **Never a sad or heavy book** *(team, the list)*: by genre, title words, description, her own stickers and a few known titles. A book whose
   genres nobody has looked up yet gives none until they are.
   No list knows every sad book, so the playful line is only for a clearly light one (children's, cosy, humour, fairy tale); every other gets a
   gentle line that suits any book.
4. **One waits at most**, without a day or a number, for as long as it takes. What she finishes meanwhile gives none. Seen, it stays that day
   and that visit, and the same reading never gives it again, also not after she corrects its day; a reread may.
5. **Seen is a mark on the device**, per account. Nothing on the shelf changes, so it may be seen once on the phone and once on the computer.
6. **The gold dot** is on Worlds, on the tab inside it, and *(team)* on the village's or the pond's name in the valley. It goes when the scene was in
   sight for a second with nothing over it, or by a press. It is not the red dot of Darts, and nothing asks her to look.
7. **The day** *(team)* is the Dutch one, or the device's own where that is still the day before.
8. **The book is one white picture**; the page lays its cover over it in the colour of her book *(team)*.

# Rationale

- Worked out from her books, every device finds the same without anything new to save, merge or lose.
- A wrong jolly line under a sad book is worse than no surprise, so the list leaves out too much rather than too little.

# Consequences

- A book that is deleted, changed or no longer Read (its finish day stays in it) takes its scene and its dot with it: nothing is stored about it but its key.
- Measured on the built app, phone size, processor slowed down 4 times: 44 fish 22 ms a frame without and 19 ms with the book, 120 fish 31 ms
  with it (the same within what one run differs from the next). The first load grew by 3 kB and has none of the pictures.

# Guidance for agents

- A new word goes in `worldAnswers.ts` with a line in its test. A word that means something else in one of the three languages (beer, das, meer)
  stands with its article.
- Try it on the dev server with `?surprise=all`: every fitting book from 31 December 2026 on brings one. `?surprise=off` ends it.
- A page with a scene needs `data-answers` on what may lie over it; `useSeen` counts anything else as covering it.
- Keep the scene's own layer (`will-change` on `.aq-answer`): without it the swaying plants draw the tinted cover anew.
- Ask Hanna before adding a world, a line, or anything that points at the dot.
