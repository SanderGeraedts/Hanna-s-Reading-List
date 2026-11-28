---
id: D-0109
title: "A calmer dashboard: no Hidden today line, no counts under the title, no Added today, Pick of the day or Today in your world"
description: "Building on D-0093: quiet cards simply hide (no Hidden today line), the plain counts line under the shelf title goes, Added today, Pick of the day and Today in your world leave the dashboard for good, and on a computer a Bookshop tab next to the page tabs opens the shop, as More › Bookshop does on a phone."
status: Accepted
date: 2026-11-28
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [dashboard, today, navigation]
---

# Context

On 28 November 2026 Hanna said the app feels too busy and wordy, the dashboard most of all.
D-0093 made every card show only its today part, with a "Hidden today: …" line naming the
quiet ones, and added Pick of the day and Today in your world; D-0092 kept Added today for days
she adds a book. Under the shelf title a line counts every book by status ("112 books · 3
reading · 65 want to read · 43 read · 1 did not finish"). She chose what goes.

Today in your world was, on a computer, the only way into the Bookshop: the Creatures and Garden
pages have their own tabs at the top, but the shop opens over the dashboard and only the phone's
More menu and that card asked for it.

# Decision

Building on D-0093, which stays in force where this record says nothing; where they differ,
this one wins.

1. **No "Hidden today" line.** A card with nothing to say today hides, and nothing names it
   (replaces D-0093 §1's line). In arrange mode every card still shows, as before.
2. **No counts line under the shelf title** when nothing filters the shelf, on a computer and
   on a phone. These lines stay: "12 of 112 books · …" while a filter is on, the Wishlist
   bookcase's own line, and "An empty shelf, waiting for stories".
3. **Added today, Pick of the day and Today in your world leave the dashboard for good**
   (replaces D-0093 §4, §5 and the Added today half of §7). A saved layout or a star that names
   one of them still loads, without it.
4. **A way in to each of their pages stays on a computer:** the Creatures and Garden tabs at the
   top, as now, and a 🪙 Bookshop tab after them that opens the shop over the dashboard, as
   More › Bookshop does on a phone. The phone's More menu is unchanged.

# Rationale

Fewer lines means a calmer page, and each removed thing either had a home elsewhere (Creatures
and Garden have tabs, the counts can be seen by filtering) or was a nice-to-have she chose to
let go. The Bookshop is the one place that would have lost its door on a computer, so it gets
one where the other pages already are.

# Consequences

- Nothing new is saved and nothing on `Book` changes.
- On a quiet day a card is simply not there; to see it anyway she uses arrange mode.
- Code only used by the three cards and the Hidden today line can go, with its tests.

# Guidance for agents

- Keep the three ids readable in saved layouts (through `OFF_DASHBOARD` in
  `src/lib/dashboardLayout.ts`), so old layouts and stars load without them.
- Don't bring back a line that names hidden cards, or the counts line, without asking Hanna.
- The Bookshop tab is a button, not a page: it does what `BottomBar`'s `onBookshop` does.
