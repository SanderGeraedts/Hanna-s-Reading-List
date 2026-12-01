---
id: D-0123
title: "Reading walks follow real routes she picks: a usual reading day is about 8 km, towns send postcards, every route has a badge"
description: "On the first day she picks a route (no default): Dutch coast about 500 km, Camino de Santiago about 800 km, West Highland Way about 150 km, or a route past the countries her books are set in, fixed when picked; a reading day walks 8 km times her pages against her usual day (half to one and a half) times the friendship pace, sleep reads never count, Storytel by estimate; past days are settled into the saved kilometres; reaching a town sends a postcard the app draws, kept in an album; a finished route gives its badge and a trick; one small line in an existing dashboard card."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [dog, walks, map, badges, dashboard]
---

# Context

Hanna (28-29 November 2026): real-world walks with her dog, routes that earn badges, postcards
from towns, only a small line on the dashboard ("More answers", D-0093), and the first route
picked by her on the first day. Saved per D-0120 (`r`, `b`, `s`, `w`, `f`, `y`).

# Decision

1. **Routes.** The app's own list, each with a letter, a name, its real towns in order with the
   kilometres from the start, and its own badge:
   - **Dutch coast**, about 500 km, from Cadzand along the North Sea coast to Den Helder and on
     along the Wadden coast;
   - **Camino de Santiago** (Camino Francés), about 800 km, Saint-Jean-Pied-de-Port to Santiago
     de Compostela (via Pamplona, Burgos, León);
   - **West Highland Way**, about 150 km, Milngavie to Fort William;
   - **Past your books' countries**: the countries her books are set in (as on the existing
     world map), at most 16, in a sensible walking order starting from the Netherlands, about
     120 km per country stop; the countries are fixed when she picks it (`b`), so later books
     don't move the route.
   The UX designer may add at most two more real routes, each with its towns and a badge. Town
   lists and distances are public geography, kept in one data module.
2. **First day.** No default: the first time she opens her dog's panel after this ships, it asks
   her to pick a route; nothing walks on a route before (walks still give friendship, D-0122).
   After a finish she picks the next; a finished route can be walked again (its badge once).
3. **Kilometres.** A reading day walks **8 km × clamp(pages that day ÷ her usual reading day,
   0.5, 1.5) × the friendship pace (D-0122 §5)**. Pages are the darts pages of D-0116 (a
   listen-only or Storytel book by its estimate, never a sleep read; a kept day gives nothing),
   and her usual reading day is the usual pace darts uses. Days after `s` up to yesterday are
   **settled** into `w` with the pace of the moment they are settled, and `s` moves on; today is
   shown live on top and settled tomorrow. A route starts on the day she picks it.
4. **On the map.** Her walk is drawn on the existing world map (`src/lib/worldPath.ts`) as a
   lilac line through the route's towns, a small dog marker where she is, the walked part solid
   and the rest dotted.
5. **Postcards and toys.** Reaching a town sends a postcard, drawn by the app (an SVG picture:
   the town's name, a simple scene for the route, and her dog), shown once as "A postcard from
   <town>!" and kept in an album in her panel; postcards are worked out from `r`, `f`, `b` and
   the kilometres, never saved one by one. Now and then a walk finds a toy (from the app's
   list, at most one a week, worked out from the day), kept in `y` and lying in the room.
6. **Finishing a route.** A small party in her panel, the route's badge in the badges
   collection, a new trick (D-0122 §5), a pastel scarf she wears in the room that day, and
   "Where next?".
7. **Dashboard.** **One small line** inside the Reading today card, no block: "🐾 <name>: 312 of
   800 km · next: <town>", or "🐾 Pick your first walk" before a route; tapping opens her panel.
   Nothing else new on the dashboard.

# Consequences

- Nothing about walks is saved beyond D-0120's keys; the routes are code.
- A change to her usual pace or to a book's pages changes only today and unsettled days, never
  settled kilometres.

# Guidance for agents

- Sleep reads never walk; a kept day never walks.
- Never show more than the one dashboard line.
