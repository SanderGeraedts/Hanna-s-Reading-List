---
id: D-0137
title: "Claude plays along in her prediction brackets through a token-guarded MCP server that can change only Claude's picks and what is still empty"
description: "A /api/bracket-mcp route speaks MCP (JSON-RPC over HTTP) with a bearer token; it reads and saves only games.predict of one account through a secret-guarded hook on the account server; Claude sets its own picks and may fill empty draw slots, open match days, new results and a newer top 32, never anything she entered."
status: Accepted
date: 2026-12-06
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [games, darts, mcp, access, needs-sander]
---

# Context

Hanna (6 Dec 2026) wants to play her darts prediction brackets (T-0170, D-0136) against Claude:
Claude reads her running brackets and puts in its own picks, as one of the bracket's people,
named "Claude". She also wants Claude to help fill in what is still empty (draw names, match
days, real results) and to keep the PDC top 32 up to date when she asks. Hanna says Sander
agreed, 6 Dec 2026; Sander confirms by merging.

Nobody is signed in when Claude calls, so this is new access to her data: it needs two new
secrets and a hook on the account server, which only Sander can set up (D-0003, D-0005, D-0077).

# Decision

1. **The route.** `POST /api/bracket-mcp` on the site speaks MCP over Streamable HTTP in its
   simplest form, hand-written (no new package): one JSON-RPC 2.0 message per POST, one JSON
   answer (`initialize` with protocol `2025-06-18`, `ping`, `tools/list`, `tools/call`;
   notifications get 202; GET is 405). No sessions, no event stream.
2. **Access.** `Authorization: Bearer <token>`, compared in constant time with
   `BRACKET_MCP_TOKEN` on Netlify. Without that variable the route answers 404 and does nothing;
   without `BRACKET_MCP_SECRET` it answers 503. The token is never logged or stored in the
   repository; Hanna keeps it in her Claude setup.
3. **Her data, without her session (D-0003 holds: only the app's server talks to PocketBase).**
   A hook on the account server, `GET`/`POST /api/nightly/bracket-mcp`
   (`deploy/nas/pb_hooks/bracket_mcp.pb.js`), answers only with `BRACKET_MCP_SECRET` (the same
   value on Netlify and on the pocketbase container) and only for the one account named by
   `BRACKET_MCP_ACCOUNT` (a user id or email, on the NAS only). It reads and writes only
   `games.predict` of that account, keeps every other key of `games` and touches no other
   field. It takes JSON only, at most 32 kB, needs a newer `at`, and answers 409 when the value
   changed since it was read (the site then reads again once). It sits under `/api/nightly/`
   because that is the only hook path the server lets through, so `serve.json` doesn't change.
4. **What Claude may change** (all through the pure functions in `predict.ts`, then
   `cleanPredict` and the 24 kB budget, with `at` bumped so her devices take it, newer wins):
   - `set_picks`: only Claude's own pick row; Claude is added as a person when missing and
     there is room (at most 3 others), only between the two known players, not once the
     match's day has started in Amsterdam or its result is in;
   - `set_draw`: names only into empty slots; a country only for a name without one (no
     remembered country, no top-32 country); never a seed, never a resize;
   - `set_match_days`: only for matches whose picks are still open;
   - `set_results`: only for matches with both players known, played (day today or earlier
     when set) and no result yet; never changing or undoing one;
   - `set_top32`: a newer PDC top 32 under `predict.top` (exactly 32 different names with known
     countries, dated from the built-in list's day up to today).
   Reading: `list_brackets` (with empty slots and the current round), `get_round`, `get_top32`.
5. **The guarantee.** Before anything is saved, `keepsHerData` compares before and after: her
   ticks, kept brackets, remembered countries, and per bracket its tournament, size, typed
   names, seeds, results, the days of closed matches, the people (Claude may only be added at
   the end) and every pick row except Claude's must be unchanged; otherwise nothing is saved.
6. **The top 32.** `Predict.top` (optional) is used instead of the built-in `TOP32` in
   `top32.ts` when its `updated` is the same day or newer; otherwise the built-in list. Seeds,
   flags and the Top 32 card follow the list in use; her typed seeds and chosen flags still win.

# Consequences

- Sander sets three values (names only here): `BRACKET_MCP_TOKEN` and `BRACKET_MCP_SECRET` on
  Netlify, `BRACKET_MCP_SECRET` and `BRACKET_MCP_ACCOUNT` on the pocketbase container. Until
  then the route is inert. Removing `BRACKET_MCP_TOKEN` (or the secret) switches it off.
- Anyone holding the token can change Claude's picks and fill empty parts of her brackets, but
  nothing she entered, and nothing outside `games.predict`. A leaked token is replaced by
  setting a new value.
- A device with an unsent older change loses it to Claude's newer save (newer wins, D-0136),
  as with two of her own devices.

# Guidance for agents

- Never widen what the hook reads or writes beyond `games.predict` of the one account, and never
  add a tool that changes her picks, other people's picks, typed names, seeds, chosen flags or
  existing results; any new tool goes through `commit` and `keepsHerData`.
- Never write a token, secret, host name or account id into the repository, a task or a pull
  request; name the variables only.
