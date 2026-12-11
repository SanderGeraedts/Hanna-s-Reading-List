---
id: T-0179
title: "Offer a blind date with a book: a wrapped parcel with a length clue, unwrapped into Up next with a bow"
description: "A 📦 Blind date button next to Make a wish gives one wrapped parcel at a time (only a length clue); unwrapping shows a pile book to accept into Up next with a bow or send back; a finished blind date gets a heart-and-ribbon sticker and a Stats count."
status: Done
size: full
depends_on: []
decisions: [D-0002]
raised_on: 2026-12-09
done_on: 2026-12-11
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/350"]
---

# Decided with Hanna (feature-chat, 9 December 2026)

- **On demand:** a 📦 Blind date button next to Make a wish (`src/lib/wish.ts`); one parcel at a time.
- **Only clue:** length ("A quick one", "A proper doorstop", "about 350 pages").
- **Unwrap:** "Let's read it" → Up next with a little bow; "Not now" → back to the pile, a new
  parcel can be asked at once.
- **Finishing it:** a heart-and-ribbon sticker on the finish card and in the album, and a
  "Blind dates" count on Stats. No tokens or points.
- Defaults: chosen from `readNextChoices` (pile only: no Someday, no sleep reads, no re-reads,
  series in order); a sent-back book doesn't come again for a while; the bow is a new **optional**
  `Book` field (D-0002), so older shelves still load. Nothing on the server.

# Done when

Tests for the pick, the length clue and the sticker pass; build passes; Hanna tries it on demo
data and says it's right.

# Test

- `pnpm exec vitest run --exclude ".claude/**" src/lib/blindDate.test.ts src/components/BlindDateCard.test.tsx`:
  2 files, 24 tests passed (the pick: random from readNextChoices, never Up next, a blind date
  already, the one just sent back or one sent back in the last 30 days; the length clue; the
  sticker and the yearly count; the bow survives `mergeIntoServer` and `mergeBooks`; the sheet:
  only the clue before Unwrap, Let's read it, Not now, reduced motion opens at once, the paper
  still comes off when the page re-renders; the bow in Up next; the sticker on the finish card).
- Full run: `Test Files 531 passed | 2 skipped (533)`, `Tests 6441 passed | 23 skipped (6464)`.
- `tsc --noEmit`: clean. `pnpm run build`: `✓ built`.
- Screenshots on `?demo=1` at 390 px and 1200 px (parcel, unwrapped, Up next with the bow, the
  finish card with the sticker, the Celebrations album's Blind dates page, Stats): looked right.

# Log

- 2026-12-09 lead: grilled with Hanna.
- 2026-12-09 developer: built `src/lib/blindDate.ts` (pick, length clue, sent-back memory, sticker
  and count) with `blindDate.test.ts`; `src/components/BlindDateCard.tsx` (the 📦 sheet: parcel
  with a pastel ribbon and bow, Unwrap, Let's read it / Not now / Another parcel; the paper comes
  off in 0.7 s, at once with reduced motion) with `BlindDateCard.test.tsx`; the 📦 Blind date
  button next to Make a wish (header and ☰ menu); the optional `Book.blindDate` (the day she said
  yes) — shelfMerge.ts passes books whole, so it is saved unchanged, and `merge.ts` (two copies of
  a book) keeps the earlier one; 🎀 on the book in Up next; 💝 on the finish card, a "💝 Blind
  dates" page in the Celebrations album (counted as keepsakes) and a "blind dates" number on Stats
  (shown once there is one). Choices beyond the spec: a sent-back book stays out for 30 days, on
  this device only; when every choice was sent back lately, the one sent back longest ago comes
  rather than nothing; the clue thresholds are under 300 pages / 8 h "A quick one", 550 pages /
  18 h and more "A proper doorstop", else "about N pages" (nearest 50) or "about N hours of
  listening", and "A mystery size" with no length known; the sticker lives in the Celebrations
  album rather than a new album. Note for the architect: if Up next is full and she cancels the
  swap, the book keeps its bow but stays on the pile (and no longer comes as a parcel). Tests: 24
  new pass, full run 6441 passed; build passes.
- 2026-12-10 lead: closed that gap: a bowed book that never reached Up next comes as a parcel
  again when nothing else is left (test added).
  Remaining: Hanna's local check on demo data.
- 2026-12-11 lead: Hanna confirmed it works on the live site. Done.
