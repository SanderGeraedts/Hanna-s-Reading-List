---
id: T-0134
title: "Make finishing a book a moment: a party, then the rating, then the next book of the series, with extra coins for a rescued book"
description: "A finish she can rate gets a short party that asks nothing (bigger for the last book of a series), then the rating question, then Next: Book N from the read-next rules; finishing a book she had left lying 7+ days while a newer one was started earns 40 extra bookshop coins."
status: Doing
size: full
depends_on: []
decisions: [D-0102, D-0013, D-0064, D-0025, D-0084, D-0091, D-0100, D-0002, G-0019, G-0031]
raised_on: 2026-11-28
done_on: ""
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/294"]
---

# Goal

Group (a) of the queue Hanna agreed on 28 November 2026 (`docs/backlog.md`, "reasons to read
every day and finish books and series"): three ideas that all happen at the moment a book is
finished, built in one pull request to save build minutes. The rules are in D-0102.

1. **The finishing party.** When a finish gets the rating question ("You finished it!",
   `src/lib/ratingAsk.ts`), a short party plays first: confetti (`src/components/Confetti.tsx`),
   her shelf pet cheers, and one line of what the finish earned, naming only what exists now
   (the copies and coins it brought the bookshop, the rescue bonus when it applies, the next
   egg's progress). Then the rating question, as today. Tapping the party skips to the rating.
   The **last book of a series** gets a bigger party: gold confetti and the series' covers
   fanned out. A finish the nightly Storytel sync brought in gets its party the next time she
   opens the app, one book at a time. With reduced motion: a calm glow instead of confetti.
   The party asks nothing and ends by itself, so it is not a pop-up (D-0013).
2. **Next in the series.** After the rating, a series book offers "Next: *<title>*" with
   **Start reading**, or "Next: Book N" with **Add to wishlist** when the next book isn't on the
   shelf. Nothing for the last book, a standalone, a sleep series or a book not out yet. It
   follows the read-next rules (never book 3 before book 2).
3. **The rescued-book shop bonus.** Finishing a book she started before her newest one (not a
   sleep read), which then went at least 7 days in a row without reading, earns 40 extra coins
   in the bookshop. Only coins; nothing on the shelf; no warning when she starts a book.

Sleep reads never count: no party, no bonus, never the "newest book", never offered next.

# Done when

1. `pnpm exec vitest run src/lib` passes, with tests a reader can find by name for:
   - **rescue:** a book started 1 Dec, read 1–3 Dec, nothing 4–12 Dec, another book started
     5 Dec, finished 13 Dec → rescued; the same with only 6 empty days → not rescued; no other
     book started after it → not rescued; the newer book a sleep read (`sleepRead` or its series
     ticked) → not rescued; the finished book a sleep read → not rescued; a finish before
     `SHOP_START` → not rescued; a book with no `started` uses its first `readingLog` day.
   - **shop:** `deriveBookshop` with one rescued finish has `earned` exactly 40 higher than the
     same books without the gap, and the bonus is visible per book (so the party and the shop
     can name it); the rescue number lives in `src/lib/bookshop/numbers.ts`.
   - **next in the series:** books 1–2 of a 4-book series read and book 3 *want* on the shelf →
     book 3, to start; book 3 not on the shelf → "Book 3", to add to the wishlist; book 3 only
     a wish → says it is on the wishlist; book 2 unread when book 1 is finished and book 3 is on
     the shelf → book 2 (or "Book 2"), never book 3; the last book, a standalone, a sleep series
     and a next book not out yet → no offer.
   - **party:** which finishes get a party is exactly `pendingRatings` (plus marking *Read*
     herself); a finish already asked about (`ratingAsked`) gets none; a sleep read gets none;
     the earned line lists only parts with something to say; the last book of a series (every
     book that is out read, 2+ books) is the big party and a middle book is not.
2. A component test shows: marking a series book *Read* plays the party (confetti and the
   earned line), then shows the rating, then the next-book offer; tapping the party jumps to the
   rating; with `prefers-reduced-motion: reduce` no confetti is drawn and the glow and line show;
   a finish that arrived while she was away (a *read* book with an unasked finish) plays its
   party on load, once.
3. `git diff --stat origin/main` on the pull request lists nothing under `deploy/nas/`,
   `src/lib/shelfMerge.ts`, `src/server/shelf.ts`, `.github/`, `netlify/` or `netlify.toml`, and
   `Book` in `src/lib/library.ts` has no new field.
4. `pnpm test`, `pnpm run build` and `pnpm exec harness check` pass.
5. On the deploy preview, in a computer-sized window and at 390 × 844, with demo data: marking
   the middle book of a series *Read* shows the party, the rating and "Next: …"; marking the last
   book of a series *Read* shows the gold party with the series' covers; the bookshop shows the
   rescue bonus for a rescued book (the designer's review confirms the wording and look).
6. Hanna confirms on her phone, after the merge, that finishing a book feels like a party and
   the next book is offered (a human check: it goes on a `Remaining:` line).
7. The designer's checks, on the deploy preview at 390 × 844 and in a computer-sized window:
   - the party card shows `Finished!` (or `Series finished!` with the series' name and fanned
     covers), the book or series name on one line, and an earned line naming only parts with
     something to say (`📚 N copies in your shop`, `🛟 Rescued! +40 coins`, the egg part);
   - it ends by itself (about 4 s, 6 s for a series), ends at once on a tap or Escape, never takes
     focus, never covers the book panel or the phone's bottom sheet, and is read once by a screen
     reader (`role="status"`);
   - after it, the rating row or the panel's Rating field glows once (outlined and still with
     reduced motion), and after *Done* / *Skip* the row shows exactly one of the next-book offers
     of the Design's §5 table, with its words and buttons;
   - **Add to wishlist** opens the usual dialog with the search filled in and adds nothing by
     itself;
   - the bookshop shows a rescue in its day line (`🛟 <title> +40`) and in the *Rescued* list, and
     its note says `Finish a book you left for a week: +40 coins.`;
   - a sleep-read finish shows no party and no offer (unless D-0102 has been changed by then).

# Notes

- **Decision:** D-0102 (the order, which finishes, the earned line, the big party, the rescue
  rule and its 40 coins, the next-book rules). D-0013: the rating question and the next-book
  offer stay in Waiting for you / the book panel, not a dialog; the party asks nothing. D-0064:
  the confetti and its reduced-motion rule. D-0025: the read-next rules and no sleep reads.
- **The bookshop is a pure function of her books** (and her own choices in the log): D-0084,
  D-0091, `deriveBookshop` in `src/lib/bookshop/shop.ts`, its numbers in
  `src/lib/bookshop/numbers.ts`, the stocking plan in `src/lib/bookshop/stock.ts`. The rescue
  bonus is worked out inside that derivation, from the books, counted from `SHOP_START` like
  the copy price (D-0091 §1). Nothing new is saved.
- **Where the code is:** `src/lib/ratingAsk.ts` (`pendingRatings`, `askedPatch`, `lastFinish`);
  `src/components/WaitingCard.tsx` (the "You finished it!" question) and
  `src/components/Dashboard.tsx` (`toRate`); `src/components/BookPanel.tsx` (marking *Read*);
  `src/components/Confetti.tsx` (needs a gold variant); `src/lib/creatures/shelfPet.ts`
  (`finishedToday`, `shouldCheer`); `src/lib/creatures/eggs.ts` (`nextEgg`, for the egg part of
  the line); `src/lib/readNext.ts` (`readNextChoices`), `src/lib/series.ts`
  (`detectSeries`, `seriesGroups`), `src/lib/seriesPage.ts` (`allSeries`, for "every book that is
  out read" and the fanned covers, D-0100); `src/lib/sleepSeries.ts` (`isSleepRead`,
  `sleepReadIds`); `src/lib/upcoming.ts` (`notOutYet`).
- **Later groups add to the party's line,** not to this task: the gold stone (garden path,
  group b), an order filled and the series egg hatching (group c). Build the earned line so a
  part can be added later.
- **Checked:** none of this needs `deploy/nas/`, `src/lib/shelfMerge.ts`, `src/server/shelf.ts`,
  `.github/` or Netlify's settings, and no new field on `Book` (`ratingAsked` already remembers
  each finish). It is group 1 of the guardrails: no Sander needed.
- **Branch:** `T-0134-finishing-a-book` was made from `T-0133-personal-reminder` (which holds the
  backlog this task came from). T-0133 is still being built and also touches
  `src/components/BookPanel.tsx` and `src/routes/index.tsx`. Build on this branch, but **rebase
  it on `main` after T-0133 merges and before opening the pull request**, so the pull request
  carries only T-0134. Push once, when done, to save build minutes.
- **No question raised:** everything here is reversible app code.

# Design

Designed 2026-11-28 for D-0102, with the few words of T-0122 and no explanations (D-0014).
Screens looked at so the new parts fit: the Waiting for you card (the "You finished it!" row with
stars, peppers, *Done* / *Skip*), the book panel (side panel on a computer, bottom sheet on a
phone, its Rating and Spice fields once a book is *Read*), Quick update's **Finished! 🎉**, the
"Badge unlocked" toast (bottom right, closes by itself), the challenge confetti (D-0064), the shelf
pet's hop, the Series page's covers, and the bookshop page (till, Best sellers, While you were
away, the note at the bottom).

## 1. When the party plays

| How the finish happened | Where the party plays | Where the rating then waits |
| --- | --- | --- |
| She sets Status to *Read* in the book panel | Over the shelf; the panel stays open | The panel's Rating field |
| She taps **Finished! 🎉** in Quick update (or drags progress to 100%) | Over the page she is on, once Quick update has closed | Waiting for you |
| The nightly Storytel sync finished it | On the dashboard, the next time she opens the app | Waiting for you |

- **One book at a time.** With several finishes waiting, the earliest plays first. The next plays
  when she has answered the first book's row (*Done*, *Skip*, or its next-book offer closed). What
  she doesn't get to waits for her next visit.
- **Never twice.** A party that has played is remembered on this device (like the pet's
  once-a-day cheer), so a reload doesn't replay it. A finish already asked about (`ratingAsked`)
  never gets one. Nothing new is saved on her shelf.
- **Sleep reads:** see §7.

## 2. The finishing party (one book)

A card at the top of the screen, confetti over the whole page, and the shelf pet's hop when the
shelf is on screen (on the dashboard the pet isn't visible, so no hop there; its usual once-a-day
cheer is unchanged).

```
 [cover]  Finished!
          The Hobbit
 📚 34 copies in your shop · 🛟 Rescued! +40 coins · 🥚 Next egg: 2 more books
```

- **Heading:** `Finished!`; for a re-read `Read again!` (matching the rating row).
- **Title:** as on her shelf, one line, cut with "…" when it doesn't fit (the full title is in the
  screen-reader text).
- **The earned line:** the parts with something to say, joined by ` · `, wrapping to a second line
  on a phone. A part with nothing to say is left out; with no parts, no line.

  | Part | Words | When |
  | --- | --- | --- |
  | Shop copies | `📚 34 copies in your shop` (1: `📚 1 copy in your shop`) | the copies this finish put on sale that day (banked minutes plus the 20 for finishing); left out before `SHOP_START` |
  | Rescue | `🛟 Rescued! +40 coins` | only when the rescue rule holds (D-0102 §5) |
  | Egg | `🥚 Next egg: 2 more books` (the existing `nextEggLine`, any kind) | when there is a next egg |
  | Egg earned now | `🥚 New egg!` | instead of the line above, when this finish earned an egg (it then waits in Waiting for you as now) |

  Later tasks add parts here (a gold stone, an order filled, a series egg), each one more
  `emoji + 2–4 words` in the same line.
- **Look:** the "Badge unlocked" toast's card (solid surface, gold edge, card radius, shadow),
  wider: up to 24rem on a computer. Small cover size. Heading in the accent gold, title in normal
  text, earned line in small text. Readable in every look (D-0087).
- **Where:** centred at the top, just below the top bar. On a computer with the book panel open,
  centred over the part of the window left of the panel, so it never covers the panel. On a phone
  (390 wide): full width minus 1rem each side, at the top, so the bottom sheet and the page bar
  stay uncovered.
- **Movement:** slides down and fades in (0.3 s), stays, slides up and fades out (0.3 s). Confetti
  as the challenge burst (D-0064), its usual colours.
- **How long:** 4 seconds in all; it waits while the pointer is over it.
- **Ending it early:** a tap or click anywhere on the card, or **Escape**, ends it at once and goes
  straight to the rating (§4). It is not in the Tab order and takes no focus: focus stays where she
  was.

## 3. The bigger party: the last book of a series

For the finish that makes every book of the series that is out read (2+ books, not a sleep
series):

```
     [cover][cover][cover][cover][cover]   (fanned like a hand of cards)
              Series finished!
                Wheel of Time
 📚 34 copies in your shop · 🥚 Next egg: 2 more books
```

- **Heading:** `Series finished!`, under it the series' name as on the Series page (cut with "…"
  past 30 characters). The last book's title is not on the card (it is in the screen-reader text
  and on the rating row).
- **Covers:** the series' books on her shelf in series order, fanned: each tilted a few degrees
  more, overlapping, the book just finished on top at the right. At most 7; with more, the first 6
  and the last. A book without a cover shows the app's plain cover.
- **Gold confetti:** the same burst, golds only, a little more of it, a little longer.
- **Movement:** the covers start stacked and fan out over 0.6 s as the card comes in.
- **How long:** 6 seconds; the same ways to end it early.
- **Size:** up to 30rem wide on a computer; full width on a phone, covers at most 56px tall there,
  so the card stays under about a third of the screen.

## 4. Then the rating

The rating question itself doesn't change; the party leads into it.

- **Waiting for you:** the "You finished it!" row is already there under the card (no jump in the
  layout). When the party ends, the row gets a soft gold glow that fades over 1.5 s, scrolled into
  view if it is out of sight. Focus doesn't move.
- **Book panel:** Rating and Spice appear as today when the status becomes *Read*. When the party
  ends, the Rating field gets the same glow, scrolled into view inside the panel (on a phone inside
  the sheet, without changing the sheet's height).
- **Counting it as asked:** *Done*, *Skip*, a rating or spice in the panel (as today), and also
  closing the panel or switching to another book after marking it *Read*, count the finish as asked
  (`askedPatch`), so it doesn't come back in Waiting for you (D-0102 §1).

## 5. Then the next book of the series

Only for a series book with a later book, by the read-next rules (the lowest-numbered book of the
series she hasn't read; never book 3 before book 2).

**Where:** on the dashboard, the book's row in Waiting for you turns into the offer when she taps
*Done* or *Skip* (same place, same cover). In the panel, a small block under Spice, shown as soon as
the book is *Read* (she doesn't have to rate first). Neither is saved: the offer lasts while that
row or panel is on screen. The Series page and *Read the series* still have the next book.

| Next book | Words | Buttons | What the button does |
| --- | --- | --- | --- |
| On her shelf, out, not started | `Next: The Shadow Rising` | **Start reading** · *Not now* | Sets that book to *Reading*, as the status choice does. Dashboard: the row goes, the book shows with what she is reading. Panel: the panel switches to that book, on its Reading tab. |
| Not on her shelf | `Next: Book 4` | **Add to wishlist** · *Not now* | Opens the Add to wishlist dialog she knows, its search filled in with the series' name, the number and the first author (`Wheel of Time 4 Robert Jordan`). Nothing is added until she picks a result; then the offer goes. Closing the dialog leaves the offer. |
| Only on her wishlist | `Next: The Shadow Rising · on your wishlist` (no title known: `Next: Book 4 · on your wishlist`) | *OK* | The offer goes. |
| On her shelf, not out yet, date known | `Book 4 comes out 3 March 2027` | *OK* | The offer goes. |
| Already reading or paused | nothing | | |
| Last book, standalone, sleep series, not out and no date | nothing | | |

- Titles as on her shelf, one line, cut with "…"; the full title is in the button's label
  (`Start reading The Shadow Rising`).
- *Not now* and *OK* only close the offer; nothing is remembered.
- Look: the existing Waiting row (cover button left, text, `btn small` chips, the first button
  primary). In the panel, a field like Rating, labelled `Next`, with the same chips.

## 6. The rescued-book bonus in the bookshop

Only coins, only in the shop: nothing on the shelf, no hint when she starts a book.

- **The till** counts the 40 coins in her total like every coin.
- **While you were away:** the day's coins include them, with the reason after:
  `13 Dec  8 copies, 72 coins · 🛟 The Hobbit +40`.
- **A small list under Best sellers,** only once there is a rescue, newest first, the 5 newest,
  titles on one line cut with "…":

  ```
  Rescued
  🛟 The Hobbit   +40 coins   13 Dec
  ```

- **The note at the bottom** gains one sentence: `Finish a book you left for a week: +40 coins.`
- If an edit to her books means a rescue no longer holds, its line and coins disappear quietly
  (D-0102, Consequences); no message.

## 7. Sleep reads (open question with Hanna)

D-0102 says a sleep read gets no party. Designed so either answer works without a redesign:

- **As decided (no party):** a sleep-read finish goes straight to its rating row, as today. No card,
  confetti, glow or next-book offer; never the bigger party; never a rescue.
- **If Hanna says yes to a party:** the small party (§2), `Finished!` with the copies and egg parts
  only; still never the bigger party, a rescue, a next-book offer or the "newest book". The
  architect records the change to D-0102 first; the developer keeps "which finishes get a party" in
  one function, so the answer is a one-line change.

## 8. Reduced motion (`prefers-reduced-motion: reduce`)

- No confetti, sliding, pet hop or fanning.
- The card simply appears and later disappears, with a calm, still gold glow around its edge (a
  soft shadow in the accent colour); for the bigger party a stronger glow and the covers already
  fanned, still.
- The same words, timing and ways to end it. The rating row or field is outlined in gold, without
  fading, until she touches it or the page changes.

## 9. Keyboard and screen reader

- The card is a polite live region (`role="status"`), read once, without moving focus:
  - one book: `Finished: The Hobbit. 34 copies in your shop. Rescued, 40 coins. Next egg: 2 more books.`
  - series: `Series finished: Wheel of Time. Finished: The Shadow Rising. 34 copies in your shop.`
  - emoji and covers are hidden from it (`aria-hidden`).
- **Escape** ends the party wherever focus is, unless a dialog she opened is on top (then Escape is
  the dialog's).
- There is nothing to do in the card, so keyboard users lose nothing by it not being focusable.
- The offer's buttons are ordinary buttons in the row's Tab order. When the row turns into the
  offer, focus (on *Done* or *Skip*) moves to the offer's first button so it isn't lost. When the
  offer goes, focus moves to the next row's first button, or to the Waiting for you heading when
  nothing is left (as when a row goes today).

## 10. States

| Situation | What she sees |
| --- | --- |
| Long title or series name | Cut with "…" on one line; the full text in the screen-reader line. |
| No cover | The app's plain cover, in the card and in the fan. |
| Phone sideways, small window | The card at the top, at most a third of the height; the fan's covers shrink to fit. |
| Offline | All of it works from the books on the device; **Add to wishlist**'s search says it can't search offline, as it does today. |
| Signed out (demo shelf) | The same, on the demo books. |
| A dialog she opened is on top | The party waits until it closes. |
| Two finishes in a row in the panel | The second party plays after the first ends; never two cards at once. |
| A finish before the shop opened | No copies part, no rescue. |

## Review after the build

Reviewed 2026-11-28 on the deploy preview of #294, in a signed-out browser with a test shelf of
14 books made in the browser only: a middle series book, the last book of a series, a series
whose next book isn't on the shelf, one whose next book is only a wish, one whose next book
comes out later, a Storytel-style finish from yesterday, a book left lying since 12 Nov (the
rescue) and a sleep read. Checked at 1440 × 900, at 390 × 844, at 844 × 390 (phone sideways),
and with `prefers-reduced-motion: reduce`. A recording of the page's changes gave the timings.

**What matches the design**

| Design | Seen |
| --- | --- |
| §1 where it plays | Marking *Read* in the panel: party over the shelf, panel stays open. **Finished! 🎉** in Quick update: the sheet closes, then the party plays. The Storytel-style finish played on the dashboard only, not on the shelf. A reload didn't replay it. A finish already answered got none. The next one waits until the first is answered: after closing the panel, the waiting Storytel finish played on the dashboard. |
| §2 card | `Finished!`, the title on one line cut with "…" (the long Hobbit title), the earned line `📚 29 copies in your shop · 🥚 Next egg: …`, the rescue part `🛟 Rescued! +40 coins` only for the rescued book, `🥚 New egg!` when the finish earned one. The look of the badge card, gold heading. On a computer with the panel open it stays left of the panel; on a phone it is full width at the top and never covers the bottom sheet. |
| §2 ending | Ends by itself (about 4–5 s in the test browser, which runs slowly); stays while the pointer is over it, then ends after the pointer leaves; a tap ends it at once (phone); **Escape** ends it and leaves the panel open. No focus taken; the card is `aria-hidden` and the `role="status"` line says, for example, `Finished: The Great Hunt. 29 copies in your shop. Next egg: 2 h 51 min more reading.` |
| §3 series party | `Series finished!`, `Mistborn`, the three covers fanned with the last one on top, gold confetti (52 bits instead of 34), about 6 s. The screen-reader line starts `Series finished: Mistborn. Finished: The Hero of Ages.` |
| §4 rating | After the card, the panel's Rating field glows once (`rating-glow`), and so does the Waiting for you row on the dashboard; focus doesn't move. Closing the panel after marking *Read* counts the finish as asked: the book was not in Waiting for you afterwards. |
| §5 offers | Panel `Next` field: `Next: The Dragon Reborn` with **Start reading** · *Not now* (Start reading switches the panel to that book, on Reading, status Reading); `Next: Book 2` with **Add to wishlist**, which opens the Wishlist tab with `Throne of Glass 2 Sarah J. Maas` filled in and adds nothing by itself; `Book 2 comes out 3 March 2027` with *OK*. Dashboard: *Done* turns the row into `Next: Words of Radiance · on your wishlist` with *OK*, focus moves to *OK*; after *OK* focus moves to the Waiting for you heading. No offer for the last book, the standalone or the sleep read. |
| §6 bookshop | Till includes the 40; day line `Sat 28 Nov 5 copies, 60 coins · 🛟 The Hobbit, … +40`; the *Rescued* list under Best sellers, the title cut on one line, `+40 coins`, `Sat 28 Nov`; the note says `Finish a book you left for a week: +40 coins.` |
| §7 sleep read | No card, no confetti, no glow, no offer. |
| §8 reduced motion | No confetti or sliding; a still gold edge on the card (stronger for the series, covers already fanned); afterwards the Rating field has a still gold outline. |

**The developer's own choices**

- *Storytel-night finishes party only on the dashboard:* as the design asks. A finish dated
  today plays on any page, so a sync that ran after midnight plays on whatever page she opens.
  That's fine: it is still one party, once. Nothing to change.
- *Leaving the panel counts as rated or skipped:* this is §4 of the design; it works.
- *Party remembered per device:* this is §1 of the design. A finish she answers on one device
  doesn't play on the other, because the answer is saved with the book. Only a finish she hasn't
  answered yet can play once on each device. Fine.

**Differences**

1. **Must fix: phone sideways or a narrow window with the panel open (§10).** At 844 × 390 with
   the panel open, the series card sits at y ≈ 305 (under the tall shelf toolbar and filters), so
   only the tops of the covers show at the bottom of the screen, and it starts 8px past the left
   edge (the beside-panel position works out negative between about 721 and 860 px wide). The
   words aren't visible at all. The design asks for the card at the top, at most a third of the
   height, with the fan's covers shrinking to fit. Keep the card inside the window, near the top,
   at most a third of the height, also when the window is short or narrow.
2. **Must fix: `· on your wishlist` is cut off on a phone (§5).** At 390 wide the dashboard row
   reads `Next: Words of Radiance · on your wis…`. The part that matters is lost; the design
   cuts the *title* with "…", not the words after it. Cut only the title and keep
   `· on your wishlist` visible (or let the line wrap); the same goes for the panel's Next field.
3. *Can stay (polish):* on a phone the earned line wraps in the middle of a part (`Rescued! +40` /
   `coins`, `Next egg: 2 h 51` / `min more reading`). Keeping each part on one line would read
   better, but it isn't required.
4. *Not a difference:* a series whose next book is on the shelf but not out yet gets
   `Series finished!` and then `Book 2 comes out 3 March 2027`. That's D-0102's rule ("every
   book that is out"); worth asking Hanna about if it feels odd to her.

Not checked by eye: the shelf pet's extra hop (the pet is often off screen; the call is in the
code) and the screen reader itself (only the live region's text was read).

**Verdict:** back to the developer for 1 and 2. Then a short re-check of those two at 844 × 390
and 390 × 844.

**Re-check after the fixes (a25c01f, preview rebuilt), 2026-11-28**

1. **Fixed.** At 844 × 390 with the panel open, the series card sits at the top (y ≈ 78), fully
   inside the window and left of the panel. It is 90px tall, under a third of the height, with the
   covers beside the words. The one-book card (the long Hobbit title) is the same: at the top,
   inside the window, the title cut with "…". In a narrow window with the panel open (760 × 600)
   both cards start 16px from the left edge and end before the panel. At 390 × 844 the card is
   still full width at the top and leaves the bottom sheet uncovered.
2. **Fixed.** At 390 × 844 the dashboard row reads `Next: Words of Radia… · on your wishlist`:
   only the title is cut, and the wishlist words stay.
3. **Polish done.** On a phone each earned part stays whole on its own line (`📚 20 copies in your
   shop ·` / `🛟 Rescued! +40 coins ·` / `🥚 Next egg: 2 h 51 min more reading`).

**Verdict:** matches the design. Passed to the tester.

# Test

Tested 2026-11-28 by the tester, on a25c01f (plus two local docs-only commits: the UX re-check
and a backlog note).

**CI (read, not repeated):** run 46183274000 on a25c01f, attempt 1, `checks / checks` success
(`Test Files 235 passed | 2 skipped (237)`, `Tests 2942 passed | 22 skipped (2964)`); the
vitest config has no `retry`, so nothing passed on a retry. `checks / shards` and
`checks / e2e` are skipped because this repository sets no e2e shards (the same on #293); the
Netlify deploy preview is green. `main` has not moved since the branch was rebased.

**Done when, run by me** (clean `pnpm install --frozen-lockfile` after removing `node_modules`):

1. `pnpm exec vitest run src/lib` → `Test Files 150 passed (150)`, `Tests 1976 passed (1976)`.
   Every named case is there by name: rescue (13 Dec rescued, 6 empty days not, no newer book
   not, newer a sleep read not, finished a sleep read not, before `SHOP_START` not, no `started`
   uses the first `readingLog` day), shop (`earned` exactly 40 higher, per book and per day;
   `RESCUE_COINS`/`RESCUE_GAP_DAYS` in `bookshop/numbers.ts`), next in the series (book 3 to
   start, "Book 3" to wish for, on the wishlist, book 2 never book 3, last/standalone/sleep/not
   out → none), party (exactly `pendingRatings` incl. marking Read, `ratingAsked` none, sleep
   read none, only parts with something to say, last book big and middle not).
2. `FinishParty.test.tsx` → 16 passed, including "plays the party (confetti and the earned line),
   then shows the rating, then the next-book offer", "tapping the party jumps to the rating",
   "with prefers-reduced-motion: reduce no confetti is drawn, and the glow and the line show",
   "plays its party on load on the dashboard, once"; `BookshopCard.test.tsx` rescue tests pass.
3. `git diff --stat origin/main -- deploy/nas src/lib/shelfMerge.ts src/server/shelf.ts .github netlify netlify.toml`
   → empty; `git diff origin/main -- src/lib/library.ts` → empty (no new field on `Book`).
4. `pnpm test` → `Test Files 235 passed | 2 skipped (237)`, `Tests 2942 passed | 22 skipped (2964)`;
   `pnpm run build` → `✓ built in 7.25s`; `pnpm exec harness check` → `✓ tasks`, `✓ decisions:
   94 records, index complete, 4 overrules valid`, `✓ engineers`, `✓ generated files: current`.
5. and 7. On the deploy preview (see below) and in the designer's review and re-check above.
6. Hanna's phone check: after the merge (Remaining).

**Flakiness:** the new and affected tests (FinishParty, bookshop, BookPanel, Dashboard, Confetti,
Waiting rows, creatures, AddBook, `src/lib/bookshop`, finishParty, nextInSeries, ratingAsk,
creatures lib: 48 files) five times, shuffled, with 2, 3, 1, 8 and 8 workers → `694 passed (694)`
every run.

**Trying to break it, rules** (a throwaway test file, run and deleted, 18/18 passed):
- rescue: newer book started *before* the old one → not rescued; newer book started on the finish
  day → not; newer book only a wish → not; a re-read counts from its latest start (an old first
  read doesn't make a gap) → not; the same finish day twice in `finished` → one rescue, 40 once;
  an empty shelf and a book with nothing filled in → no rescue, no error; `deriveBookshop([])`
  doesn't throw.
- never book 3 before book 2: book 2 reading → nothing; book 2 paused → nothing; book 2 only a
  wish → "on your wishlist" for book 2; book 2 not out (year only) → never book 3; book 2 missing
  → "Book 2"; book 2 read out of order → book 3; a sleep series → nothing.
- party: a sleep-read finish is never in the queue; a sleep series is never the big party; no
  parts → no line; a 500-character title reads once for a screen reader with no emoji.

**Trying to break it, on the preview** (Chromium, signed out, a test shelf in the browser only:
a 3-book series with book 2 being read since 2 Nov, a Storytel-style finish dated yesterday, a
sleep read finished today):
- Opening the app on the shelf: no party (yesterday's finish waits for the dashboard, the sleep
  read gets none). Dashboard: `Finished! | Storytel Night Finish | 📚 90 copies in your shop ·
  🥚 Next egg: 3 h 00 min more reading`, the status line read once, gone by itself; the sleep read
  has its rating row and no card. Reload → no replay.
- Panel, 1440 × 900: marking book 2 *Read* → `Finished!` with `🛟 Rescued! +40 coins` (it lay
  unread 2–28 Nov while a newer book was started: the rule holds), card left of the panel;
  Escape ended it at once and the panel stayed open; Rating glowed; `Next: Saga Three` with
  **Start reading** (label `Start reading Saga Three`), which switched the panel to book 3,
  status Reading. Marking book 3 *Read* → `Series finished! | Saga`, 3 fanned covers, `🥚 New egg!`,
  no offer after it, ended by itself; *Reading* then *Read* again the same day → no second party.
- 844 × 390 (phone sideways), panel open: series card at x 16–464, y 78–168 (90 px, a third is
  130), the panel starts at x 484: inside the window, nothing covered. A tap ended the card at
  once, panel open, Rating glowed.
- 390 × 844: series card y 169–328, the bottom sheet starts at y 464: not covered.
- Reduced motion: the card has `still`, no slide; series covers already fanned (3); Rating gets
  the still gold outline (`rating-glow-still`).
- No page errors in any run.

**Not checked by me:** the shelf pet's hop by eye and a real screen reader (the designer noted
the same); the bookshop's rescue lines were checked by the designer on the preview and by
`BookshopCard.test.tsx`.

**Worth asking Hanna (not a fault, D-0102's rule):** a series whose only other book is not out yet
gets `Series finished!` after its first book (the designer's point 4).

**Verdict: passed.** Hanna's own check on her phone remains.

# Log

- 2026-11-28 architect: task written from backlog group (a) (next in the series, rescued-book shop bonus, finishing party); D-0102 recorded (party asks nothing and comes before the rating in Waiting for you, the rescue rule with 40 coins inside the bookshop's derivation, next-book offer from the read-next rules, sleep reads never count); nothing touches the hold paths; size full, to the UX designer.
- 2026-11-28 ux-designer: designed (party card and timing, bigger series party with fanned covers and gold confetti, reduced motion, phone and computer placement, rating glow in Waiting for you and the panel, next-book offers, rescue in the bookshop's day line, Rescued list and note; a sleep-read party designed both ways for Hanna's answer); to the developer.
- 2026-11-28 Hanna (via the coordinator): confirmed that finishing a sleep read gets **no party**, as D-0102 says (Design §7, first option); nothing to change in D-0102.
- 2026-11-28 developer: built on the branch rebased on main after #293. Pure rules in `src/lib/` with tests next to them: `bookshop/rescue.ts` (the rescue rule; `RESCUE_COINS` 40 and `RESCUE_GAP_DAYS` 7 in `bookshop/numbers.ts`; `deriveBookshop` adds the bonus to `earned`, per finish in `rescues` and per day in `recent[].rescues`), `nextInSeries.ts` (start / Book N to wish for / on your wishlist / comes out on a known day / nothing, by the read-next rules), `finishParty.ts` (`getsParty` is the one sleep-read switch, `partyFinishes` = `pendingRatings` without sleep reads, the earned line built from parts so later groups can add theirs, the series finale and its fan of at most 7 covers). UI: `FinishParty.tsx` (card with `role="status"` line, 4 s / 6 s, pauses under the pointer, ends on a tap or Escape without closing the panel, waits while a dialog or Quick update is open, remembered per finish on this device, rating glow after; a Storytel finish plays on the dashboard, a finish dated today on any page, the panel book first), gold confetti in `Confetti.tsx`, an extra pet hop per party (`useShelfPet`/`ShelfPet` `party` counter), the Next field in `BookPanel.tsx`, the offer rows in `WaitingCard.tsx` (state in `Dashboard.tsx`, never saved), Add to wishlist opening the wish search filled in (`AddBookDialog` `initialQuery`), and in the bookshop the day line, the Rescued list and the note. Leaving the panel after marking a book Read counts the finish as asked (`usePanelFinish`). Nothing new on `Book`; nothing in `deploy/nas/`, `shelfMerge.ts`, `server/shelf.ts`, `.github/` or Netlify. Check: `pnpm exec vitest run src/lib` → `Test Files 150 passed (150)`, `Tests 1976 passed (1976)`; the new and touched tests (`rescue.test.ts`, `nextInSeries.test.ts`, `finishParty.test.ts`, `FinishParty.test.tsx`, `BookshopCard.test.tsx`) → `Tests 64 passed (64)`, `FinishParty.test.tsx` 3 runs in a row 13/13; `pnpm test` → `Test Files 235 passed | 2 skipped (237)`, `Tests 2939 passed | 22 skipped (2961)`; `pnpm run build` → built; `tsc --noEmit` clean.
- 2026-11-28 developer, for the architect (not fixed here, outside this task): `BookPanel.tsx` takes the wanted tab in the `useState` initialiser and then its mount effect (`useEffect(() => setTab(takeWantedTab() ?? 'reading'), [book.id])`) takes it again, finds it empty and resets to Reading, so Missing details opening a book on Details (T-0129) looks broken, as the T-0133 developer suspected. Not touched by this task (Start reading opens on Reading, the default).
- 2026-11-28 ux-designer: reviewed: fix needed. On the preview at 1440 × 900, 390 × 844, 844 × 390 and with reduced motion, everything matches except two things: (1) phone sideways or a narrow window with the panel open, where the party card ends up below the screen and past its left edge; (2) `· on your wishlist` cut off on a phone. Polish (wrapping inside an earned part) is optional. Back to the developer.
- 2026-11-28 developer: fixed what the UX review sent back. (1) The party card is placed with `left`/`right` 1rem and auto margins (no centring transform), `top` at most 20% of the window height, `max-height` a third of it; with the panel open on a computer it keeps `right: calc(340px + 2.5rem)`, so it can no longer go past the left edge between 721 and 860 px; in a short window (≤ 560 px high) the series fan sits beside the words and the covers shrink to fit. (2) The next-book offer cuts only the title: `· on your wishlist` and `comes out …` are their own element and always show, in Waiting for you and in the panel's Next field. (3) Each part of the earned line stays whole on one line. Measured in Chromium with the stylesheet: at 844 × 390 the card is 16–464 px across, 63–185 px down (a third is 130); at 760 × 600 16–380 px; at 390 × 844 154–331 px down; the wishlist words end inside the panel at every size. Tests: `FinishParty.test.tsx` 16/16, three runs in a row (new: the offer's parts, whole earned parts, the card's placement rules); `pnpm test` → `Test Files 235 passed | 2 skipped (237)`, `Tests 2942 passed | 22 skipped (2964)`; `pnpm run build` built; `tsc --noEmit` clean. Lesson added to `docs/lessons.md`.
- 2026-11-28 ux-designer: reviewed: matches. Re-checked a25c01f on the preview: the party card stays at the top inside the window at 844 × 390 and 760 × 600 with the panel open; `· on your wishlist` stays visible at 390 × 844; earned parts stay whole. To the tester.
- 2026-11-28 tester: passed (CI on a25c01f green on attempt 1; `vitest run src/lib` 1976/1976, `pnpm test`, build and `harness check` pass; affected tests 5× shuffled 694/694; rescue, never-book-3-before-2, sleep-read, reload, reduced motion, phone and phone sideways tried on the preview). Remaining: Hanna confirms on her phone, after the merge, that finishing a book feels like a party and the next book is offered.
