---
id: D-0125
title: "Music practice is one tick a day, kept as a yearly bitmap in the extras entry, ticked on the dashboard or at the music corner in the book room"
description: "One 'Practised today' tick per day (any instrument), saved as 'practice' in the D-0107 extras entry: the D-0110 bitmap (366 bits, 62 base64 characters a year), newest 5 years, at most 400 bytes; shown in the Reading today card, Your week and the Calendar page; no streak; the book room gets a music corner (clarinet and oboe on a stand, a music stand) that ticks it with a floating note; no server change."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [music, practice, extras, storage, room]
---

# Context

Hanna asked (28 and 29 November 2026, T-0156) for a daily music-practice tick: one tick,
"🎵 Practised today", whichever instrument (she plays the clarinet and the oboe). It shows on
the dashboard inside an existing card, in Your week on Sundays (days practised) and as a small
🎵 on the Calendar page; there is no practice streak. In the book room a clarinet and an oboe
stand on an instrument stand beside a music stand; tapping it ticks the day, with a floating
note, silent.

D-0107 sketched `practice` as one character per day (about 0.8 kB for two years). D-0117 measured
the extras entry at about 4.9 kB in the worst case after darts and said practice and the dog do
not fit next to 20 full treats. Hanna chose (29 November 2026) to cap her own treats at 10 to
make room for both; that cap is changed by the dog task (T-0154), or by this task if it is built
first.

# Decision

1. **One tick a day.** A day is practised or not; there is no instrument, no minutes and no
   streak. The day is the device's local day, as for the reading log.
2. **Storage.** One more optional key in the D-0107 extras entry: `practice?: Record<"yyyy",
   string>`, each value the D-0110 bitmap (bit *i* = day-of-year *i*, 366 bits, 46 bytes, base64
   without padding, 62 characters). Its own cleaner (`cleanPractice`) keeps only `yyyy` keys from
   2000 to 2100 whose value decodes to exactly 46 bytes, drops all-zero years and keeps the
   **newest 5 years**; serialised, the key stays under **400 bytes** (worst case about 370).
   A round-trip test, the D-0107 way.
3. **Ticking.** Only today can be ticked or unticked: from the dashboard line (a toggle) or the
   music corner (it only ticks; tapping an already ticked stand shows the note again and changes
   nothing). A write takes the extras as they are at that moment (the latest loaded, then the
   device copy, as in D-0110 §3) and sets or clears **only today's bit**, so another device's
   ticks are never undone. Past days are not editable (a new task if she asks).
4. **Where it shows.** A line inside the existing Reading today card ("🎵 Practised today" with
   its tick), no new dashboard card; in the Sunday Your week card "Practised N of 7 days", left
   out when N is 0 (no telling-off, D-0105); a small 🎵 on practised days in the Calendar page.
   No count of missed days anywhere.
5. **The music corner.** A clarinet and an oboe on an instrument stand, and a music stand, in the
   book room: one more cosy extra in the 🎨 room panel (kept per device, on by default, D-0045).
   Their 3D models are made with the Fable model (Hanna's wish); everything else (placing,
   tapping, the floating note) by the normal team. Silent. Light on the phone: the corner adds
   at most 3 draw calls and 3,000 triangles, checked by a budget test.
6. **Budget, with treats at 10.** Worst case after this: treats (10) about 1.7 kB, kept days
   about 0.72 kB, darts about 0.76 kB, practice about 0.37 kB, the entry's filler about 0.1 kB:
   about 3.7 kB, leaving about 1.3 kB of the 5 kB extras budget for the dog (T-0154). The whole
   challenges field stays under 20 kB (about 18 kB before the dog). The D-0107 worst-case test
   runs with a full `practice` key. If the extras must be trimmed, treats go first (oldest first),
   then the oldest practice years; the current year's practice is never trimmed.
7. **Sleep reads** don't matter to the tick itself; they matter only where practice meets
   reading (D-0126).

# Consequences

- No change to `src/server/shelf.ts`, `src/lib/shelfMerge.ts`, the save parts of
  `src/lib/library.ts` or `deploy/nas/`: nothing needs Sander.
- Practice older than 5 years is dropped, and with it that year's golden notes, bandstand and
  practice line in the wrap-up (D-0126, D-0127). Acceptable until 2031; a later task can fold old
  years into a summary if she wants.
- An old browser tab drops the extras when it saves challenges (D-0107); a tick written in that
  window can be lost; hourly snapshots hold it.

# Guidance for agents

- Never store practice anywhere but the `practice` key: not on `Book`, the goals or a new field.
- A write changes only today's bit.
- Re-run the D-0107 worst-case test with a full `practice` key; leave the dog's room free.
