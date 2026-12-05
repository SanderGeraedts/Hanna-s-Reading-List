---
id: T-0157
title: "Keep Hanna's place in her podcasts, with cassette tapes on the shelf"
description: "Podcasts as a bookmark: a cassette player and tapes on the shelf, Up next per podcast, a dashboard block; plus the shelf switch in one row on a phone."
status: Done
size: full
depends_on: []
decisions: [D-0002, D-0003, D-0107, G-0019]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna listens to 3–5 podcasts and wants the app to know where she is in each (grilled with her on
5 December 2026). Each podcast is a cassette tape stacked beside a small retro cassette player on
the shelf; the player's light glows when a podcast has a new episode she hasn't heard. A tap opens
the podcast sheet: Up next (Heard it / Skip), In order or Newest first per podcast, the episode
list with "I've heard everything up to this one", and Remove (asks first). A Podcasts block on the
dashboard shows Up next per podcast with a Heard button. Podcasts never count in book stats,
goals, badges or the calendar.

Also: the shelf switch (All … Wishlist, seven since 🌙 Sleep) wrapped to two rows on a phone; it
now fits one row at 360 px and wider, and slides sideways on narrower screens.

# Done when

`pnpm test` and `pnpm run build` pass, and Hanna tried it in the local app and said "push".

# Notes

- Saved in the extras entry (D-0107) as one `podcasts` key with its own cleaner and cap (at most
  6 podcasts, under 2.5 kB): `src/lib/podcasts/store.ts`. Nothing changes on the server at
  Sander's home.
- Episodes come from Apple's free podcast directory (iTunes Search API, no key) and the podcast's
  public RSS feed, read by the app's own server (`src/server/podcasts.ts`), https only, no IP or
  local hosts, at most 3 redirects, 12 MB. Everything fails quietly: ticks stay, the list shows a
  note.
- A members-only podcast can be added by its private feed link (stored with her shelf; she
  accepted that it is personal). A podcast that can't be read gets a hand counter.

# Design

Grilled with Hanna (feature-chat + grill-me, 5 December 2026); screenshots checked on phone
(390, 360) and desktop.

# Test

- `pnpm exec vitest run` (all): 480 files passed, 5953 tests passed; one dashboard-layout test
  updated for the new block after Up next.
- `pnpm run build`: built.
- New tests: `src/lib/podcasts/store.test.ts`, `src/lib/podcasts/feed.test.ts`.

# Log

- 2026-12-05 developer: built on branch podcasts-2026-12-05; Hanna tried it locally and said "push".
