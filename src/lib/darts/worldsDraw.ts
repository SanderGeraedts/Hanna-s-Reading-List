import type { Bracket, Predict } from './predict'
import { flagOf, matchAt, matchDay, setFlag, setMatchDay, setName } from './predict'

/**
 * The official draw of the 2026/27 World Championship (Hanna, 9 Dec 2026: "fill the dates and
 * matches already", while the MCP connection waits for Sander). The 64 first-round matches in
 * bracket order (match 1 and 2 meet in round 2, and so on), each with its day; then the days of
 * the quarter-finals, semi-finals and final. Round 2–4 days per match were not published yet.
 *
 * Bracket order: gottheodds.com and pdc-europe.tv (both the same). Days: thestatszone.com.
 * Countries: only where known for sure; an empty one is hers to pick.
 */
export const WORLDS_2027 = {
  code: 'w',
  start: '2026-12-11',
  size: 128,
  /** [player A, country, player B, country, day] per first-round match */
  matches: [
    ['Luke Littler', 'eng', 'Christian Kist', 'nl', '2026-12-11'],
    ['Maik Kuivenhoven', 'nl', 'Adam Sevada', 'us', '2026-12-12'],
    ['Joe Cullen', 'eng', 'Tommy Morris', 'eng', '2026-12-11'],
    ['Scott Williams', 'eng', 'Jeffrey de Zwaan', 'nl', '2026-12-12'],
    ['Chris Dobey', 'eng', 'Cor Dekker', 'no', '2026-12-13'],
    ['Ian White', 'eng', 'Kam Weng Cheng', 'mo', '2026-12-13'],
    ['Kevin Doets', 'nl', 'Dawid Herberg', 'pl', '2026-12-16'],
    ['Connor Scutt', 'eng', 'Carl Wilson', '', '2026-12-13'],
    ['James Wade', 'eng', 'Beau Greaves', 'eng', '2026-12-12'],
    ['Gabriel Clemens', 'de', 'Mal Cuming', 'au', '2026-12-12'],
    ['Cameron Menzies', 'sco', 'Jack Drayton', '', '2026-12-12'],
    ['Jeffrey de Graaf', 'se', 'David Fidler', 'cz', '2026-12-11'],
    ['Nathan Aspinall', 'eng', 'Jimmy van Schie', 'nl', '2026-12-19'],
    ['Callan Rydz', 'eng', 'Kaya Baysal', 'tr', '2026-12-12'],
    ['Rob Cross', 'eng', 'Derek Coulson', '', '2026-12-14'],
    ['Ricardo Pietreczko', 'de', 'Daniel Klose', 'de', '2026-12-19'],
    ['Luke Humphries', 'eng', 'Owen Bates', 'eng', '2026-12-16'],
    ['Bradley Brooks', 'eng', 'Paul Krohne', 'de', '2026-12-17'],
    ["William O'Connor", 'ie', 'Lihao Wen', 'cn', '2026-12-18'],
    ['Ritchie Edhouse', 'eng', 'Darius Labanauskas', 'lt', '2026-12-17'],
    ['Josh Rock', 'nir', 'Adam Gawlas', 'cz', '2026-12-16'],
    ['James Hurrell', 'eng', 'Charlie Manby', 'eng', '2026-12-15'],
    ['Jermaine Wattimena', 'nl', 'Jesus Salate', 'ar', '2026-12-17'],
    ['Ricky Evans', 'eng', 'Darryl Pilgrim', '', '2026-12-17'],
    ['Jonny Clayton', 'wal', 'Joe Hunt', '', '2026-12-15'],
    ['Cristo Reyes', 'es', 'Archie Self', 'eng', '2026-12-15'],
    ['Andrew Gilding', 'eng', 'Lok Yin Lee', 'hk', '2026-12-13'],
    ['Kim Huybrechts', 'be', 'Haruki Muramatsu', 'jp', '2026-12-14'],
    ['Martin Schindler', 'de', 'Mario Vandenbogaerde', 'be', '2026-12-18'],
    ['Karel Sedlacek', 'cz', 'David Munyua', 'ke', '2026-12-16'],
    ['Krzysztof Ratajski', 'pl', 'Jim Long', 'ca', '2026-12-19'],
    ['Sebastian Bialecki', 'pl', 'Christian Perez', 'ph', '2026-12-16'],
    ['Gian van Veen', 'nl', 'Fred Krueger', 'us', '2026-12-13'],
    ['Peter Wright', 'sco', 'Henry Coates', '', '2026-12-18'],
    ['Daryl Gurney', 'nir', 'Andras Borbely', 'hu', '2026-12-15'],
    ['Mensur Suljovic', 'at', 'Stef Kosters', 'nl', '2026-12-17'],
    ['Danny Noppert', 'nl', 'Brayden Hall', 'ca', '2026-12-19'],
    ['Justin Hood', 'eng', 'Daniel Larsson', 'se', '2026-12-15'],
    ['Gary Anderson', 'sco', 'Jurjen van der Velde', 'nl', '2026-12-13'],
    ['Michael Smith', 'eng', 'Brody Klinge', '', '2026-12-14'],
    ['Ross Smith', 'eng', 'Rusty-Jake Rodriguez', 'at', '2026-12-14'],
    ['Rob Owen', 'wal', 'David Cameron', 'ca', '2026-12-16'],
    ['Niels Zonneveld', 'nl', 'Gary Mawson', '', '2026-12-12'],
    ['Madars Razma', 'lv', 'Paolo Nebrida', 'ph', '2026-12-13'],
    ['Stephen Bunting', 'eng', 'Motomu Sakai', 'jp', '2026-12-17'],
    ['Lukas Wenig', 'de', 'Vicky Pruim', '', '2026-12-13'],
    ['Dirk van Duijvenbode', 'nl', 'Rudie van Staden', 'za', '2026-12-17'],
    ['Raymond van Barneveld', 'nl', 'Gemma Hayter', 'eng', '2026-12-16'],
    ['Gerwyn Price', 'wal', 'Raymond Smith', 'au', '2026-12-17'],
    ['Alan Soutar', 'sco', 'Alexander Merkx', 'nl', '2026-12-15'],
    ['Niko Springer', 'de', 'Tom Bissell', 'eng', '2026-12-16'],
    ['Brendan Dolan', 'ie', 'Ryuta Arihara', 'jp', '2026-12-18'],
    ['Ryan Searle', 'eng', 'Tom Sykes', 'eng', '2026-12-15'],
    ['Mickey Mansell', 'ie', 'Cam Crabtree', 'eng', '2026-12-18'],
    ['Luke Woodhouse', 'eng', 'Ben Robb', 'nz', '2026-12-19'],
    ['Richard Veenstra', 'nl', 'Man Lok Leung', 'hk', '2026-12-19'],
    ['Michael van Gerwen', 'nl', 'Jose Marques', 'pt', '2026-12-18'],
    ['Keane Barry', 'ie', 'Fallon Sherrock', 'eng', '2026-12-18'],
    ['Ryan Joyce', 'eng', 'Leon Weber', 'de', '2026-12-18'],
    ['Mike De Decker', 'be', 'Nitin Kumar', 'in', '2026-12-19'],
    ['Wessel Nijman', 'nl', 'Jamai van den Herik', 'nl', '2026-12-12'],
    ['Max Hopp', 'de', 'Greg Ritchie', 'sco', '2026-12-11'],
    ['Damon Heta', 'au', 'Anton Ostlund', 'se', '2026-12-15'],
    ['Dave Chisnall', 'eng', 'Lisa Ashton', 'eng', '2026-12-19'],
  ] as const,
  /** the rounds whose day is the same for every match: quarter-finals, semi-finals, final */
  roundDays: [
    [4, '2027-01-01'],
    [5, '2027-01-02'],
    [6, '2027-01-03'],
  ] as const,
} as const

/** The official draw fits this bracket: the Worlds starting in December 2026, 128 players. */
export const officialDrawFits = (b: Pick<Bracket, 'code' | 'start' | 'size'>) =>
  b.code === WORLDS_2027.code && b.size === WORLDS_2027.size && b.start.slice(0, 7) === '2026-12'

/**
 * Fills the official draw in (names, countries, days), only where nothing is filled in yet: a name
 * she typed, a flag she picked and a day she set stay as they are. Seeds follow from the top 32.
 */
export function fillOfficialDraw(p: Predict, b: Bracket): { predict: Predict; bracket: Bracket; filled: number } {
  if (!officialDrawFits(b)) return { predict: p, bracket: b, filled: 0 }
  let bracket = b
  let predict = p
  let filled = 0
  WORLDS_2027.matches.forEach(([a, ca, c, cc, day], m) => {
    for (const [slot, name, country] of [
      [2 * m, a, ca],
      [2 * m + 1, c, cc],
    ] as const) {
      if (!bracket.names[slot]) {
        bracket = setName(bracket, slot, name)
        filled++
      }
      if (country && !Object.hasOwn(predict.flags ?? {}, name) && flagOf(predict, name) !== country) predict = setFlag(predict, name, country)
    }
    if (!matchDay(bracket, m)) bracket = setMatchDay(bracket, m, day)
  })
  for (const [r, day] of WORLDS_2027.roundDays)
    for (let i = 0; i < 128 / 2 ** (r + 1); i++) {
      const m = matchAt(128, r, i)
      if (!matchDay(bracket, m) && bracket.res[m] < 0) bracket = setMatchDay(bracket, m, day)
    }
  return { predict, bracket, filled }
}
