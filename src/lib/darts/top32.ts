/**
 * The PDC Order of Merit's top 32 (Hanna, 6 Dec 2026): typing one of these names in a bracket's
 * draw gives that player this seed by itself (she can still change it). Not fetched by the app,
 * and no scheduled helper (Hanna, 6 Dec 2026): when she asks for an update in a session, look the
 * Order of Merit up and change this file. Keep the shape: `updated` (yyyy-mm-dd) and `players` in order, seed 1 first, each
 * `[name, country]` with a country code from `countries.ts` (her own flag pick wins over it).
 *
 * Source on 6 Dec 2026: Sporting Life's World Championship 2026/27 seeding (the Order of Merit
 * after the Players Championship Finals).
 */
export const TOP32 = {
  updated: '2026-12-02',
  players: [
    ['Luke Littler', 'eng'],
    ['Gian van Veen', 'nl'],
    ['Gerwyn Price', 'wal'],
    ['Luke Humphries', 'eng'],
    ['Jonny Clayton', 'wal'],
    ['Michael van Gerwen', 'nl'],
    ['Ross Smith', 'eng'],
    ['James Wade', 'eng'],
    ['Nathan Aspinall', 'eng'],
    ['Stephen Bunting', 'eng'],
    ['Wessel Nijman', 'nl'],
    ['Martin Schindler', 'de'],
    ['Josh Rock', 'nir'],
    ['Ryan Searle', 'eng'],
    ['Danny Noppert', 'nl'],
    ['Chris Dobey', 'eng'],
    ['Kevin Doets', 'nl'],
    ['Gary Anderson', 'sco'],
    ['Luke Woodhouse', 'eng'],
    ['Jermaine Wattimena', 'nl'],
    ['Krzysztof Ratajski', 'pl'],
    ['Damon Heta', 'au'],
    ['Dirk van Duijvenbode', 'nl'],
    ['Rob Cross', 'eng'],
    ['Cameron Menzies', 'sco'],
    ['Niels Zonneveld', 'nl'],
    ['Ryan Joyce', 'eng'],
    ['Andrew Gilding', 'eng'],
    ["William O'Connor", 'ie'],
    ['Niko Springer', 'de'],
    ['Daryl Gurney', 'nir'],
    ['Joe Cullen', 'eng'],
  ],
} as const

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/**
 * A top-32 list: the built-in one above, or a newer one saved with the brackets (`Predict.top`, set
 * through the bracket MCP server, D-0137); `activeTop` in predict.ts picks the newer of the two.
 */
export interface TopList {
  updated: string
  players: readonly (readonly [string, string])[]
}

/** The plain form of a name, for comparing ("Luke  Littler" = "luke littler"). */
export const plainName = (s: string) => plain(s)

/** A name's place in the top 32 (1–32), or null; "luke littler", "Luke  Littler" and "Littler" count too. */
export function top32Seed(name: string, list: TopList = TOP32): number | null {
  const i = top32Index(name, list)
  return i >= 0 ? i + 1 : null
}

/** The full name, or a surname only one top-32 player has ("Littler"; not "Smith" if two had it). */
function top32Index(name: string, list: TopList): number {
  const n = plain(name)
  if (!n) return -1
  const full = list.players.findIndex(([p]) => plain(p) === n)
  if (full >= 0) return full
  const bySurname = list.players.flatMap(([p], i) => (plain(p).endsWith(` ${n}`) ? [i] : []))
  return bySurname.length === 1 ? bySurname[0] : -1
}

/** A top-32 player's country, or null: the flag shown until she picks one herself. */
export function top32Country(name: string, list: TopList = TOP32): string | null {
  const i = top32Index(name, list)
  return i >= 0 ? list.players[i][1] : null
}
