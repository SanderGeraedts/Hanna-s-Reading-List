---
id: T-0172
title: "Let Claude play along in her darts prediction brackets through an MCP server"
description: "A token-guarded MCP server at /api/bracket-mcp: Claude reads her running brackets, sets its own picks as \"Claude\", fills only what is still empty (draw names, match days, results) and can save a newer PDC top 32; a secret-guarded hook on the account server reaches only games.predict of one account."
status: Done
size: full
depends_on: [T-0170]
decisions: [D-0003, D-0005, D-0077, D-0136, D-0137, G-0019, G-0026]
raised_on: 2026-12-06
done_on: 2026-12-09
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/346", "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/349"]
---

# Goal

Hanna (6 Dec 2026) wants to play her darts prediction brackets (T-0170) against Claude. Claude,
as an AI player, reads her running brackets through an MCP server and puts in its OWN picks, as
one of the bracket's people named "Claude". It may also fill in what is still empty (draw names,
match days, real results) and keep the PDC top 32 up to date when she asks. It can never change
anything she entered. Hanna says Sander agreed (6 Dec 2026): a **Needs Sander** change (new
secrets, a new hook on the account server).

# Done when

- `pnpm exec vitest run --exclude ".claude/**"` passes, including
  `src/lib/darts/predictMcp.test.ts`, `src/lib/darts/predictTop.test.ts`,
  `src/server/bracketMcp.test.ts` and `src/server/bracketMcpHook.test.ts`; `pnpm run build` passes.
- After Sander's steps below: `claude mcp list` on Hanna's computer shows the server connected,
  `list_brackets` shows her running bracket, and a `set_picks` call shows up as Claude's picks
  on her bracket page (Hanna confirms).

# Notes

- Tools: `list_brackets`, `get_round`, `set_picks`, `set_draw`, `set_match_days`,
  `set_results`, `get_top32`, `set_top32` (D-0137 §4 has the rules of each).
- Files: `src/routes/api/bracket-mcp.ts` (the route), `src/server/bracketMcp.ts` (JSON-RPC,
  auth, tools, the hook calls), `src/lib/darts/predictMcp.ts` (pure: reading, changing and the
  `keepsHerData` guarantee), `deploy/nas/pb_hooks/bracket_mcp.pb.js` (the hook),
  `deploy/nas/compose.yaml` (the two empty NAS variables), and the top 32 from the data
  (`Predict.top`, `activeTop` in `predict.ts`, `top32.ts`, `TopContext` in the bracket page).
- Variables, names only (G-0026): on Netlify `BRACKET_MCP_TOKEN` and `BRACKET_MCP_SECRET`; on
  the pocketbase container `BRACKET_MCP_SECRET` and `BRACKET_MCP_ACCOUNT` (her user id or email).
- The hook lives under `/api/nightly/`, which the server already lets through: `serve.json`
  does not change.

## Needs Sander

- [ ] Make two long random values (like the NIGHTLY_SECRET one in `deploy/nas/README.md` §9):
      one for `BRACKET_MCP_TOKEN` (Claude's key), one for `BRACKET_MCP_SECRET` (site ↔ NAS).
- [ ] On the NAS: **Apps → reading-list → Edit**, on the **pocketbase** container set
      `BRACKET_MCP_SECRET` (the second value) and `BRACKET_MCP_ACCOUNT` (Hanna's user id or
      email). Save, which restarts the app.
- [ ] On Netlify (production): set `BRACKET_MCP_TOKEN` and `BRACKET_MCP_SECRET`.
- [ ] Merge the pull request (it touches `deploy/nas/`, so it is held for you, D-0077); the
      backend image rebuilds and Watchtower restarts PocketBase with the new hook.
- [ ] After Watchtower: check the PocketBase log shows no hook error, and that
      `POST https://<site>/api/bracket-mcp` without a token answers 401 (not 404 or 503).
- [ ] Give Hanna the token privately (never in the repository, an issue or a pull request).
      On her computer she adds the server to Claude with:
      `claude mcp add --transport http hannas-bracket https://<site>/api/bracket-mcp --header "Authorization: Bearer <token>"`
- [ ] To switch it off later: remove `BRACKET_MCP_TOKEN` on Netlify (or change it to replace a
      leaked one).

# Design

Nothing visible in the app beyond what Claude enters (its picks show as one more person, named
"Claude", like the others) and the Top 32 card, which shows a newer saved list when there is one.

# Test

# Log

- 2026-12-06 developer: built the MCP route, the tools (list_brackets, get_round, set_picks, set_draw, set_match_days, set_results, get_top32, set_top32), the `keepsHerData` guarantee, the account-server hook and the saved top 32 (D-0137); `pnpm exec vitest run --exclude ".claude/**"`: "Test Files  507 passed | 2 skipped (509)", "Tests  6218 passed | 22 skipped (6240)"; `pnpm run build`: "✓ built"; `pnpm exec tsc --noEmit`: no errors. Committed locally on `bracket-mcp`, not pushed.
- Remaining: Sander's steps under *Needs Sander*, then Hanna adds the server to Claude and confirms Claude's picks show on her bracket page.
- 2026-12-09 developer: merged as #346 (Sander set the token and secret on Netlify and the NAS); its title carried `[skip netlify]`, so this docs-only PR deploys it.
  Remaining: check `/api/bracket-mcp` answers 401 without the token, then Hanna adds the server to Claude.
- 2026-12-09 lead: Sander merged #346 and #349 deployed it; Hanna added the server to Claude and confirmed on 9 Dec 2026 that Claude's picks show on her bracket page (Claude has picks for all 64 first-round matches). Done.
