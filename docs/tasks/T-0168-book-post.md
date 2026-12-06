---
id: T-0168
title: "Add Book post: wrap finished books for animal friends' wishes"
description: "A Book post card on 🎲 Games: wish cards from villagers and 16 post friends, wrap with paper, ribbon, stamp and seal, post it, get a thank-you postcard; unlocks and collections."
status: Done
size: full
depends_on: [T-0166]
decisions: [D-0002, D-0107]
raised_on: 2026-12-05
done_on: 2026-12-05
result: []
---

# Goal

Hanna grilled this on 5 December 2026 (feature-chat). "Cosy and sweet" with a pretty wrapping
part. Book post is a game on the 🎲 Games page (id `post`, card after Bookbinding), played **any
time** with her **finished books**.

## The post office
- A **village post office**, flat pastel SVG like Packing: a counter, pigeonholes, a scale, a
  red postbox; **three wish cards on a corkboard**; the parcel big on the counter while wrapping.
- If her **post office surprise building** is finished in the village (`surprise.ts`, kind
  `postoffice`), its villager stands behind the counter.
- **Phone: one step per screen**, big buttons, *Next*. Computer: scene and choices side by side.

## Who sends wishes
- Her **villagers who have moved in** (`villagers.ts` `villagersOf`) plus **16 post friends**:
  classic fox, duck, bear, cat (from the start); woodland squirrel, deer, raccoon, frog;
  seaside puffin, otter, crab, turtle; farm sheep, pig, goat, hen.
- **One by one**: start with fox, duck, bear, cat; **every 3 parcels** a new friend writes for
  the first time (≈36 parcels for all 16).
- **She names each friend herself** when they first write (a sweet suggestion ready).
- **Villagers wish by their taste** (Hazel short, Milo series, Basil an author she loves, Rosie
  the season, Olive one that waited long on her pile before she read it, Seb a surprise).
  **Post friends each lean to one kind of wish** (otter audiobooks, bear big fat books, fox
  mysteries, …) with now and then something else.

## Wishes
- **Three wish cards** wait at a time; a new one replaces each one she fills.
- Kinds: **genre & trope** ("something with dragons", "a cosy mystery", "enemies to lovers"),
  **stars & spice** ("one you gave 5 stars", "a little spicy", "no spice please"), **size &
  format** ("a short one", "a big fat book", "an audiobook for my walks"), **when & who** ("one
  you read in the summer", "by an author you love", "the first of a series"). Built from her
  own data (genres, tropes, rating, spice, pages, formats, finish days, authors, series).
- A wish is only made when **at least one** of her finished books fits; **only fitting books
  are offered**. The same book may be sent again, to anyone.
- **Swap a wish: once a day.**

## Wrapping
- **Paper** (kraft, flowers, stars, stripes, polka dots, gingham, botanical, marbled, maps, …
  10 in all) plus **the season's paper** always as a bonus: snowflakes/holly in winter, blossom
  in spring, lemons in summer, leaves in autumn, something extra for Christmas and Sinterklaas.
- **String or ribbon** with a bow (twine, red, pink, gold, blue, lace: 6).
- **A stamp** from her sheet and a **wax seal** (wax colour always free).
- **Post it**: drag or tap the parcel **into the red postbox**; a soft thunk, then the postcard
  flutters onto the counter.

## Unlocks and collections
- Start: **kraft + 2 papers, twine, 4 stamps**. **Every second parcel one new thing**, taking
  turns: a stamp, a paper, a ribbon (24 stamps: flowers, birds, books, seasons, the village;
  ≈64 parcels for all).
- Collections that can be complete: **post friends (16), stamps (24), papers (10), ribbons (6)**.
  When one completes, **only the dashboard** shows a line ("🎉 Every stamp in Book post
  collected, time to ask for a new batch") until she taps **Got it** (saved). No pop-up.

## Postcards
- After posting, a **thank-you postcard**: front a little flat drawing of **the animal at home**
  holding the parcel; back **a mix** of a line about her book ("Dot loved The Night Circus!") and
  a little scene from their day, each animal in their own voice.
- Postcards collect in a **postcard album** in the game; **the newest 12 stay** (Hanna changed 30 to 12 on 5 December 2026, so Bookbinding fits in her saved extras too). Tap one: it
  **flips over** to show the message, the stamp and seal used, and which book it was.

## Elsewhere
- The **Albums page** gets a **Postcards** album.
- **Dot** on the Games card and the dashboard's Games line **only when a new post friend writes
  for the first time** (until she has named them / opened Book post). Nothing else outside
  Games and Albums.
- The games' pop and chime (`src/components/games/gameSound.ts`) when her sounds are on.

# Done when

- Tests for the logic in `src/lib/` (wishes only when a book fits, friend arrivals, unlock
  turns, swap once a day, newest 12 postcards (Hanna, 5 Dec: was 30), seasonal paper, saved data cleaning, collection
  lines) and a page test pass; `pnpm test` passes.
- The saved extras with Book post **and** Bookbinding (T-0167) full stay under `EXTRAS_BUDGET`
  next to the other keys at realistic sizes (test it).
- Hanna tries it in the local app and says it's right.

# Notes

- Saved in her extras like the walled garden and Packing (`extras.ts`, `OwnChallenges.tsx`,
  `index.tsx`); compact (indexes into fixed lists, short book keys).
- No new fields on `Book`.

# Design

As above (from the grill). UX review after the build.

# Test

- `pnpm exec tsc --noEmit -p .`: no errors.
- `pnpm exec vitest run --exclude ".claude/**"` (whole suite, 5 Dec 2026): `Test Files 496 passed | 2 skipped (498)`,
  `Tests 6087 passed | 23 skipped (6110)`.
- New tests: `src/lib/bookPost/store.test.ts` (friend arrivals, unlock turns, collection lines and Got it,
  swap once a day, postcards packed small, cleaning, merging, round trip through the extras),
  `src/lib/bookPost/wishes.test.ts` (every wish kind from her own data, wishes only when a book fits,
  only fitting books offered, leanings and villager tastes, board, swap, posting, unlocks, new friend,
  postcard words, the season's paper), `src/lib/bookPost/budget.test.ts`,
  `src/components/games/BookPostGame.test.tsx` (name four friends, wrap and post a fitting book, flip
  the postcard, swap once a day, the new-friend line, the Got it line), plus updated
  `games.test.ts`, `albums.test.ts`, `AlbumsPage.test.tsx` and `colours.test.ts` (Book post text on cream).
- Budget test output: `Book post at its most: 605 bytes`; `extras: others 4200 B + Book post 613 B +
  Bookbinding 258 B = 5071 B of 5120 B (49 B to spare)`.

# Log

- 2026-12-05 architect: grilled with Hanna, all choices above are hers unless marked otherwise.
- 2026-12-05 developer: built Book post on branch `T-0168-book-post` (not pushed: Hanna tries it locally
  first). Logic in `src/lib/bookPost/` (store, catalog, wishes), the game in
  `src/components/games/BookPostGame.tsx` with art in `BookPostArt.tsx` and postcards in
  `BookPostcards.tsx`; saved as the `post` extras key (extras.ts, OwnChallenges.tsx save-back and
  merge, index.tsx); card last on 🎲 Games with the new-friend dot; dashboard Got it lines; a
  "Thank-you postcards" album (the name "Postcards" was taken by the dog's album). Caps: 12
  postcards, names 12 characters, wish words 20 characters. Checks: tsc clean; whole suite
  6087 passed, 23 skipped; budget 5071 of 5120 B.
- Remaining: Hanna tries it in the local app and says it's right; UX review.
- 2026-12-05 developer: Hanna said push (without trying it locally); merged with T-0165..T-0169 and pushed together.
- 2026-12-06 developer: Hanna saw the friends' names on the wish cards light on cream (phone screenshot); fixed in #337 with a contrast test.
