---
id: T-0181
title: "Sail a paper boat for each book she's reading, docking in a harbour when it's finished"
description: "A Paper boats card on the Games page: a calm stream with a folded paper boat per book she's reading (in its cover colours), placed by how far through it she is; a finished book's boat docks in the harbour with the last 10 finished."
status: Done
size: small
depends_on: []
decisions: []
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- **A card on the Games page.**
- **Just sailing**, no race or winner: a paper boat per book she's reading, its position on the
  stream = how far through the book she is.
- **Finished:** the boat docks in a little harbour at the end, moored with the last 10 finished
  books, then quietly sails off.
- Defaults: boats folded in the book's cover colours (pastel); sleep reads not shown (they aren't
  "reading" in the app, T-0145-era rule); tap a boat to see its title; reduced motion = still.
  Nothing new saved.

# Done when

Tests for the boat positions and the harbour list pass; build passes; Hanna tries it on demo data.

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 lead: built directly (branch games-fixes-2026-12-09): src/lib/paperBoats.ts (+ test), PaperBoatsGame (+ test) as a ⛵ card before Book post, never a dot; boats bob gently (still with reduced motion), tap shows the title. Targeted tests 31 passed; `tsc --noEmit` clean. Remaining: Hanna's local check.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
