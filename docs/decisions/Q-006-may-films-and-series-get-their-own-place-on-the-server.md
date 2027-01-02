---
id: Q-006
title: "May Hanna's films and series get their own place on the server, next to her books?"
description: "Hanna wants the films and series she watches in the app (T-0318); they need one additive database change, and nothing is built until Sander agrees."
status: Resolved
raised_on: 2027-01-02
raised_by: architect
issue: "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/432"
blocks: []
resolved_by: [D-0177]
tags: [films, storage, needs-sander]
---

# Question

Hanna wants to keep the films and series she watches in the app, each on a shelf of their own, with series ticked off per
episode (T-0318, then T-0319 and T-0320). They have to be the same on her phone and computer, so they must be saved on the
account server. She chose to wait for Sander's answer before anything is built.

Neither present place fits: in `books`, films would mix with every count, badge and goal, and with the merge that protects her
books; `games` (D-0136) holds 64 kB in total and is shared with the darts brackets, Bookbinding, Book post and the garden.

# Options

1. **A place of their own** (recommended): one migration in `deploy/nas/pb_migrations/` that only adds, either a JSON field on
   `libraries` or a collection of its own, loaded and saved apart from the books. The architect chooses the form and size once
   Sander agrees, unless he has a preference. Work for Sander: review and merge that pull request, then check PocketBase after
   Watchtower restarts it. Later: one more thing stored and backed up; no cost, key or account.
2. **In `books`, with a marker:** no migration, but everything that reads her books has to leave films out, and a mistake
   touches the one thing that can't be rebuilt.
3. **Only on the device:** nothing for Sander, but her phone and computer differ, and clearing the browser loses it all.

Still open, and not part of this question: a source for film titles and posters. If the only good one needs an account or key,
that will be asked separately.

# Answer

Resolved on 2027-01-02: **option 1.** Sander answered "LGTM" on pull request #432 (2 January 2027). The form: two collections, one for the titles and one
for her own covers, behind one hook. Recorded in [D-0177](D-0177-films-and-series-are-kept-per-title-in-their-own-collections.md).
