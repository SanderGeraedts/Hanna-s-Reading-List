---
id: D-0145
title: "The Home page is removed, its saved 'home' key is cleared, and her own treats go back to at most 10 waiting"
description: "Replaces D-0143: 🐨 Home (T-0247) is taken out; the 'home' key is no longer kept in the extras entry, so the koala, its leaves and her jobs are cleared on the next save (Hanna's choice); MAX_TREATS goes back to 10 (D-0120 §1), TREATS_KEPT stays 10; EXTRAS_BUDGET stays 5 kB."
status: Accepted
date: 2026-12-24
decided_by: requester
overrules: []
replaces: [D-0143]
replaced_by: []
resolves: []
tags: [extras, treats, home, storage]
---

# Context

On 24 December 2026 Hanna asked to remove the 🐨 Home page (daily household jobs and a koala,
T-0247). D-0143 had lowered her treats from at most 10 to at most 7 waiting to make room for its
`home` key in the extras entry.

# Decision

1. The Home page, its menu tab and its code are removed. An old `?view=home` link opens the
   default page.
2. The `home` key is no longer read, merged or kept: `cleanExtras` drops it, so the koala's name,
   leaves and her jobs are cleared on the next save. Hanna chose this knowing it can't be undone
   (her own content; the server's hourly snapshots still hold the old entry, G-0023).
3. `MAX_TREATS` goes back to 10, as in D-0120 §1. `TREATS_KEPT` stays 10. `EXTRAS_BUDGET` stays
   5 kB: without Home the worst-case chain is the T-0198 one with 10 full treats, which fitted
   before D-0143.

# Rationale

Her choice, about her own content: the room Home took goes back to her treats.

# Consequences

- About 274 bytes plus three treats' worth of the extras entry are free again for treats.
- A device still running the old app may write a `home` key once more; the next save from the
  new app drops it again.

# Guidance for agents

- Don't bring the `home` key back without a new decision on the extras budget.
- Never lower `TREATS_KEPT`: her existing treats must stay.
