import type { Book } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { missedDays } from '../welcomeBack'
import { isWet, weatherOf } from '../garden/weather'
import type { GardenWeather } from '../garden/weather'
import { CARE_CAPS, POINTS_MAX } from './store'
import type { Dog } from './store'

/**
 * Friendship with her dog (D-0122): points from six care actions, each up to its daily cap
 * (13 a day at most), ten levels, Best friend at 900. Only `p`, `d` and `a` are saved (D-0120);
 * level, pace, tricks, mood and muddy are worked out here. Points never go down.
 */

export type CareAction = 'walk' | 'pet' | 'wash' | 'brush' | 'biscuit' | 'fetch'
/** In the order of the digits of `a`. */
export const CARE_ACTIONS: readonly CareAction[] = ['walk', 'pet', 'wash', 'brush', 'biscuit', 'fetch']
export const CARE_POINTS: Record<CareAction, number> = { walk: 3, pet: 1, wash: 2, brush: 1, biscuit: 1, fetch: 1 }
export const CARE_CAP: Record<CareAction, number> = Object.fromEntries(CARE_ACTIONS.map((a, i) => [a, CARE_CAPS[i]])) as Record<CareAction, number>
export const MAX_POINTS_A_DAY = CARE_ACTIONS.reduce((s, a) => s + CARE_POINTS[a] * CARE_CAP[a], 0)

/** The ten levels' thresholds (D-0122 §4); level n starts at THRESHOLDS[n - 1]. */
export const THRESHOLDS = [0, 40, 100, 170, 250, 340, 440, 550, 700, 900] as const
export const BEST_FRIEND = 10
export const LEVEL_NAMES = [
  'New friends',
  'Getting to know you',
  'Sniff buddies',
  'Walk pals',
  'Good pals',
  'Cuddle crew',
  'Partners in reading',
  'Inseparable',
  'Soulmates',
  'Best friend',
] as const

export function levelOf(points: number | undefined): number {
  const p = points ?? 0
  let level = 1
  for (let i = 0; i < THRESHOLDS.length; i++) if (p >= THRESHOLDS[i]) level = i + 1
  return level
}
export const levelName = (level: number) => LEVEL_NAMES[Math.min(Math.max(level, 1), BEST_FRIEND) - 1]

/** Walking pace × (1 + 0.05 × (level − 1)): 1.00 at level 1, 1.45 at Best friend (D-0122 §5). */
export const paceOf = (level: number) => Math.round((1 + 0.05 * (Math.min(Math.max(level, 1), BEST_FRIEND) - 1)) * 100) / 100

/** How far she is from this level to the next, 0..1 (1 at Best friend). */
export function towardNext(points: number | undefined): number {
  const level = levelOf(points)
  if (level >= BEST_FRIEND) return 1
  const from = THRESHOLDS[level - 1]
  const to = THRESHOLDS[level]
  return Math.min(1, Math.max(0, ((points ?? 0) - from) / (to - from)))
}
/** The heart's share in words for a screen reader (Design §7). */
export function towardWords(share: number): string {
  if (share < 0.2) return 'just started'
  if (share < 0.4) return 'about a quarter'
  if (share < 0.7) return 'about halfway'
  return 'almost there'
}

// ---- tricks (D-0122 §5, Design §5.4) ---------------------------------------------------------

export type Trick = 'sit' | 'paw' | 'rollOver' | 'spin' | 'highFive' | 'wave' | 'playDead' | 'peekaboo' | 'dance' | 'headTilt' | 'bow'
export const TRICK_NAMES: Record<Trick, string> = {
  sit: 'Sit',
  paw: 'Paw',
  rollOver: 'Roll over',
  spin: 'Spin',
  highFive: 'High five',
  wave: 'Wave',
  playDead: 'Play dead',
  peekaboo: 'Peekaboo',
  dance: 'Dance',
  headTilt: 'Head tilt',
  bow: 'Take a bow',
}
export const START_TRICKS: readonly Trick[] = ['sit', 'paw', 'rollOver']
/** The level that teaches a trick. */
export const LEVEL_TRICKS: ReadonlyArray<readonly [number, Trick]> = [
  [3, 'spin'],
  [5, 'highFive'],
  [7, 'wave'],
]
/** Taught by finished walks in part 2, in the order they are finished. */
export const WALK_TRICKS: readonly Trick[] = ['playDead', 'peekaboo', 'dance', 'headTilt']
export const LAST_TRICK: Trick = 'bow'

export function tricksKnown(level: number, finishedRoutes = 0): Trick[] {
  return [
    ...START_TRICKS,
    ...LEVEL_TRICKS.filter(([l]) => level >= l).map(([, t]) => t),
    ...WALK_TRICKS.slice(0, Math.max(0, finishedRoutes)),
    ...(level >= BEST_FRIEND ? [LAST_TRICK] : []),
  ]
}
/** The trick a level teaches, if any. */
export const trickOfLevel = (level: number): Trick | undefined =>
  level >= BEST_FRIEND ? LAST_TRICK : LEVEL_TRICKS.find(([l]) => l === level)?.[1]

// ---- days -------------------------------------------------------------------------------------

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY
const dayOf = (n: number) => new Date(n * MS_DAY).toISOString().slice(0, 10)

/** Her walk days: days with pages or minutes in a book that is not a sleep read (D-0122 §2). Kept days never count. */
export function walkDays(books: readonly Book[]): Set<string> {
  const sleep = sleepReadIds(books as Book[])
  const out = new Set<string>()
  for (const b of books) {
    if (sleep.has(b.id)) continue
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0) out.add(day)
  }
  return out
}

/**
 * Rain on a day (D-0122 §3): her town's real weather when the app knows it (T-0144), else the
 * garden's invented weather. Showers count as rain, as they do in the garden.
 */
export function rainyOn(day: string, townWeather?: (day: string) => GardenWeather | undefined): boolean {
  const real = townWeather?.(day)
  return isWet(real ?? weatherOf(day))
}

const digits = (dog: Dog, today: string) => (dog.d === today && dog.a ? [...dog.a].map(Number) : [0, 0, 0, 0, 0, 0])
export const countOf = (dog: Dog | undefined, action: CareAction, today: string) => (dog ? digits(dog, today)[CARE_ACTIONS.indexOf(action)] : 0)

/** Muddy: a rainy reading day, until she is washed that day (D-0122 §3). */
export function isMuddy(dog: Dog | undefined, days: ReadonlySet<string>, today: string, rainy = rainyOn(today)): boolean {
  return days.has(today) && rainy && countOf(dog, 'wash', today) === 0
}
export const isShiny = (dog: Dog | undefined, today: string) => countOf(dog, 'brush', today) > 0

const addPoints = (dog: Dog, n: number) => (n > 0 ? Math.min(POINTS_MAX, (dog.p ?? 0) + n) : dog.p)
const withCounts = (dog: Dog, day: string, counts: number[], p: number | undefined): Dog => {
  const out: Dog = { ...dog, d: day }
  const a = counts.join('')
  if (a === '000000') delete out.a
  else out.a = a
  if (p) out.p = p
  return out
}

/** Longest stretch of missed days counted back in one go (the walk is about a usual pace, not a lifetime). */
const MAX_BACK = 400

/**
 * Brings her dog up to today (D-0122 §2): every reading day since the last counted day (that day
 * itself too, if its walk wasn't counted yet) gives its walk once, the counts start again on a
 * new day, and today's walk counts as soon as today is a reading day. A dog she has just met
 * starts on today. Nothing is ever counted twice: `d` moves on and the walk digit marks the day.
 */
export function settle(dog: Dog, days: ReadonlySet<string>, today: string): Dog {
  let p = dog.p
  const walkIdx = 0
  if (dog.d && dog.d < today) {
    let gained = 0
    if (digits(dog, dog.d)[walkIdx] === 0 && days.has(dog.d)) gained += CARE_POINTS.walk
    const from = Math.max(dayNumber(dog.d) + 1, dayNumber(today) - MAX_BACK)
    for (let n = from; n < dayNumber(today); n++) if (days.has(dayOf(n))) gained += CARE_POINTS.walk
    p = addPoints({ ...dog, p }, gained)
  }
  const counts = dog.d === today ? digits(dog, today) : [0, 0, 0, 0, 0, 0]
  if (counts[walkIdx] === 0 && days.has(today)) {
    counts[walkIdx] = 1
    p = addPoints({ ...dog, p }, CARE_POINTS.walk)
  }
  return withCounts(dog, today, counts, p)
}

export interface CareResult {
  dog: Dog
  /** points were given (false past the cap, or a bath while clean) */
  grew: boolean
  /** the level before and after */
  from: number
  to: number
}

/**
 * One care action (D-0122 §2): its points only up to its daily cap; washing only while muddy.
 * The action always plays (and makes her happy); only the points stop. The walk is not an action
 * she presses: it comes from `settle`.
 */
export function care(dog: Dog, action: Exclude<CareAction, 'walk'>, days: ReadonlySet<string>, today: string, rainy = rainyOn(today)): CareResult {
  const now = settle(dog, days, today)
  const from = levelOf(now.p)
  const counts = digits(now, today)
  const i = CARE_ACTIONS.indexOf(action)
  const ok = counts[i] < CARE_CAP[action] && (action !== 'wash' || isMuddy(now, days, today, rainy))
  if (!ok) return { dog: now, grew: false, from, to: from }
  counts[i]++
  const next = withCounts(now, today, counts, addPoints(now, CARE_POINTS[action]))
  return { dog: next, grew: true, from, to: levelOf(next.p) }
}

// ---- mood (D-0121 §5) -------------------------------------------------------------------------

export type Mood = 'happy' | 'sleepy' | 'longing'
export const MOOD_LINES: Record<Mood, string> = {
  happy: 'Happy and ready to play',
  sleepy: 'A bit sleepy today',
  longing: 'She missed you! 🐾',
}

/**
 * Her mood for the day: happy on a day she read, a bit sleepy on a day without reading yet,
 * longing after two or more days without. Never sad. A sleep read and a kept day count as
 * reading here, as for the welcome (D-0105).
 */
export function moodOf(books: readonly Book[], today: string, kept?: ReadonlySet<string>): Mood {
  const missed = missedDays(books, today, kept)
  const readToday = kept?.has(today) || books.some((b) => (b.readingLog?.[today] ?? 0) > 0)
  if (readToday) return 'happy'
  return missed !== null && missed >= 2 ? 'longing' : 'sleepy'
}
