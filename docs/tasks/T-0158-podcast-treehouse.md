---
id: T-0158
title: "A treehouse that grows with every podcast episode Hanna hears"
description: "A Treehouse dashboard block: each episode marked heard one by one adds a piece; after 20 a forest animal moves in and a new tree starts."
status: Done
size: full
depends_on: [T-0157]
decisions: [D-0002, D-0003, D-0107, G-0019]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna asked for a podcast game like the pile's cottage builder (feature-chat, 5 December 2026).
Every episode she marks as heard one by one (a Heard tap, or +1 on a hand counter) adds the next
of 20 pieces to a treehouse; then a forest animal moves in (owl, squirrel, hedgehog, …), the
treehouse joins her forest with the day it was finished, and a new tree starts. Catching up in
bulk and skipping add nothing; un-ticking an episode that earned a piece takes it back. Its own
dashboard block, after Podcasts. It starts empty: only episodes heard after it goes live count.

# Done when

`pnpm test` and `pnpm run build` pass, and Hanna tried it in the local app and said "push".

# Notes

- Saved in the extras entry (D-0107) as one `treehouse` key (`n` pieces, `k` the last 20 marks
  that earned a piece, `f` finish days), with its own cleaner, under 800 bytes:
  `src/lib/podcasts/treehouse.ts`. Nothing changes on the server at Sander's home.
- The podcast change callback carries what it earned (`withPodcasts(x, change, earn)`).
- Not counted in book stats, goals or badges.

# Test

- `pnpm exec vitest run --exclude ".claude/**"`: 482 files passed, 5965 tests passed.
- New tests: `src/lib/podcasts/treehouse.test.ts`; the dashboard-layout test has the new block.
- The drawing checked at 0, 1, 5, 10, 15, 19 and 20 pieces in a screenshot.

# Log

- 2026-12-05 developer: built on branch treehouse-2026-12-05; Hanna tried it locally and said "push".
