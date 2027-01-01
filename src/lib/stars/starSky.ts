import type { Book } from '../library'
import { localDay } from '../library'
import { SEASONS, seasonOf, seasonSpan } from '../garden/seasons'
import type { Season } from '../garden/seasons'
import { sleepNightDays } from '../sleepNights'
import { sleepReadIds } from '../sleepSeries'
import { constellationsOf } from './constellations'
import type { Constellation, SkyRegion } from './constellations'

/**
 * Her star sky (Hanna, 3 December 2026, TODO LIST parts 12–15, and items 15 and 20 of part 4).
 * Worked out from her books every time: nothing is saved.
 *
 * - **One star per sleep-read night** (a day with a sleep read in the reading log, or a sleep read
 *   finished that day: `sleepNightDays`). Each night lights the next star of a real constellation.
 * - **By season**: the night's meteorological season (the garden's) picks the sky: that season's
 *   constellations, easiest (fewest stars) first.
 * - **Every season starts a fresh sky, and one winter is one sky** (Hanna, 1 January 2027, D-0176):
 *   December goes on into January and February. A winter's `year` is the year it ends in, so
 *   Winter 2026–27 is in 2027, the same year as its season story and its place in the year story.
 * - **A season finished early** (part 15): every `BONUS_EVERY`th sleep-read night after that brings
 *   a bonus sky thing: a planet, a shooting star, the Milky Way, the moon, and after those more
 *   shooting stars. A finished season sky earns its badge.
 * - **The southern sky** (part 15): once every season's sky has been finished (in any years), the
 *   other extra nights light the southern constellations instead. It is one sky for all time, not
 *   a fresh one each year: it is the reward.
 */

export const BONUS_EVERY = 3

export type BonusKind = 'planet' | 'shooting-star' | 'milky-way' | 'moon'
const BONUS_ORDER: readonly BonusKind[] = ['planet', 'shooting-star', 'milky-way', 'moon']

export const BONUS_LABEL: Record<BonusKind, string> = {
  planet: 'A bright planet',
  'shooting-star': 'A shooting star',
  'milky-way': 'The Milky Way',
  moon: 'The moon',
}

export const BONUS_ICON: Record<BonusKind, string> = {
  planet: '🪐',
  'shooting-star': '🌠',
  'milky-way': '🌌',
  moon: '🌙',
}

export interface LitConstellation {
  c: Constellation
  /** the night each lit star was lit, in star order */
  nights: string[]
  /** the night its last star was lit */
  doneOn?: string
  /** the year whose sky it is in, `skyYear` (the southern sky: the year it was finished in) */
  year: number
}

export interface Bonus {
  kind: BonusKind
  night: string
}

export interface SeasonSky {
  year: number
  season: Season
  constellations: LitConstellation[]
  /** the night its last constellation was finished */
  completedOn?: string
  bonus: Bonus[]
}

export interface YearSky {
  year: number
  seasons: Record<Season, SeasonSky>
}

export interface StarSky {
  years: YearSky[]
  southern: {
    /** the night every season's sky had been finished at least once; southern stars light from the next night */
    unlockedOn?: string
    constellations: LitConstellation[]
  }
  /** every finished constellation, in the order they were finished */
  finished: LitConstellation[]
  /** the first night each season's sky was finished (for the badges) */
  seasonDone: Partial<Record<Season, string>>
}

/** The year a night's sky belongs to: the year its season ends in, so December is in the next year's winter. */
export const skyYear = (night: string): number => Number((seasonSpan(night)?.to ?? night).slice(0, 4))

const lit = (c: Constellation, year: number): LitConstellation => ({ c, nights: [], year })

function emptySeason(year: number, season: Season): SeasonSky {
  return { year, season, constellations: constellationsOf(season).map((c) => lit(c, year)), bonus: [] }
}

function emptyYear(year: number): YearSky {
  return { year, seasons: Object.fromEntries(SEASONS.map((s) => [s, emptySeason(year, s)])) as Record<Season, SeasonSky> }
}

/** Lights the next star of the first unfinished constellation; null when all are finished. */
function lightNext(list: LitConstellation[], night: string, year: number): LitConstellation | null {
  const next = list.find((l) => l.nights.length < l.c.stars.length)
  if (!next) return null
  next.nights.push(night)
  if (next.nights.length === next.c.stars.length) {
    next.doneOn = night
    next.year = year
  }
  return next
}

/** Her whole star sky up to and including `today`. */
export function starSky(books: readonly Book[], today = localDay()): StarSky {
  const nights = sleepNightDays(books as Book[]).filter((d) => d <= today)
  const years = new Map<number, YearSky>()
  const southern: StarSky['southern'] = { constellations: constellationsOf('southern').map((c) => lit(c, 0)) }
  const finished: LitConstellation[] = []
  const seasonDone: Partial<Record<Season, string>> = {}
  const extras = new Map<string, number>()
  for (const night of nights) {
    const season = seasonOf(night)
    if (!season) continue
    const year = skyYear(night)
    if (!years.has(year)) years.set(year, emptyYear(year))
    const sky = years.get(year)!.seasons[season]
    const star = lightNext(sky.constellations, night, year)
    if (star) {
      if (star.doneOn === night) finished.push(star)
      if (sky.constellations.every((l) => l.doneOn)) {
        sky.completedOn = night
        seasonDone[season] ??= night
        if (!southern.unlockedOn && SEASONS.every((s) => seasonDone[s])) southern.unlockedOn = night
      }
      continue
    }
    // the season's sky is finished: bonus things, and the southern sky once it is unlocked
    const key = `${year}-${season}`
    const k = (extras.get(key) ?? 0) + 1
    extras.set(key, k)
    if (k % BONUS_EVERY === 0) {
      const i = sky.bonus.length
      sky.bonus.push({ kind: i < BONUS_ORDER.length ? BONUS_ORDER[i] : 'shooting-star', night })
    } else if (southern.unlockedOn && southern.unlockedOn < night) {
      const south = lightNext(southern.constellations, night, year)
      if (south?.doneOn === night) finished.push(south)
    }
  }
  return { years: [...years.values()].sort((a, b) => a.year - b.year), southern, finished, seasonDone }
}

/** A year's sky for one season; an empty one when she had no sleep-read nights in it. */
export function seasonSky(sky: StarSky, year: number, season: Season): SeasonSky {
  return sky.years.find((y) => y.year === year)?.seasons[season] ?? emptySeason(year, season)
}

export interface SkyNow {
  season: Season
  sky: SeasonSky
  /** the constellation filling now; none when the season's sky is finished */
  filling?: LitConstellation
  /** stars lit of `filling` and how many it has */
  lit: number
  total: number
}

/** Tonight's sky: the season `today` is in, and the constellation filling now. */
export function skyNow(sky: StarSky, today = localDay()): SkyNow {
  const season = seasonOf(today) ?? 'winter'
  const s = seasonSky(sky, skyYear(today), season)
  const filling = s.constellations.find((l) => !l.doneOn)
  return { season, sky: s, ...(filling && { filling }), lit: filling?.nights.length ?? 0, total: filling?.c.stars.length ?? 0 }
}

/** "3 of 5 · Cassiopeia" */
export const fillingLine = (now: SkyNow) => (now.filling ? `${now.lit} of ${now.total} · ${now.filling.c.name}` : '')

/** The sleep reads she listened to (or finished) on a night. */
export function nightBooks(books: readonly Book[], night: string): Book[] {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  return shelf.filter((b) => sleep.has(b.id) && (((b.readingLog ?? {})[night] ?? 0) > 0 || (b.finished ?? []).includes(night)))
}

/** The books behind a constellation's stars: each sleep read once, in the order she first heard it. */
export function constellationBooks(books: readonly Book[], l: LitConstellation): Book[] {
  const out: Book[] = []
  const seen = new Set<string>()
  for (const night of l.nights) for (const b of nightBooks(books, night)) if (!seen.has(b.id) && seen.add(b.id)) out.push(b)
  return out
}

const dayBefore = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * The morning card (part 13): the constellations finished last night, shown the next day as
 * "You finished Cassiopeia!". Last night is yesterday's sleep-read night.
 */
export function finishedLastNight(sky: StarSky, today = localDay()): LitConstellation[] {
  const last = dayBefore(today)
  return sky.finished.filter((l) => l.doneOn === last)
}

const SEASON_STARTS: Record<string, Season> = { '03-01': 'winter', '06-01': 'spring', '09-01': 'summer', '12-01': 'autumn' }

/**
 * "Your <season> sky" (part 14): on the first day of a new season, the season just ended (it ended
 * yesterday, so its sky is this year's). Null on any other day, or when it had no stars at all.
 */
export function seasonJustEnded(sky: StarSky, today = localDay()): SeasonSky | null {
  const season = SEASON_STARTS[today.slice(5)]
  if (!season) return null
  const s = seasonSky(sky, Number(today.slice(0, 4)), season)
  return s.constellations.some((l) => l.nights.length) ? s : null
}

/** How many stars a season sky has lit. */
export const litStars = (s: SeasonSky) => s.constellations.reduce((n, l) => n + l.nights.length, 0)

/** The four season skies that ended in a year, for the year story (part 14): its winter began the December before. */
export function yearSkies(sky: StarSky, year: number): SeasonSky[] {
  return (['winter', 'spring', 'summer', 'autumn'] as const).map((s) => seasonSky(sky, year, s))
}

export type { SkyRegion }

/**
 * The lines of a figure drawn so far (Night page, 4 December 2026: CONSTELLATION LINES GROW STAR BY
 * STAR): a line is drawn once both its stars are lit, so the figure joins up night by night and is
 * whole when it is finished.
 */
export function litLines(l: Pick<LitConstellation, 'c' | 'nights'>): Array<[number, number]> {
  const n = l.nights.length
  return l.c.lines.filter(([a, b]) => a < n && b < n)
}
