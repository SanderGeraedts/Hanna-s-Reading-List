---
id: D-0146
title: "One To read bookcase shows the pile, the waiting sleep reads and Someday, and a finish no longer starts a Someday tournament"
description: "The pile, the moonlit shelf of waiting sleep reads and Someday stand in one To read bookcase (Someday leaves the switcher; a small Sleep bookcase keeps sleep reads being listened to or finished); dragging between parts uses the existing moves; the after-finish Someday mini tournament is dropped."
status: Accepted
date: 2026-12-24
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [someday, pile, sleep-reads]
---

# Context

D-0133 split her want-to-read books into the pile and Someday, each on its own bookcase, and
added a mini Someday tournament after every finish. D-0138 capped the pile at 15. On 24 December
2026 Hanna asked (feature-chat, T-0259 and T-0263) to see all her to-read books together and to
be asked less after a finish.

# Decision

- **One To read bookcase** in three parts: the pile on top ("Pile x / 15"), a moonlit shelf with
  the waiting sleep reads, and Someday on paler cloud shelves. Someday leaves the bookcase
  switcher; a small 🌙 Sleep bookcase stays for sleep reads she is listening to or has finished.
- **Dragging between parts** uses the existing patches in `src/lib/someday.ts`; a full pile asks
  the swap question (D-0138). A waiting sleep read dragged off the moonlit shelf takes its whole
  sleep series along, and only if the whole series fits under the cap.
- **No Someday tournament after a finish.** The tournament from the bookcase stays; the
  next-in-series move after a finish (D-0133) stays.
- Nothing saved changes: the split into pile / Someday / sleep is still worked out by D-0133's
  rules from the same two optional fields.

# Rationale

Her choice: one place to see everything she wants to read, and fewer questions after a finish.
Keeping the saved shape means no book moves by itself and the change can be undone in the app.

# Consequences

D-0133's after-finish tournament no longer exists; the rest of D-0133 and D-0138 stands.
