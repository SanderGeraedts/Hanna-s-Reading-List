---
id: D-0122
title: "Friendship with her dog only grows: points from six care actions with small daily caps, ten levels, Best friend after a few months"
description: "Walking (a reading day), petting, washing after a muddy walk, brushing, treats and fetch give points up to a daily cap each (13 a day at most); ten levels, Best friend at 900 points (at least 70 days, about four months at a usual pace); each level walks a little faster and some levels teach a trick; Best friend gives a badge, a heart on the collar, the fastest pace and the last trick, and stays forever."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [dog, friendship, rewards]
---

# Context

Hanna (28 November 2026): a friendship heart that only grows, steady and impossible to rush, a
maximum "Best friend" after a few months, not days. Saved per D-0120 (`p`, `d`, `a`).

# Decision

1. **Points only grow.** `p` never goes down: not on days without reading, not when a book is
   removed, not when two devices' copies meet (D-0120 §3).
2. **Six care actions, daily caps** (a day is her local day; the counts in `a` start again when
   `d` is not today):

   | action | how | points | at most per day |
   |--------|-----|--------|-----------------|
   | walk | a reading day with pages or minutes (not only a sleep read, not only a kept day) | 3 | 1 |
   | petting | a stroke of a second or more | 1 | 3 |
   | washing | a bath with bubbles, only while she is muddy | 2 | 1 |
   | brushing | a brush; her coat shines afterwards for the day | 1 | 1 |
   | treats | a treat from her bowl | 1 | 2 |
   | fetch | she throws a toy, the dog brings it back | 1 | 2 |

   At most 13 points a day. Care beyond the cap still makes the dog happy (hearts, wags) and
   gives no points; the panel says so kindly (for example "She loves it! Friendship grows again
   tomorrow."). The walk counts once per reading day, also for a day she didn't open the app
   (counted the next time she does, for the days since the last counted day), never twice.
3. **Muddy.** On a reading day whose garden weather is rain (`src/lib/garden/weather.ts`,
   invented from the date, never fetched) she comes back from the walk a bit muddy (paws and
   belly) until washed that day; the next day she is clean again.
4. **Ten levels.** Thresholds in points: 0, 40, 100, 170, 250, 340, 440, 550, 700, **900 = Best
   friend** (level 10). At the cap every day that is 70 days; at a usual 7-8 points a day about
   four months.
5. **What a level brings.**
   - **Pace:** walking pace × (1 + 0.05 × (level − 1)): 1.00 at level 1, 1.45 at Best friend
     (the cap).
   - **Tricks:** she knows sit, paw and roll over from the start; levels 3, 5 and 7 each teach
     one more; every finished route teaches one more (D-0123); Best friend teaches the last
     trick ("take a bow"), which nothing else gives. The UX designer names the others.
   - **Best friend:** a badge in the badges collection (`src/lib/badges.ts`), a small gold or
     white heart on her lilac collar, the fastest pace and the last trick. The heart then stays
     full forever; care still gives hearts and wags.
6. **Where it shows.** The friendship heart with the level name and a soft bar to the next
   level, in her panel (D-0121 §7); never a number to chase on the dashboard.

# Consequences

- Only `p`, `d` and `a` are saved for friendship; level, pace and tricks are worked out.
- The thresholds are one table in the dog module with a test. Changing them later is a new
  decision and never lowers a level she reached.

# Guidance for agents

- Never take friendship away or show a falling heart.
- Keep the caps: no button, bonus or event gives more than the table allows in a day.
