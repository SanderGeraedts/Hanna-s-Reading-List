---
id: T-0214
title: "Show the records' progress and who threw them, in one collapsible Stats section"
description: "Progress bars toward the 180s, big-fish and 9-darter records with a marker at the record's pace, tap a total for who threw them (big fishes stored by draw slots through add_big_fish), and one ▾/▸ Stats section around every stat block, remembered per device, two columns without gaps on a computer."
status: Done
size: full
depends_on: [T-0209, T-0211, T-0212]
decisions: [D-0136, D-0137, D-0139, D-0140]
raised_on: 2026-12-13
done_on: 2026-12-14
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/362"]
---

# Goal

Hanna (13 December 2026), on her prediction bracket:

1. In the 180s, big-fish and 9-darter rows a progress bar toward the record, with a marker at record × matches played ÷ total matches; green at or past the marker, grey behind; the numbers as text ("84 of record 120 · expected 70 by now"), accessible.
2. Tapping a total opens a list inline: 180s the top 5 players (T-0212's data); big fishes each as "player · 170 · vs opponent · round", stored as draw slots through a new add-only MCP tool `add_big_fish(bracket, player, opponent, round)` (the same one again ignored); 9-darters the same way. Empty states "No 180s yet" and the like.
3. One collapsible "Stats" section (a real button with `aria-expanded`, ▾/▸) around every stat block; the choice remembered per device in localStorage; open on wide screens, closed at phone width when nothing is saved; closed, a one-line summary ("16 matches · 84 180s"). Bracket, Score and Latest results stay outside.
4. On a computer the blocks flow in two columns without empty space between them; one column on a phone.

# Done when

Tests for the pace, the text, the big fishes (once, capped, cleaned, the guarantee), add_big_fish, the section (toggle, remembered, closed on a phone, summary) and the lists; the demo on the dev server at desktop and phone width; the worst-case size test under the budget; full vitest + build + `harness check` green.

# Notes

- Storage: `Bracket.fish` as [player slot, opponent slot, round], at most `FISH_MAX` = 40 (a Worlds has had about 20); 9-darters stay in `Bracket.nine`.
- "Matches played" for the marker: matches with that stat in (180s, big fishes), matches with a result (9-darters), the same as the expected total.
- Wording: at or past the pace is "on track", behind is "behind", in the bar's label and the gold 9-darter card alike.

# Design

Each row: the label and the total as one button (▸/▾), a thin bar under it (grey fill, green when on track) with a small white marker, then the text line. The Stats header sits on the page like a card title, the summary muted beside it when closed. On a computer the blocks are CSS columns with `break-inside: avoid`.

# Test

- `src/lib/darts/predictMore.test.ts`: the pace (70 × 2 ÷ 7 = 20), green at or past it, the text, the summary; big fishes once, by slots, capped, cleaned, cleared by a new size; add_big_fish by name or slot, a repeat ignored, the guarantee refusing a removed one.
- `src/components/darts/predict/BracketPage.test.tsx`: the Stats button (open, closed with its summary, remembered, closed at phone width), "No 180s yet" and "No 9-darters yet", the 180s top 5 and the big-fish list opened, the bar's label "180s: 5 of record 30 · expected 4 by now, on track".
- `src/server/bracketMcp.test.ts`: add_big_fish in the tool list, `big_fishes` in list_brackets' legs.
- Worst case (`predictStats.test.ts`, with 40 big fishes added): 28,931 bytes of the 31,744-byte budget.

# Log

- 2026-12-13 Hanna: progress bars and who threw them, approved via feature-chat
- 2026-12-13 Hanna: one collapsible Stats section, remembered per device
- 2026-12-13 Hanna: no empty space between the stat blocks
- 2026-12-13 developer: built the progress rows (bar, pace marker, text, a button opening who threw them), `Bracket.fish` with `addBigFish` and the `add_big_fish` MCP tool (add-only, in the guarantee), the Stats section (`StatsSection`, localStorage `hrl-bracket-stats-open`, closed under 600 px when nothing is saved, summary line) and the two-column flow without gaps; the 9-darter card now says "on track"/"behind" by the same pace as its bar. Looked at the demo on my own dev server (port 3001) at 1280 px and 390 px: the blocks in two columns with no gaps, the doubles board in the Legs block at both widths, "Big fishes 6 · 6 of record 12 · expected 7 by now" with the list open, the 9-darter bar and card both "1 of record 2 · expected 1 by now · on track", closed on the phone as "▸ Stats 20 matches · 166 180s", the Score card only as tall as its table; my dev server stopped (Hanna's on port 3000 left running). Full vitest: 571 files passed (2 skipped), 6853 tests passed (22 skipped); tsc clean; `pnpm run build` built; `harness check`: tasks (181), decisions (130), engineers, generated files all ✓.
- 2026-12-14 lead: Hanna confirmed it works on the live site. Done.
