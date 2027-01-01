---
id: D-0176
title: "One winter is one star sky: December goes on into January and February, and the winter belongs to the year it ends in"
description: "The star sky follows the season's own span instead of the calendar year, so Winter 2026–27 is one sky. Its year is the year it ends in (`skyYear`), in the sky, the Night page's season switch, the share picture, the badge, the season story and the year story. Sheep, quilts and the night stage stay per calendar year."
status: Accepted
date: 2027-01-01
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [night, stars, seasons]
---

# Context

The star sky was kept per calendar year, and a year's winter was its January, February and
December. On 1 January 2027 Hanna's winter sky started again from nothing. She said: "That is not
handy as then I will never be able to get a full winter sky."

# Decision

1. **A season's sky runs from its first night to its last.** December, January and February are one
   sky. Spring, summer and autumn don't change.
2. **A winter's year is the year it ends in** (`skyYear` in `src/lib/stars/starSky.ts`): Winter
   2026–27 is in 2027. It reads "Winter 2026–27" wherever its name is shown.
3. **The year story shows the winter that ended in its year**, so December's stars are in the next
   year's story. Hanna agreed to this in the plan.
4. **The Night page's season switch** has one step per winter, before its spring.
5. **Sheep, quilts and the night stage stay per calendar year.** In a winter they follow the day
   the page shows.

# Rationale

It matches the seasons everywhere else (`seasonSpan`, the snow globes of D-0141), and the season
story already looked for a winter in the year it ends in.

# Consequences

January and February 2026 become a sky of their own, Winter 2025–26. Nothing is saved, so every
sky is worked out again from her books. In the season switch a winter is shown as on its last day,
so the flock of 31 December is no longer a step there; it stays in the sheep and quilt albums.

# Guidance for agents

- Ask `skyYear` for a sky's year; never cut it from the date.
- Don't use a season step's year for sheep or the stage.
