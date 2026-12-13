import { PASTEL_RAINBOW } from './store'

/**
 * Flights and barrels (T-0151, D-0116 §10): earned only, never bought, never
 * saved as owned. Worked out from her darts record; her choice rides in `f`
 * (D-0117: an id of at most 12 characters, `[a-z0-9-]`).
 */

export interface DartsRecord {
  legsWon: number
  /** matches won against The Bookworm; easy matches don't count (T-0207) */
  matchesWon: number
  /** matches won that she chose hard (T-0207) */
  hardWins?: number
  /** she has read a 180 day */
  had180: boolean
  nineDarter: boolean
  /** ids of tournaments she won (part 3) */
  tournamentWins?: readonly string[]
  /** checkout puzzles she has solved (this device; `puzzleStats.ts`) */
  puzzlesSolved?: number
  /** her best darts night's game score (T-0200 `bestNight`) */
  bestNight?: number
  /** the furthest she got in any tournament: 3 semi-final, 4 final, 5 won (`seasonRecord`) */
  bestStage?: number
  /** her checkout record: legs checked out of the decided legs on a finish (T-0200 `checkoutRate`) */
  checkout?: { won: number; of: number }
}

/** the checkout % flight counts after this many legs on a finish */
export const CHECKOUT_LEGS = 10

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
  /** a darts night with this game score or more (T-0202) */
  night?: number
  /** this far in any tournament: 3 semi-final, 4 final, 5 won (T-0202) */
  stage?: 3 | 4 | 5
  /** this checkout % or more, after CHECKOUT_LEGS legs on a finish (T-0202) */
  checkoutPct?: number
  /** matches won against The Bookworm (T-0202) */
  matches?: number
  /** hard matches won (T-0207) */
  hard?: number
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
  // nine more to earn (Hanna, 12 December 2026, T-0202)
  { id: 'night-200', name: 'Big night', colours: ['#ffd3b5', '#fbeeb0', '#f4a99a'], pattern: 'stars', night: 200 },
  { id: 'night-400', name: 'Huge night', colours: ['#f6c6d6', '#ffd3b5', '#fbeeb0'], pattern: 'max', night: 400 },
  { id: 'semi-final', name: 'Semi-finalist', colours: ['#bcdcf5', '#efe7fa', '#a98bd4'], pattern: 'stripes', stage: 3 },
  { id: 'finalist', name: 'Finalist', colours: ['#c8b6e2', '#bcdcf5', '#ffffff'], pattern: 'waves', stage: 4 },
  { id: 'title-win', name: 'Title winner', colours: ['#fbeeb0', '#b5e3d0', '#e9c46a'], pattern: 'cup', stage: 5 },
  { id: 'checkout-50', name: 'Cool finisher', colours: ['#b5e3d0', '#fde8ef', '#8fd1b6'], pattern: 'dots', checkoutPct: 50 },
  { id: 'matches-5', name: 'Five up', colours: ['#fde8ef', '#c8b6e2', '#e295b0'], pattern: 'hearts', matches: 5 },
  { id: 'matches-10', name: 'Ten up', colours: ['#efe7fa', '#ffd3b5', '#a98bd4'], pattern: 'swirl', matches: 10 },
  { id: 'matches-25', name: 'Bookworm tamer', colours: ['#b5e3d0', '#f6c6d6', '#fbeeb0'], pattern: 'zigzag', matches: 25 },
  // 5 matches won on hard (Hanna, 13 December 2026, T-0207)
  { id: 'hard-5', name: 'Strong arm', colours: ['#f4a99a', '#fbeeb0', '#c8b6e2'], pattern: 'max', hard: 5 },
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

/** her checkout %, once she has been on a finish in CHECKOUT_LEGS decided legs; null before */
export const checkoutPctOf = (r: DartsRecord) => (r.checkout && r.checkout.of >= CHECKOUT_LEGS ? (r.checkout.won / r.checkout.of) * 100 : null)

export const isEarned = (f: Flight, r: DartsRecord) =>
  f.hard !== undefined
    ? (r.hardWins ?? 0) >= f.hard
    : f.night !== undefined
    ? (r.bestNight ?? 0) >= f.night
    : f.stage !== undefined
    ? (r.bestStage ?? 0) >= f.stage
    : f.checkoutPct !== undefined
    ? (checkoutPctOf(r) ?? 0) >= f.checkoutPct
    : f.matches !== undefined
    ? r.matchesWon >= f.matches
    : f.puzzles !== undefined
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
  if (f.night !== undefined) return `A darts night of ${f.night} or more`
  if (f.stage !== undefined) return f.stage === 5 ? 'Win any tournament' : `Reach a ${f.stage === 4 ? 'final' : 'semi-final'}`
  if (f.checkoutPct !== undefined) {
    const of = r.checkout?.of ?? 0
    return of < CHECKOUT_LEGS ? `Checkout ${f.checkoutPct}% after ${CHECKOUT_LEGS} legs on a finish (${of} so far)` : `Checkout ${f.checkoutPct}% or more`
  }
  if (f.matches !== undefined) {
    const more = f.matches - r.matchesWon
    return `${more} more ${more === 1 ? 'match' : 'matches'} won`
  }
  if (f.hard !== undefined) {
    const more = f.hard - (r.hardWins ?? 0)
    return `${more} more hard ${more === 1 ? 'match' : 'matches'} won`
  }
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
