/**
 * World Championship facts for the caller (T-0215): about once a game, at the start of one leg, the
 * walk-on adds a "Did you know?" about the PDC Worlds. A static list, checked against English
 * Wikipedia on 13 December 2026 (the page per fact is in the task's Log); never stored.
 */

/** the PDC World Championship finals: edition year (the January of the final), champion, sets, runner-up */
export const WORLDS_FINALS: readonly (readonly [year: number, champion: string, won: number, lost: number, runnerUp: string])[] = [
  [1994, 'Dennis Priestley', 6, 1, 'Phil Taylor'],
  [1995, 'Phil Taylor', 6, 2, 'Rod Harrington'],
  [1996, 'Phil Taylor', 6, 4, 'Dennis Priestley'],
  [1997, 'Phil Taylor', 6, 3, 'Dennis Priestley'],
  [1998, 'Phil Taylor', 6, 0, 'Dennis Priestley'],
  [1999, 'Phil Taylor', 6, 2, 'Peter Manley'],
  [2000, 'Phil Taylor', 7, 3, 'Dennis Priestley'],
  [2001, 'Phil Taylor', 7, 0, 'John Part'],
  [2002, 'Phil Taylor', 7, 0, 'Peter Manley'],
  [2003, 'John Part', 7, 6, 'Phil Taylor'],
  [2004, 'Phil Taylor', 7, 6, 'Kevin Painter'],
  [2005, 'Phil Taylor', 7, 4, 'Mark Dudbridge'],
  [2006, 'Phil Taylor', 7, 0, 'Peter Manley'],
  [2007, 'Raymond van Barneveld', 7, 6, 'Phil Taylor'],
  [2008, 'John Part', 7, 2, 'Kirk Shepherd'],
  [2009, 'Phil Taylor', 7, 1, 'Raymond van Barneveld'],
  [2010, 'Phil Taylor', 7, 3, 'Simon Whitlock'],
  [2011, 'Adrian Lewis', 7, 5, 'Gary Anderson'],
  [2012, 'Adrian Lewis', 7, 3, 'Andy Hamilton'],
  [2013, 'Phil Taylor', 7, 4, 'Michael van Gerwen'],
  [2014, 'Michael van Gerwen', 7, 4, 'Peter Wright'],
  [2015, 'Gary Anderson', 7, 6, 'Phil Taylor'],
  [2016, 'Gary Anderson', 7, 5, 'Adrian Lewis'],
  [2017, 'Michael van Gerwen', 7, 3, 'Gary Anderson'],
  [2018, 'Rob Cross', 7, 2, 'Phil Taylor'],
  [2019, 'Michael van Gerwen', 7, 3, 'Michael Smith'],
  [2020, 'Peter Wright', 7, 3, 'Michael van Gerwen'],
  [2021, 'Gerwyn Price', 7, 3, 'Gary Anderson'],
  [2022, 'Peter Wright', 7, 5, 'Michael Smith'],
  [2023, 'Michael Smith', 7, 4, 'Michael van Gerwen'],
  [2024, 'Luke Humphries', 7, 4, 'Luke Littler'],
  [2025, 'Luke Littler', 7, 3, 'Michael van Gerwen'],
  [2026, 'Luke Littler', 7, 1, 'Gian van Veen'],
]

/** records and firsts, each stated on English Wikipedia (see T-0215's Log) */
export const WORLDS_RECORDS: readonly string[] = [
  'Michael van Gerwen averaged 114.05 against Raymond van Barneveld in the 2017 semi-final, the highest ever at the Worlds!',
  'Raymond van Barneveld averaged 109.34 in that 2017 semi-final against Michael van Gerwen, and still lost! The highest losing average ever.',
  "Phil Taylor averaged 110.94 against Raymond van Barneveld in the 2009 final, still the record for a World Championship final!",
  'The very first nine-darter at the PDC Worlds was thrown by Raymond van Barneveld, against Jelle Klaasen in the 2009 quarter-final!',
  'Two nine-darters have been thrown in a World Championship final: Adrian Lewis in 2011 and Michael Smith in 2023!',
  'Sixteen nine-darters have been thrown at the World Championship!',
  'Gary Anderson and Michael van Gerwen hit 42 maximums between them in the 2017 final, the most ever in one Worlds match!',
  'Peter Wright hit 24 maximums in the 2022 semi-final, and Michael Smith matched it in the final! The most by one player in a Worlds match.',
  'Michael Smith hit 83 maximums at the 2022 World Championship, the most by one player at a single Worlds!',
  'The 2026 World Championship had 1,127 maximums, the most ever at one Worlds!',
  'Luke Littler won the most 180s at the 2026 Worlds, with 73!',
  'Phil Taylor won the World Championship 14 times, more than anyone else!',
  'Luke Littler was just 17 when he won the World Championship in 2025, the youngest champion ever!',
  'Phil Taylor was 52 when he won his last world title in 2013, the oldest champion ever!',
  'Phil Taylor won eight World Championships in a row, from 1995 to 2002!',
  'Luke Littler reached the World Championship final at 16, in 2024, the youngest finalist ever!',
  'In 2026 Luke Littler became only the fourth player to retain the PDC world title, the first since Gary Anderson in 2016!',
  'Paul Lim was 71 when he won a match at the 2026 Worlds, the oldest player ever to win one!',
]

const finalFact = ([year, champion, won, lost, runnerUp]: (typeof WORLDS_FINALS)[number]) =>
  `In ${year} ${champion} beat ${runnerUp} ${won}-${lost} in the World Championship final!`

/** every fact, as the caller says it */
export const WORLDS_FACTS: readonly string[] = [...WORLDS_FINALS.map(finalFact), ...WORLDS_RECORDS].map((f) => `Did you know? ${f}`)

/** how many facts said lately are kept, so none comes back soon */
export const RECENT_FACTS = 8
/** the facts' leg: one of the first legs of a match, which every match plays (best of 3 sets of 3 legs: at least 4) */
export const FACT_LEGS = 4

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** the leg of a match (1 to FACT_LEGS, its number in the match) that gets a fact: one per match */
export const factLeg = (match: number, seed = '') => 1 + (hash(`leg:${seed}:${match}`) % FACT_LEGS)

/**
 * The fact for this leg's walk-on, or null: only on its match's fact leg, never a rematch leg; a
 * seeded pick from the facts, stepping past the ones said lately (`recent`, newest last).
 */
export function worldsFact(leg: { match: number; number: number; start: string; rematch?: boolean }, recent: readonly number[] = [], seed = ''): number | null {
  if (leg.rematch || leg.number !== factLeg(leg.match, seed)) return null
  const skip = new Set(recent.slice(-RECENT_FACTS))
  const from = hash(`fact:${seed}:${leg.match}:${leg.start}`) % WORLDS_FACTS.length
  for (let i = 0; i < WORLDS_FACTS.length; i++) {
    const at = (from + i) % WORLDS_FACTS.length
    if (!skip.has(at)) return at
  }
  return from
}

const KEY = 'hrl:darts:facts'

/** the facts said lately on this device, newest last */
export function recentFacts(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((n) => Number.isInteger(n) && n >= 0 && n < WORLDS_FACTS.length).slice(-RECENT_FACTS) : []
  } catch {
    return []
  }
}

/** remember a fact as said (once; it moves to the newest) */
export function markFactSaid(at: number) {
  try {
    const list = [...recentFacts().filter((n) => n !== at), at].slice(-RECENT_FACTS)
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage blocked: a fact may come back sooner */
  }
}
