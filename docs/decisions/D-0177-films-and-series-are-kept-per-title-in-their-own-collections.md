---
id: D-0177
title: "Films and series are kept per title in collections of their own, every detail with its own stamp, and merged by the account server in one transaction"
description: "Two collections (`watch_titles`, `watch_pictures`) and one hook route under /api/collections/libraries/watch. Of every detail the newest stamp wins, so two devices keep each other's ticks. The `libraries` record with her books is never read or written. Her own covers are separate small pictures. Resolves Q-006 with option 1."
status: Accepted
date: 2027-01-02
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: [Q-006]
tags: [films, storage, sync, needs-sander]
---

# Context

Q-006 asked for a place of their own for films and series (T-0318). Sander answered "LGTM" on pull request #432 (2 January 2027): option 1,
with the form left to the architect. What went wrong before decides the form:

- **A field on `libraries` is not apart from the books.** PocketBase writes the whole record on every save, so two saves at the same instant can
  put back an older field, also `books` (issue #400, finding 3: 4 of 120 rounds).
- **Lists saved whole lose work** (issue #400), and a detail looked up online can beat an edit of hers (same issue, finding 2).
- **An open window of another account saves into the wrong shelf** (issue #426).
- **Only some paths reach the account server from the internet** (`deploy/nas/serve.json`, copied by hand). A collection with its own address needs
  Sander to change that file on his server; a hook route under `/api/collections/libraries/` does not (as `favourites.pb.js` and `creatures.pb.js`).

# Decision

1. **Two new collections, in one migration that only adds.** All API rules are closed (null); only the hook reaches them.
   - `watch_titles`: `owner`, `key` (unique per owner), `data` (JSON, `maxSize` 1 MB), `rev` (number, goes up by one per owner on each change).
   - `watch_pictures`: `owner`, `key` (unique per owner), `data` (text, at most 200,000 characters: a JPEG as a data URL). Never changed once written.
2. **One title is one record.** `key` is `film:<id>` or `series:<id>`: `tm<number>` for a series from TVmaze, so the same series added on two devices is one;
   a random id for what she types in. `data` is a flat object of details: `"<detail>": "<stamp> <value>"`. The stamp is milliseconds in base 36, padded to
   9 characters. A detail name matches `^[a-z][a-z0-9.]{0,23}$`, a value is text of at most 2,000 characters; an empty value means "taken away".

   | Detail | Value |
   |---|---|
   | `t`, `y`, `len`, `c` | title, year, length in minutes (optional), cover (`own:<picture key>`), as she set them |
   | `c.<season>` | cover she gave one season, as `c` |
   | `a`, `m`, `x` | day added, her note, `1` when removed |
   | `r<n>.s`, `r<n>.b`, `r<n>.d`, `r<n>.q` | per round: status (`want`, `watching`, `paused`, `watched`, `stopped`), day begun, day finished or stopped, stars |
   | `e<n>.<season>x<episode>` | an episode in that round: a day, `1` = seen without a date, empty = unticked |
   | `l.<season>` | number of episodes in a season she typed in herself |
   | `i.t`, `i.y`, `i.len`, `i.c`, `i.c.<season>`, `i.u`, `i.s`, `i.l.<season>` | looked up, never typed: title, year, minutes per episode, poster link, poster link per season, page to link to, `running` or `ended`, episodes per season |

   Hers goes before looked up (`t` before `i.t`). A season's cover is the first there is of `c.<season>`, `i.c.<season>`, `c`, `i.c`, and else a plain one.
   Which season stands out of the box is worked out from the ticks, not stored. The current round is the highest with a status. "Watch again" adds round n+1; earlier rounds stay, and emptying a
   round's status undoes it. Stars are per round; there is one note. None are kept per season or episode (Hanna).
3. **Merging: of each detail the greater text wins**, which is the newest stamp. A device stamps a change with the later of now and one more than the stamp it replaces.
   Looked-up details have names of their own, so they can't beat hers. The order of arriving makes no difference. Two edits of the *same* detail (both change the note): the newest stays.
4. **Removing** sets `x`; nothing is erased. A title is hidden while `x` is newer than every detail of hers (not the `i.` ones), so an older copy can't bring it back
   and a tick made on another device after the removal does. Adding the same series again brings back what she had.
5. **One route, `POST /api/collections/libraries/watch`**, signed in only: `{ after, titles: [{ key, data }] }`. In one transaction it merges per detail, raises `rev`, and
   answers `{ titles, refused, more }`: every title with a `rev` above `after`, at most 3 MB at a time. It knows no detail names, so **steps 2 and 3 need no server change**
   (a linked book is a detail `b`; totals, calendar and badges are worked out from days and lengths).
   Pictures go through `POST .../watch/picture`: `{ key, data }` saves, `{ key }` gives one back.
6. **Cleaning.** The hook drops a detail whose name, stamp or length is wrong and keeps the rest; a title that would pass 900 kB, more than 5,000 titles or more than 6,000
   pictures is `refused` and the stored one stays. It accepts only `data:image/jpeg;base64,` pictures. The app checks meaning (a real day, half stars 0.5 to 5, length 1 to 1,440) when reading,
   skips what it doesn't understand and never removes it from what is stored.
7. **The app's side:** `src/server/watch.ts` and `watchStore.ts`, called only by server functions (D-0003). Each call names the account it is for; if that isn't the one signed in, nothing is read or written.
   The device keeps a copy and the unsent changes per account, in localStorage keys of their own. A change is written there first and sent right after; on opening and on return to the page it asks for what is new.
   It sends only changed details. An unsent detail is cleared only when the server's answer has it or a newer one.
8. **A server without this yet** answers 404: `kept: false`, nothing else is tried. The switch to Films and Series then stays hidden, unless this device already holds titles: those stay usable, with a line
   that they are on this device only, and go up later. A server that can't be reached is not a 404: the copy is shown and changes wait. Without an account server (plain local app) everything lives on the device.
9. **Her own covers** are a file or phone photo, or a pasted picture, shrunk in the browser by `shrinkImage` (`src/lib/coverPhoto.ts`: 560 px high, JPEG) as book covers are. The key is the SHA-256 of the picture.
   The picture is saved first, then `c` or `c.<season>`. It is fetched once per picture through a route of the app, for the person signed in, with a private, long cache. Offline a title can be added and the cover later.
   **A pasted link** is fetched by her browser only, never by the server; if that site allows it, the picture is shrunk and kept as her own. If not, the app says to save the picture and choose the file.

# Rationale

Tried on 2 January 2027 with a throwaway prototype of point 1's collections and the titles route on PocketBase 0.40.6, next to all present migrations and hooks:

| Tried | Result |
|---|---|
| 60 rounds of 4 saves of one series at the same moment, each another episode | no tick lost |
| The same four changes, with a removal, in opposite order | same outcome |
| The `libraries` record afterwards | books and `updated` unchanged |
| Signed out; another person; the collection directly | 401; sees nothing; 403 |
| Gilmore Girls, 153 episodes | 5 kB |
| Tatort, 1,354 episodes | 45 kB; one more tick 13 ms |
| Goede Tijden, Slechte Tijden, 7,338 episodes | 251 kB; one more tick 52 ms |
| 20 years of 100 films and 25 series of 40 episodes a year | 1.7 MB; read back in 113 ms |

So 1 MB holds even that soap three times over, and 20 busy years fit in localStorage. Poster links per season were not in the
prototype; at about 110 bytes each they add some 0.3 MB in those 20 years, and 2 kB to a series of 21 seasons.

**Pictures:** one cover is estimated at 40 to 80 kB. 100 films a year, and 25 series with an own cover for the box and for 5 seasons each, is 250 pictures: 10 to 20 MB a year if she adds every one herself. A series of 21 seasons
is then 22 pictures, about 1 to 2 MB. 6,000 pictures is 24 such years: 240 to 480 MB, and never more than 1.2 GB. Most seasons need none, because TVmaze has one or the box's cover is used.

Considered: a field on `libraries` (can put back books, see Context); one JSON record per person (every tick rewrites years of data); pictures inside `data` (every device loads them all, and localStorage fills in
two or three years); a PocketBase file field (its `/api/files/` address isn't passed on, so Sander would have to change `serve.json`).

# Consequences

- **A little more for Sander than Q-006 described:** not one thing stored but two (titles, and her own covers), plus a hook file. Still one pull request that only adds, no cost, key or change to `serve.json`.
  His hourly snapshots cover both. Say this in the pull request.
- No change to `src/lib/shelfMerge.ts`, `src/server/shelf.ts` or `src/lib/library.ts`.
- A replaced cover stays stored. Removed titles stay stored too, so they can come back.
- Nothing like `library_versions`: a wrong save can only be undone from a snapshot.

# Corrections while building the server part

Developer, 2 January 2027, before this decision was merged. Where these differ from the points above, these hold.

1. **The answer is read after the transaction, not in it** (point 5). Merging and raising `rev` stay in one transaction. A long answer, or a call that only reads, then never makes a save of her books wait.
   Nothing is missed: every title has a `rev` of its own, and a later change always gets a higher one.
2. **An `after` above everything the server has counts as 0.** Otherwise a device gets nothing any more after Sander puts back a snapshot. So the app takes the highest `rev` *of the last answer* as its next `after`, also when that is lower.
   If others have already saved past the device's old number, the server can't tell; so the app starts at 0 again after every sign-in.
3. **`refused` holds keys**, and also a wrong key and a title of which no detail is usable. 900 kB is counted in bytes, not letters. Of a title with some wrong details only those are dropped, without a word: the app must not keep resending them.
4. **Picture keys** are 64 characters of lower-case hex. Saving answers `{ key }`, reading `{ key, data }` with `data: null` when there is none, so a 404 only ever means "a server without this yet". A picture that can't be kept is a 400.
   A JPEG is known by its first bytes too, so a PNG that says it is a JPEG is refused.
5. **Covers are larger than estimated:** 24 real pictures through `shrinkImage` gave 32 to 88 kB for posters and upright photos, 72 to 129 kB for photos on their side (42,000 to 171,000 characters). A wide or very busy picture can pass 200,000,
   so the app must shrink again, or lower the quality, until it fits. The most there can be stays 1.2 GB.

# Guidance for agents

- Nothing in `src/server/watch*.ts` or the hook may name `libraries` or `books`, except in the route's address. Prove it with a test.
- Never save a whole title; send the details that changed. Never stamp a looked-up detail under one of her names.
- New kinds of data get a new detail name, never a new meaning for an old one.
- Never let the server fetch a link she pasted.
