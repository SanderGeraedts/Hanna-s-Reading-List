---
id: T-0159
title: "A Someday tournament for a token, and podcast listening in darts"
description: "On the Someday bookcase the tournament plays Someday books (winner to the pile for a token); heard podcast episodes give darts pages against the Bookworm."
status: Done
size: full
depends_on: [T-0157, T-0158]
decisions: [D-0002, D-0107, D-0116, D-0133]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Two asks from Hanna (feature-chat, 5 December 2026):

1. On the Someday bookcase, 🏆 Pile tournament plays her Someday books (she picks 4, 8 or 16 and
   can narrow it like a pile tournament); the winner joins the pile, which uses one add token
   (into the red when she has none, as a hand move does). Other bookcases are unchanged.
2. In 501 against The Bookworm, podcast episodes heard one by one (a Heard tap or +1) give darts
   pages on the day: 5 pages per 15 minutes; no known length counts as 30 minutes. Never doubled on
   a darts night; they count in her usual day, so The Bookworm keeps pace (her choice). Bulk
   catch-up and skips count nothing; an un-tick takes its minutes back. A podcast can't check out.

# Done when

`pnpm test` and `pnpm run build` pass, and Hanna tried it in the local app and said "push".

# Notes

- Listening is saved in the extras entry (D-0107) as one `listen` key: a start day and two
  base-36 characters of minutes per calendar day (about 730 bytes a year, it grows: an architect
  may want to fold old years later), plus the last 20 marks for un-ticks
  (`src/lib/podcasts/listening.ts`). It counts only from when it went live.
- Darts: `DartsDay.podcast`, added by `withPodcastPages` in `useDarts`' 501 pages only (not the
  season, tournaments or the dog); counted in `play501` and the usual-day window.

# Test

- `pnpm exec vitest run --exclude ".claude/**"`: 484 files passed, 5976 tests passed.
- New tests: `src/lib/podcasts/listening.test.ts` (incl. 501 and usual day),
  `src/components/PileTournament.test.tsx`.

# Log

- 2026-12-05 developer: built on branch someday-darts-2026-12-05; Hanna tried it locally and said "push".
