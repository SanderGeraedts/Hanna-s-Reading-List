---
id: D-0148
title: "Settings that are not decorating live on one Settings page; the 🎨 room panel keeps the decorating"
description: "`?view=settings` holds every setting (tabs, night mode, Storytel, account, colours, font, reminder, celebrations, holiday, darts, companion, sounds); 🎨 keeps wood, wallpaper, books, decorations, mug and shelf nudges, and its Reset touches only those. Amends the place named in D-0085 §3, D-0128 §1 and D-0119 §2; where each setting is stored does not change."
status: Accepted
date: 2026-12-28
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [settings, navigation, room, darts]
---

# Context

Hanna asked for one page with every setting (T-0274). They had grown in three places: the ☰ menu,
the 🎨 room panel and Darts › More. Three records name such a place: D-0085 §3 (night mode's
choices "in the 🎨 room panel"), D-0128 §1 (the sounds switch "in the 🎨 room panel") and D-0119
§2 (the Darts look "switch in 🎨"). The rest of those records still holds, so none is replaced.

# Decision

1. **⚙️ Settings is a page**, `?view=settings`, with an optional `&section=` for one card (`app`,
   `colours`, `reminders`, `darts`, `room`; an unknown one is ignored). It is not a tab and can't be
   pinned. It opens from ☰, the account menu, ⋯ More, 🎨 and Darts › More.
2. **On it:** the tabs, night mode, Storytel, the account, colours, font, the reading reminder,
   celebrations, the holiday, everything of darts that is a setting, the companion and the calm
   reading sounds. **In 🎨:** only the decorating: wood, wallpaper, the books' look, what stands in
   the room, the mug and the shelf nudges.
3. **This amends only the place** in D-0085 §3, D-0128 §1 and D-0119 §2: read "on ⚙️ Settings"
   there. When each look is on, its default and where it is kept stay as those records say.
4. **Nothing is stored differently.** Device settings stay in this browser and account settings in
   the extras entry; every key and id is the same. The page uses the app's own room and darts
   state, never a second copy.
5. **Reset in 🎨 resets only what 🎨 shows.** Colours, font, night mode and the sounds are kept.
6. **An account setting is shown once her account's data is in**, so an empty field can never
   overwrite what she saved.

# Rationale

One place to look beats three, and decorating is something she does while looking at the room, so
it stays beside it. Changing only the place keeps every earlier choice about how a setting works.

# Consequences

- A new setting has one obvious home, and old links, pinned tabs and arrangements keep working.
- Changing colours no longer happens with the 3D room in view.

# Guidance for agents

- Put a new setting on ⚙️ Settings, in one of the five cards; put a new decoration in 🎨.
- A setting on `Room` that 🎨 doesn't show must be kept by `resetDecorating` in `src/lib/room.ts`.
- Never save a field that was not typed in, and never show account settings before they are known.
- Never call `useRoom`, `useDarts` or `useOwnChallenges` in the page: pass the app's state in.
