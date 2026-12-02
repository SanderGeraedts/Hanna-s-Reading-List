---
id: D-0129
title: "No Netlify deploy previews; Hanna tries every change in the local app before its pull request"
description: "Deploy previews are switched off on the Netlify site (pull requests build nothing there); only main builds, for production. On Hanna's instance, Claude runs the app on her computer and she tries the change before the pull request is opened and merged."
status: Accepted
date: 2026-12-02
decided_by: engineer
overrules: [G-0018]
replaces: []
replaced_by: []
resolves: []
tags: [hosting, process, cost]
---

# Context

Netlify's free build minutes run out each month (D-0078). D-0078 already skips docs-only builds,
but every pull request that changes the app still built a deploy preview of about 30 seconds and
then a production build when it merged. Of the last 15 deploys before 2 December 2026, 12 were
previews. G-0018 asks for a deploy preview for every pull request, and Hanna's guardrails told
her to check the preview before a change went live. Sander said on 2 December 2026: turn the
previews off, and have Hanna test locally first.

# Decision

- The Netlify site builds no deploy previews: its build setting for pull requests is off
  (`skip_prs`). Only `main` builds, for production. D-0078's ignore command stays for
  production builds.
- On Hanna's instance, before a pull request is opened, Claude starts the app on her computer
  (`pnpm run dev`, http://localhost:3000; with a local PocketBase when the change touches
  sign-in or syncing, as in `docs/hanna-guardrails.md`) and Hanna tries the change there. The
  pull request is opened, and merged once green, only after she says it is right.
- On Sander's instance, the developer runs the app locally as before; the tester checks the
  change in the local app instead of a preview.

# Rationale

Each preview cost build minutes for something the local app shows just as well, and faster.
Trying the change locally before the pull request also means fewer follow-up pull requests,
each of which costs a production build.

# Consequences

- A pull request shows no Netlify check or preview link. The ruleset requires only
  `checks / checks` and the auto-merge workflow waits only for CI and Backend image (D-0077),
  so merging is unaffected.
- Nothing is seen on a real phone over the internet before it goes live; Hanna can open the local
  app on her phone on the same network if she wants, or look at the live site after the merge
  and ask for a follow-up.
- Turning previews back on is one Netlify setting; it needs a new decision that replaces this one.

# Guidance for agents

- Don't turn deploy previews back on, and don't tell anyone to check a deploy preview.
- On Hanna's instance, never open a pull request for a change she hasn't tried in the local app,
  unless it changes nothing she can see (docs, tests) or she says to skip it.
- Never point the local app at the production backend (G-0019).
