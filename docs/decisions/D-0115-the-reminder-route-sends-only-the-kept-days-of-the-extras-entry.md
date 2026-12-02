---
id: D-0115
title: "The nightly reminder route also sends each person's kept days, and nothing else from their challenges"
description: "GET /api/nightly/reminders adds, per subscription, the keptDays of the owner's extras entry (D-0107, D-0110) as `kept`, never the rest of the challenges field; the app's server cleans it with cleanKeptDays and counts kept days in readOn and the streak of the 20:00 reminder. Agreed by Sander on 29 November 2026 (#301); his review and merge, then the Backend image workflow and Watchtower."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [reminder, kept-days, server, nas]
---

# Context

T-0143 keeps the reading days of a removed book as `keptDays` in the extras entry of the
`challenges` field (D-0110). The 20:00 reminder (`src/server/reminders.ts`) reads only each
owner's `books` from the nightly route in `deploy/nas/pb_hooks/reminders.pb.js`, so it misses
kept days: every evening the streak lasts, the reminder counts a shorter streak (or none) than
the app shows (found by T-0143's tester). Fixing it needs the route to send more, which is a
change in `deploy/nas/` and so Sander's (D-0005, D-0077). Hanna asked for it; Sander agreed on
29 November 2026 (recorded on issue #301).

Options: send the whole `challenges` field, send the extras entry, or send only its `keptDays`.

# Decision

1. The route `GET /api/nightly/reminders` adds one field per item: `kept`, the `keptDays` object
   of the owner's extras entry (the entry of `challenges` whose id is `extras`), or `null` when
   there is none or it can't be read. Nothing else from `challenges` leaves the server. A shelf
   or challenges value that can't be read never fails the route: that item gets `null`.
2. The app's server cleans `kept` with `cleanKeptDays`, turns it into a day set
   (`keptDaySet`), and passes it to `readOn` and to the streak in `reminderMessage`
   (`streakBefore`), so a kept day counts exactly as it does in the app (D-0110: it counts as a
   reading day, gives no pages and names no book).
3. An older route that sends no `kept` (before Watchtower has restarted PocketBase) works as
   today: no kept days.

# Rationale

The reminder needs only the kept days. Sending only them keeps what travels over the nightly
route as small as it can be (her treats and own challenges stay where they are), and leaves the
cleaning to the app's server, where it is tested, instead of the hook.

# Consequences

- A pull request held for Sander (needs-sander, waits-for-engineer): his review and merge, then
  the Backend image workflow rebuilds the image and Watchtower restarts PocketBase.
- The app's server and the route can be deployed in either order (§3).

# Guidance for agents

- Keep the route behind the NIGHTLY_SECRET check exactly as it is; add no other field.
- Don't change `src/server/shelf.ts`, `src/lib/shelfMerge.ts` or the migrations.
- Never run the reminder or the route against the real account server; test with fakes.
