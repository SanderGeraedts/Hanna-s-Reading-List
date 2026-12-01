---
id: D-0118
title: "Darts days and tournaments come from her own darts calendar, read by the app's server, with Monday ticks when it has nothing"
description: "She pastes the secret iCal address of a darts-only Google calendar once; a server function rebuilds the address from its two private parts, reads it (Google's calendar host only, signed in, short timeout, size cap, never logged) and returns only days and tournament windows; it fails quietly. Every event day is a darts day; an event named after a tournament makes it run. A week without calendar days gets a Monday card to tick them. No built-in darts dates at all."
status: Accepted
date: 2026-11-29
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [darts, calendar, server-function, privacy, tournaments]
---

# Context

Hanna first asked for built-in darts dates, then (28 November 2026) for Monday ticks, then for a
darts-only Google calendar whose secret iCal address she pastes once, with the Monday card only
for weeks the calendar leaves empty. Her answers given ahead: tournaments, the countdown and the
darts look's automatic start follow **her calendar** (an event named after the tournament), and
there are no built-in tournament dates. The guardrails allow an outside call that needs no key
of Sander's when it goes through a server function and fails quietly; her own calendar link is
hers, saved in her own record (D-0117 `c`), so nothing needs Sander.

# Decision

1. **The link.** A short guide shows how to make a darts-only Google calendar and copy its
   "Secret address in iCal format". The app accepts only an address of the form
   `https://calendar.google.com/calendar/ical/<id>%40group.calendar.google.com/private-<token>/basic.ics`
   and keeps only `<id>/<token>` (D-0117). Anything else gets a plain "That doesn't look like
   the secret iCal address" and is not saved.
2. **The server function** (`src/server/dartsCalendar.ts`) answers only a signed-in user,
   rebuilds the address itself on `calendar.google.com` (no other host is ever fetched), fetches
   with a 5-second timeout and a 2 MB cap, parses events (all-day and timed; simple
   `RRULE` with `FREQ=DAILY|WEEKLY`, `INTERVAL`, `COUNT`, `UNTIL`, `BYDAY`; anything else is
   read as its first date only) and returns **only** days (`yyyy-mm-dd`, from 400 days ago to
   60 days ahead) and tournament windows. It never logs, returns or stores the address, and on
   any failure returns "no answer", nothing else.
3. **Fails quietly.** Without an answer the app uses the darts days already in `d` (D-0117) and
   the last answer kept on the device; nothing shows an error except a small "Couldn't reach
   your darts calendar" on the Darts page.
4. **Darts days.** Every day with an event in the darts calendar is a darts day. In a week
   (Monday to Sunday) with no calendar day, a card in Waiting for you on Monday (not a pop-up,
   D-0013) asks "Darts this week?" with the seven days to tick; she can change the ticks during
   the week. Darts days get a ✓ on the dashboard and the calendar page. The 20:00 reminder does
   not change.
5. **Tournaments.** An event whose name contains a tournament's name (case-insensitive: Worlds
   or World Championship or World Darts Championship (e.g. "PDC World Darts Championship", added 29 Nov 2026 before merge), Premier League, UK Open, World Matchplay, Grand Prix, Grand Slam,
   Players Championship Finals, European Championship, World Masters, World Cup) makes that
   tournament run; events of one tournament less than 45 days apart are one window (the Worlds
   cross New Year). Formats: a **knock-out** of 32 made-up creature players, its rounds spread
   evenly over the window's darts days, each round her darts pages against her opponent's (its
   pace rising 5 % per round, D-0116 §4), the other matches drawn from a seed of the window;
   the **Premier League** is one match per event night against a creature player (her darts
   pages of the 7 days up to that night), a league table of 8 with 2 points a win, and a final
   night with the top 4. No real players' names.
6. **Countdown and look.** The dashboard's darts line shows "Worlds start in 12 days" from 30
   days before a window; the calendar page marks tournament days. While a window runs the darts
   look is on by itself (D-0119).
7. **Order of Merit.** A year-long ranking against 63 made-up creature players with fixed
   seeded season paces: she earns 1 point a leg, 5 a match, 2^round reached in a tournament and
   25 for a tournament win; it resets on 1 January and keeps her best-ever place (D-0117 `m`).

# Consequences

- Google can change or retire the secret-address format; the feature then goes quiet and asks
  her to paste the link again. Nothing else breaks.
- The pull request names Google Calendar's private iCal feed as the outside service it reads.

# Guidance for agents

- Never fetch a host other than `calendar.google.com`, and never accept a full URL from the
  client: only the two parts, validated against the character set.
- Never put the address, its token or a calendar event's text in a log, an error, a test
  fixture with a real token, the repository or a pull request.
