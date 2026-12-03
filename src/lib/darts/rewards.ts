import { PASTEL_RAINBOW } from './store'

/**
 * Flights and barrels (T-0151, D-0116 §10): earned only, never bought, never
 * saved as owned. Worked out from her darts record; her choice rides in `f`
 * (D-0117: an id of at most 12 characters, `[a-z0-9-]`).
 */

export interface DartsRecord {
  legsWon: number
  matchesWon: number
  /** she has read a 180 day */
  had180: boolean
  nineDarter: boolean
  /** ids of tournaments she won (part 3) */
  tournamentWins?: readonly string[]
  /** checkout puzzles she has solved (this device; `puzzleStats.ts`) */
  puzzlesSolved?: number
}

export interface Flight {
  id: string
  name: string
  /** three colours: the three darts, or the flight's pattern */
  colours: readonly [string, string, string]
  pattern: 'plain' | 'swirl' | 'stripes' | 'hearts' | 'stars' | 'dots' | 'waves' | 'zigzag' | 'checks' | 'max' | 'cup'
  /** how it is earned */
  legs?: number
  oneEighty?: boolean
  tournament?: string
  /** checkout puzzles solved */
  puzzles?: number
}

export const RAINBOW = PASTEL_RAINBOW

export const FLIGHTS: readonly Flight[] = [
  { id: RAINBOW, name: 'Pastel rainbow', colours: ['#c8b6e2', '#b5e3d0', '#f6c6d6'], pattern: 'plain' },
  { id: 'lilac-swirl', name: 'Lilac swirl', colours: ['#c8b6e2', '#efe7fa', '#a98bd4'], pattern: 'swirl', legs: 5 },
  { id: 'mint-stripes', name: 'Mint stripes', colours: ['#b5e3d0', '#ffffff', '#8fd1b6'], pattern: 'stripes', legs: 10 },
  { id: 'peach-hearts', name: 'Peach hearts', colours: ['#ffd3b5', '#fff1e6', '#f4a99a'], pattern: 'hearts', legs: 15 },
  { id: 'sky-stars', name: 'Sky stars', colours: ['#bcdcf5', '#ffffff', '#f7e08a'], pattern: 'stars', legs: 20 },
  { id: 'butter-dots', name: 'Butter dots', colours: ['#fbeeb0', '#ffffff', '#e9c46a'], pattern: 'dots', legs: 25 },
  { id: 'rose-waves', name: 'Rose waves', colours: ['#f6c6d6', '#fde8ef', '#e295b0'], pattern: 'waves', legs: 30 },
  { id: 'lav-zigzag', name: 'Lavender zigzag', colours: ['#d9c9f0', '#b5e3d0', '#a98bd4'], pattern: 'zigzag', legs: 35 },
  { id: 'sea-checks', name: 'Sea checks', colours: ['#a8dadc', '#f1faee', '#7fb7be'], pattern: 'checks', legs: 40 },
  { id: 'maximum', name: 'Maximum', colours: ['#f6c6d6', '#c8b6e2', '#ffffff'], pattern: 'max', oneEighty: true },
  { id: 'checkout', name: 'Checkout', colours: ['#c8b6e2', '#ffffff', '#b5e3d0'], pattern: 'checks', puzzles: 30 },
  // tournament winners (part 3 fills these in through `tournamentWins`)
  { id: 't-worlds', name: 'Worlds winner', colours: ['#f7e08a', '#c8b6e2', '#ffffff'], pattern: 'cup', tournament: 'worlds' },
  // the Worlds final's big night (Hanna, 29 November 2026): a gold flight for the World Champion
  { id: 'worlds-gold', name: 'Worlds gold', colours: ['#e9c46a', '#f7e08a', '#c9a227'], pattern: 'stars', tournament: 'worlds' },
  { id: 't-premier', name: 'Premier League winner', colours: ['#c8b6e2', '#f7e08a', '#ffffff'], pattern: 'cup', tournament: 'premier' },
  { id: 't-matchplay', name: 'Matchplay winner', colours: ['#b5e3d0', '#f7e08a', '#ffffff'], pattern: 'cup', tournament: 'matchplay' },
]

export interface Barrel {
  id: 'standard' | 'match-winner' | 'nine-darter'
  name: string
  colour: string
}

export const BARRELS: readonly Barrel[] = [
  { id: 'standard', name: 'Standard', colour: '#c0c4cc' },
  { id: 'match-winner', name: 'Match winner', colour: '#a98bd4' },
  { id: 'nine-darter', name: 'Nine-darter gold', colour: '#e9c46a' },
]

export const isEarned = (f: Flight, r: DartsRecord) =>
  f.puzzles !== undefined
    ? (r.puzzlesSolved ?? 0) >= f.puzzles
    : f.legs !== undefined
    ? r.legsWon >= f.legs
    : f.oneEighty
      ? r.had180
      : f.tournament
        ? (r.tournamentWins ?? []).includes(f.tournament)
        : true

export const earnedFlights = (r: DartsRecord) => FLIGHTS.filter((f) => isEarned(f, r))

/** The hint for a flight not earned yet: "5 more legs won", "Read a 180". */
export function flightHint(f: Flight, r: DartsRecord): string {
  if (f.legs !== undefined) {
    const more = f.legs - r.legsWon
    return `${more} more ${more === 1 ? 'leg' : 'legs'} won`
  }
  if (f.oneEighty) return 'Read a 180'
  if (f.puzzles !== undefined) {
    const more = f.puzzles - (r.puzzlesSolved ?? 0)
    return `${more} more checkout ${more === 1 ? 'puzzle' : 'puzzles'} solved`
  }
  if (f.tournament) return `Win the ${f.name.replace(/ (winner|gold)$/, '')}`
  return ''
}

/** The next two flights not earned yet (leg flights in order, then the 180), with their hints. */
export function nextFlights(r: DartsRecord, count = 2): Array<{ flight: Flight; hint: string }> {
  return FLIGHTS.filter((f) => !f.tournament && !isEarned(f, r))
    .slice(0, count)
    .map((flight) => ({ flight, hint: flightHint(flight, r) }))
}

/** Her flights: the chosen one when earned, else the pastel rainbow. */
export function chosenFlight(f: string | undefined, r: DartsRecord): Flight {
  const pick = FLIGHTS.find((x) => x.id === f)
  return pick && isEarned(pick, r) ? pick : FLIGHTS[0]
}

export function earnedBarrels(r: DartsRecord): Barrel[] {
  return BARRELS.filter((b) => b.id === 'standard' || (b.id === 'match-winner' ? r.matchesWon > 0 : r.nineDarter))
}

/** The darts use the best barrel earned. */
export const bestBarrel = (r: DartsRecord): Barrel => earnedBarrels(r).at(-1)!
