---
id: D-0117
title: "Darts settings are one compact 'darts' key in the extras entry, at most 800 bytes"
description: "Nickname, opponent name, chosen flights, kick-off day, darts calendar link (only its two private parts), the darts-look switch, darts days as a yearly bitmap, tournament windows, dartboard swaps, ranking winners and best Order of Merit place ride in one 'darts' key of the D-0107 extras entry with short keys and its own cleaner; worst case about 760 bytes, so the extras stay under 5 kB with full treats and kept days, and nothing needs Sander."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [darts, extras, storage, privacy]
---

# Context

D-0107 lets small settings ride in one extras entry of her challenges (5 kB budget, the whole
challenges field 20 kB), and sketched `darts?: { nickname?, flights?, opponent? }`. D-0110 put
kept days there too and warned that more settings need a new look at the budget first. Darts
(D-0116, D-0118) needs a little more than the sketch: the kick-off day, her darts calendar
link, the darts days that make a game's past stable, tournament windows, dartboard swaps and
ranking winners.

Measured worst case today (the D-0107 test's shapes): her 49 challenges 13,915 bytes; the extras
entry with 20 full treats and 10 full years of kept days 4,131 bytes.

# Decision

1. **One key, short names.** `darts?: Darts` in the extras entry, with its own cleaner
   (`cleanDarts`), cap and round-trip test, added the D-0107 way. Every sub-key is optional;
   unknown sub-keys are dropped.

   | key | holds | rule |
   |-----|-------|------|
   | `n` | her nickname | trimmed, at most 30 characters |
   | `o` | the opponent's name (left out: "The Bookworm") | at most 30 characters |
   | `f` | chosen flights | an id from the app's list, `[a-z0-9-]`, at most 12; left out = pastel rainbow |
   | `k` | kick-off day, the first 501 starts | `yyyy-mm-dd` |
   | `c` | darts calendar | `<calendar id>/<token>`: only the two private parts of the Google "secret address in iCal format", `[A-Za-z0-9._%-]`, at most 100 characters; the server rebuilds the address (D-0118) |
   | `l` | darts look outside tournaments | `1` on; left out off |
   | `d` | darts days | `Record<"yyyy", string>`, the D-0110 bitmap (366 bits, 62 base64 characters), newest 2 years |
   | `t` | tournament windows from her calendar | `Record<"yyyy", string>`: per tournament 4 characters, a letter code, the start day of the year in base 36 (2) and the length in days in base 36 (1); a window longer than 35 days takes 8 characters and keeps its real end date (changed 29 Nov 2026 after testing, before merge: a Premier League must end with its season); at most 64 characters per year, newest 2 years |
   | `b` | dartboard swaps | `Record<"yyyy", string>` of 21 characters (segments 1–20, then the bull): `0` the ready-made goal, else the base-36 index of the swapped-in goal; newest 2 years |
   | `w` | darts ranking winners | `Record<"yyyy", string>`, a book id per year, newest 3 years |
   | `m` | best Order of Merit place ever | whole number 1–999 |

2. **Darts days are fixed once past.** A bit of `d` may change only for today and later days
   (Monday ticks, a calendar change); days before today are not changed by a later calendar
   read, so a past leg stays what it was. Calendar days the app reads are written into `d` for
   the days they cover, so another device or a failed calendar read gives the same games.
3. **Budget.** The `darts` key, serialised, stays under **800 bytes** (worst case about
   760 bytes); the cleaner drops the oldest years of `d`, `t`, `b` and `w` first. With it the
   extras entry stays under 5 kB (about 4.9 kB worst case) and the whole field under 20 kB
   (about 18.8 kB). The D-0107 worst-case test runs with a full `darts` key.
4. **The calendar link is private.** It is never logged, never sent anywhere but to the app's
   own server function, and never shown back in full (the setting shows "Linked ✓" and a way to
   replace or remove it). The cleaner keeps it only in the two-part form.

# Consequences

- No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, the save parts of
  `src/lib/library.ts` or `deploy/nas/`.
- After darts, the extras entry has about 200 bytes left in the worst case. The music practice
  tick (two years, about 0.8 kB) and the dog (with friendship care counts) **do not fit** next
  to 20 full treats: before either is built the architect must make room (for example fewer
  treats, a practice bitmap instead of characters, or a separate field, which needs Sander).
- An old browser tab drops the extras when it saves challenges (D-0107); darts settings written
  in that window can be lost; hourly snapshots hold them.

# Guidance for agents

- Never store a darts game, score or reward: only the keys above.
- Never write the full calendar address, or log any part of `c`.
- A new darts setting needs a new look at this budget first.
