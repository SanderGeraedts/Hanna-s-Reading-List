---
id: D-0178
title: "Series come from TVmaze with its episodes and posters; films she types in herself, with a cover of her own"
description: "TVmaze needs no key, had all the Dutch and German series tried, and allows use with a link back. No keyless source with film posters was found, and Hanna chose to add films by hand: title, length, cover. No account or key is needed."
status: Accepted
date: 2027-01-02
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [films, sources]
---

# Context

T-0318 left open where titles and posters come from. Sources were tried with real calls on 2 January 2027, with public titles only. Halfway, Hanna chose to add films herself (title, length and cover), so a film source is no longer needed.

# Decision

1. **Series: TVmaze** (`api.tvmaze.com`), called from server functions. Search gives title, year, language, channel and poster; `/shows/<id>?embed[]=episodes` gives the episodes with season, title and date;
   `embed[]=seasons` in the same call gives a poster per season where there is one. Without one, the series' own poster is used.
   Specials are left out. The server function passes on only season, number, title and date; the device keeps that list for a day and uses it while TVmaze is down.
2. **Posters of series** come through the app's own image route, like Storytel's covers, which then also allows `https://static.tvmaze.com/uploads/images/` and nothing else there.
3. **Credit:** a series from TVmaze shows a link to its TVmaze page in its panel, and the search names TVmaze.
4. **Films are typed in:** title, and if she likes year, length in minutes and her own cover (D-0177 point 9). No search, key or account.
5. **Typing in always works,** for series too: title, and the number of episodes per season. No cover gives a plain one with the title.
6. **Failing quietly:** TVmaze down, slow (10 seconds) or too busy (429) gives a short note and the typed-in form.

# Rationale

| Source | Tried | Terms |
|---|---|---|
| **TVmaze** | 20 of 20 series found as the first result, all with a poster (common names give several to choose from) ("Dark", "Babylon Berlin", "Tatort", "Der Pass", "Flikken Maastricht", "Gooische Vrouwen", "Oogappels", "Mocro Maffia"). Also found under a German title ("Haus des Geldes"). Episodes: every one has a number in the 11 series tried, and a date in the 8 where that was checked. A poster is about 17 kB. Posters per season: a different one for each season of "Game of Thrones", "Dark", "Babylon Berlin" and "Bridgerton" 1 to 4; none for "Undercover" and "Flikken Maastricht". | No key. CC BY-SA with a link back; images may be linked to directly and cached; at least 20 calls per 10 seconds (https://www.tvmaze.com/api) |
| Wikidata (films) | 13 of 13 titles found as first result, also Dutch and German ones; year and length for the 7 looked at; **no poster** for any of them (691 films since 1990 have one) | No key, CC0 (https://www.wikidata.org/wiki/Wikidata:Licensing); wants contact details in each call |
| Wikipedia (films) | Posters on the English one for some; too many requests after about ten quick calls | The posters are not free to reuse (https://en.wikipedia.org/wiki/Wikipedia:Non-free_content) |
| iTunes search | 0 results for 4 films in the Dutch, German, American and British stores | Pictures only to promote its store (https://performance-partners.apple.com/search-api) |
| TMDB, OMDb | Not called: both need a key | TMDB is free for non-commercial use with an account, credit, and nothing kept over 6 months (https://www.themoviedb.org/api-terms-of-use) |

# Consequences

- Nothing for Sander to sign up for. A film search later could use Wikidata for titles and length; posters would need a TMDB account and key, so Hanna first, then Sander.
- TVmaze's ShareAlike rule is met by the link; nothing from it is published.
- Not verified: TVmaze from Netlify's addresses, which it may count together with other sites. Point 6 covers that.

# Guidance for agents

- Send a source only the title she searched for; no name, address or account.
- Look things up when she adds or opens a series, never the whole shelf at once.
- Don't add a film source, key or account without asking Hanna.
