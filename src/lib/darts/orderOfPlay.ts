import type { Bracket } from './predict'
import { matchAt, matchDay, playersOf } from './predict'
import { officialDrawFits } from './worldsDraw'

/**
 * The official order of play of the 2026/27 World Championship (Hanna, 11 Dec 2026, T-0194): per
 * session its day, its start in UK time (GMT, the same as UTC in December) and its matches in
 * playing order. A session whose matches aren't published yet has none; Hanna asks Claude to add
 * them ("update the order of play") when the PDC publishes them. Nothing of it is saved.
 *
 * Round 1: dartrankings.co.uk (matches Wikipedia's and the PDC's order of play).
 */
export interface Session {
  day: string
  /** the start in UK time (GMT = UTC in December and January), `hh:mm` */
  gmt: string
  /** the matches in playing order: both players, as in the draw */
  matches: ReadonlyArray<readonly [string, string]>
}

const S = (day: string, gmt: string, ...matches: Array<readonly [string, string]>): Session => ({ day, gmt, matches })
const AFTERNOON = '12:30'
const EVENING = '19:00'

export const ORDER_OF_PLAY_2027: readonly Session[] = [
  S('2026-12-11', EVENING, ['Joe Cullen', 'Tommy Morris'], ['Max Hopp', 'Greg Ritchie'], ['Luke Littler', 'Christian Kist'], ['Jeffrey de Graaf', 'David Fidler']),
  S('2026-12-12', AFTERNOON, ['Scott Williams', 'Jeffrey de Zwaan'], ['Cameron Menzies', 'Jack Drayton'], ['Callan Rydz', 'Kaya Baysal'], ['Wessel Nijman', 'Jamai van den Herik']),
  S('2026-12-12', EVENING, ['Maik Kuivenhoven', 'Adam Sevada'], ['Niels Zonneveld', 'Gary Mawson'], ['James Wade', 'Beau Greaves'], ['Gabriel Clemens', 'Mal Cuming']),
  S('2026-12-13', AFTERNOON, ['Ian White', 'Kam Weng Cheng'], ['Connor Scutt', 'Carl Wilson'], ['Andrew Gilding', 'Lok Yin Lee'], ['Chris Dobey', 'Cor Dekker']),
  S('2026-12-13', EVENING, ['Madars Razma', 'Paolo Nebrida'], ['Lukas Wenig', 'Vicky Pruim'], ['Gian van Veen', 'Fred Krueger'], ['Gary Anderson', 'Jurjen van der Velde']),
  S('2026-12-14', EVENING, ['Kim Huybrechts', 'Haruki Muramatsu'], ['Rob Cross', 'Derek Coulson'], ['Ross Smith', 'Rusty-Jake Rodriguez'], ['Michael Smith', 'Brody Klinge']),
  S('2026-12-15', AFTERNOON, ['Justin Hood', 'Daniel Larsson'], ['Daryl Gurney', 'Andras Borbely'], ['Alan Soutar', 'Alexander Merkx'], ['Ryan Searle', 'Tom Sykes']),
  S('2026-12-15', EVENING, ['Cristo Reyes', 'Archie Self'], ['James Hurrell', 'Charlie Manby'], ['Jonny Clayton', 'Joe Hunt'], ['Damon Heta', 'Anton Ostlund']),
  S('2026-12-16', AFTERNOON, ['Sebastian Bialecki', 'Christian Perez'], ['Rob Owen', 'David Cameron'], ['Kevin Doets', 'Dawid Herberg'], ['Josh Rock', 'Adam Gawlas']),
  S('2026-12-16', EVENING, ['Karel Sedlacek', 'David Munyua'], ['Raymond van Barneveld', 'Gemma Hayter'], ['Luke Humphries', 'Owen Bates'], ['Niko Springer', 'Tom Bissell']),
  S('2026-12-17', AFTERNOON, ['Mensur Suljovic', 'Stef Kosters'], ['Ritchie Edhouse', 'Darius Labanauskas'], ['Dirk van Duijvenbode', 'Rudie van Staden'], ['Stephen Bunting', 'Motomu Sakai']),
  S('2026-12-17', EVENING, ['Bradley Brooks', 'Paul Krohne'], ['Jermaine Wattimena', 'Jesus Salate'], ['Gerwyn Price', 'Raymond Smith'], ['Ricky Evans', 'Darryl Pilgrim']),
  S('2026-12-18', AFTERNOON, ['Brendan Dolan', 'Ryuta Arihara'], ['Ryan Joyce', 'Leon Weber'], ['Peter Wright', 'Henry Coates'], ['Martin Schindler', 'Mario Vandenbogaerde']),
  S('2026-12-18', EVENING, ['Mickey Mansell', 'Cam Crabtree'], ['Keane Barry', 'Fallon Sherrock'], ['Michael van Gerwen', 'Jose Marques'], ["William O'Connor", 'Lihao Wen']),
  S('2026-12-19', AFTERNOON, ['Richard Veenstra', 'Man Lok Leung'], ['Dave Chisnall', 'Lisa Ashton'], ['Krzysztof Ratajski', 'Jim Long'], ['Danny Noppert', 'Brayden Hall']),
  S('2026-12-19', EVENING, ['Mike De Decker', 'Nitin Kumar'], ['Ricardo Pietreczko', 'Daniel Klose'], ['Nathan Aspinall', 'Jimmy van Schie'], ['Luke Woodhouse', 'Ben Robb']),
  // round 2 onwards: the sessions are known, their matches not yet (add them when published)
  ...['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2027-01-01'].flatMap((d) => [S(d, AFTERNOON), S(d, EVENING)]),
  S('2027-01-02', '19:30'),
  S('2027-01-03', '20:00'),
]

/** a name compared without case, accents or spacing, so "Jesús Salate" is "Jesus Salate" */
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/gi, '')
    .toLowerCase()

export interface MatchTime {
  /** "Afternoon" or "Evening" */
  session: 'Afternoon' | 'Evening'
  /** its place in the session, from 1 */
  no: number
  of: number
  /** the session's start on this device's clock, `hh:mm` */
  from: string
  /** sorts matches in playing order: earlier sessions first, then the place in the session */
  order: number
}

/** A session's start on this device's clock (or in `timeZone`), `hh:mm`. */
export function localStart(s: Pick<Session, 'day' | 'gmt'>, timeZone?: string): string {
  const [y, mo, d] = s.day.split('-').map(Number)
  const [h, mi] = s.gmt.split(':').map(Number)
  return new Date(Date.UTC(y, mo - 1, d, h, mi)).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, ...(timeZone && { timeZone }) })
}

/** When the match is played in the official order of play, or null (not the Worlds, not published, players not known). */
export function matchTime(b: Pick<Bracket, 'code' | 'start' | 'size' | 'names' | 'res'>, m: number, timeZone?: string, sessions: readonly Session[] = ORDER_OF_PLAY_2027): MatchTime | null {
  if (!officialDrawFits(b)) return null
  const [a, c] = playersOf(b, m)
  if (a < 0 || c < 0) return null
  const pair = [plain(b.names[a]), plain(b.names[c])].sort().join('|')
  for (const s of sessions) {
    const i = s.matches.findIndex(([x, y]) => [plain(x), plain(y)].sort().join('|') === pair)
    if (i < 0) continue
    return { session: Number(s.gmt.slice(0, 2)) < 17 ? 'Afternoon' : 'Evening', no: i + 1, of: s.matches.length, from: localStart(s, timeZone), order: sessions.indexOf(s) * 100 + i }
  }
  return null
}

/** Matches in playing order (Hanna, 11 Dec 2026): those in the order of play first, in order; the rest after, as they were. */
export function inPlayingOrder(b: Pick<Bracket, 'code' | 'start' | 'size' | 'names' | 'res'>, games: readonly number[], timeZone?: string): number[] {
  const at = new Map(games.map((m) => [m, matchTime(b, m, timeZone)?.order ?? Infinity]))
  return [...games].sort((x, y) => at.get(x)! - at.get(y)!)
}

/**
 * The results-entry view of a round in playing order (Hanna, 13 Dec 2026, T-0213): matches without a
 * result first, those with one after; each group by match day (none last), then the start in the order
 * of play when it is known, then the draw. The draw indexes (0 to count - 1) of the round.
 */
export function resultsOrder(b: Pick<Bracket, 'code' | 'start' | 'size' | 'names' | 'res' | 'days'>, round: number, count: number, timeZone?: string): number[] {
  const key = (i: number) => {
    const m = matchAt(b.size, round, i)
    return { done: b.res[m] >= 0 ? 1 : 0, day: matchDay(b, m) ?? '9999', at: matchTime(b, m, timeZone)?.order ?? Infinity }
  }
  const keys = Array.from({ length: count }, (_, i) => key(i))
  return keys
    .map((_, i) => i)
    .sort((x, y) => {
      const a = keys[x]
      const c = keys[y]
      return a.done - c.done || (a.day < c.day ? -1 : a.day > c.day ? 1 : 0) || (a.at === c.at ? 0 : a.at < c.at ? -1 : 1) || x - y
    })
}

/** "Evening · 20:00", short, for today's games */
export const matchTimeShort = (t: MatchTime) => `${t.session} · ${t.from}`

/** "Evening · match 3 of 4 · from 20:00" */
export const matchTimeLine = (t: MatchTime) => `${t.session} · match ${t.no} of ${t.of} · from ${t.from}`
