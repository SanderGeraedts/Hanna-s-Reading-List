import type { Book } from '../library'
import { localDay } from '../library'
import { addDays } from '../creatures/days'
import { SEASON_LABEL, seasonOf } from '../garden/seasons'
import type { Season } from '../garden/seasons'
import { RARE_SHEEP, allSheep, yearFlock } from '../garden/sheep'
import { nightStage } from '../music/nightStage'
import { sleepNightDays } from '../sleepNights'
import { sleepReadIds } from '../sleepSeries'
import { seriesGroups } from '../series'
import type { SkyNow, StarSky } from '../stars/starSky'

/**
 * The 🌙 Night page (Hanna, 4 December 2026): everything of her nights in one place, worked out
 * from her books every time. Nothing here is saved.
 *
 * - the SEASON SWITCH: the seasons she has had a sleep-read night in, oldest first, ending with
 *   the season of today ("Now"); each shown as it stood at its end;
 * - TONIGHT'S LISTENING: the sleep read she is on, and one line of numbers;
 * - GOLDEN MILESTONES: sheep 50/100/250/500/1000…, stars 25/50/100/200…, all four rare sheep,
 *   and each night instrument joining, shown in the scene on the day after the night.
 */

// ---- the season switch -------------------------------------------------------------------------

export interface SeasonStep {
  year: number
  season: Season
}

/** A season's first and last day in a year. A year's winter is January, February and December. */
const BOUNDS: Record<Season, [string, string]> = {
  winter: ['01-01', '12-31'],
  spring: ['03-01', '05-31'],
  summer: ['06-01', '08-31'],
  autumn: ['09-01', '11-30'],
}

export const seasonStart = (s: SeasonStep) => `${s.year}-${BOUNDS[s.season][0]}`
export const seasonEnd = (s: SeasonStep) => `${s.year}-${BOUNDS[s.season][1]}`

/**
 * A season's last day so far. From March to November this year's winter is the January and February
 * behind her: it lies before spring, and only goes on in December.
 */
const lastDay = (s: SeasonStep, today: string) =>
  s.season === 'winter' && s.year === Number(today.slice(0, 4)) && stepOf(today).season !== 'winter' ? addDays(`${s.year}-03-01`, -1) : seasonEnd(s)

/** The day a season is shown as: its last day, or today while it is still going on. */
export const viewDay = (s: SeasonStep, today: string) => (lastDay(s, today) < today ? lastDay(s, today) : today)

export const stepLabel = (s: SeasonStep) => `${SEASON_LABEL[s.season]} ${s.year}`

export const sameStep = (a: SeasonStep, b: SeasonStep) => a.year === b.year && a.season === b.season

/** The season of today: "Now". */
export const stepOf = (day: string): SeasonStep => ({ year: Number(day.slice(0, 4)), season: seasonOf(day) ?? 'winter' })

/**
 * The seasons the switch goes through, oldest first: from the season of her first sleep-read
 * night to the season of today (always there, last). Ordered by their last day, so a year's
 * winter (which ends in December) comes after its autumn, and this year's before its spring until then.
 */
export function seasonSteps(books: readonly Book[], today = localDay()): SeasonStep[] {
  const now = stepOf(today)
  const first = sleepNightDays(books).find((d) => d <= today)
  if (!first) return [now]
  const out: SeasonStep[] = []
  const firstYear = Number(first.slice(0, 4))
  for (let year = firstYear; year <= now.year; year++) {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      const step = { year, season }
      if (seasonStart(step) > today) continue
      if (lastDay(step, today) < first) continue
      out.push(step)
    }
  }
  if (!out.some((s) => sameStep(s, now))) out.push(now)
  return out.sort((a, b) => lastDay(a, today).localeCompare(lastDay(b, today)))
}

// ---- tonight's listening ----------------------------------------------------------------------

export interface Listening {
  book: Book
  /** its series and its number in it, when known */
  series?: string
  index?: number
  /** how far she is, 0 to 1, when known */
  progress?: number
}

const shelfOf = (books: readonly Book[]) => books.filter((b) => !b.wish)

/** The last day a book is in the reading log. */
const lastLogged = (b: Book) =>
  Object.entries(b.readingLog ?? {})
    .filter(([, share]) => share > 0)
    .map(([d]) => d)
    .sort()
    .at(-1) ?? ''

/** The sleep read she is on (reading now; the one she listened to last when there are more). */
export function tonightsRead(books: readonly Book[]): Listening | null {
  const shelf = shelfOf(books)
  const sleep = sleepReadIds(shelf)
  const on = shelf.filter((b) => sleep.has(b.id) && b.status === 'reading').sort((a, b) => lastLogged(b).localeCompare(lastLogged(a)) || a.title.localeCompare(b.title))
  const book = on[0]
  if (!book) return null
  const g = seriesGroups(shelf).get(book.id)
  return {
    book,
    ...(g?.key && { series: g.name }),
    ...(g?.key && typeof g.index === 'number' && Number.isFinite(g.index) && { index: g.index }),
    ...(typeof book.progress === 'number' && { progress: Math.max(0, Math.min(1, book.progress)) }),
  }
}

/** "Bedtime Fox · book 2 · 40% listened" */
export function listeningLine(l: Listening): string {
  return [
    l.series ? `${l.series}${l.index !== undefined ? ` · book ${l.index}` : ''}` : '',
    l.progress !== undefined ? `${Math.round(l.progress * 100)}% listened` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

export interface NightNumbers {
  /** nights with a sleep read this month */
  monthNights: number
  /** the most sleep-read nights in a row this year */
  longestRun: number
  /** sleep reads finished this year (each finish counts) */
  finishedThisYear: number
}

export function nightNumbers(books: readonly Book[], today = localDay()): NightNumbers {
  const nights = sleepNightDays(books).filter((d) => d <= today)
  const month = today.slice(0, 7)
  const year = today.slice(0, 4)
  let longestRun = 0
  let run = 0
  let last = ''
  for (const d of nights) {
    if (!d.startsWith(year)) continue
    run = last && addDays(last, 1) === d ? run + 1 : 1
    last = d
    longestRun = Math.max(longestRun, run)
  }
  const shelf = shelfOf(books)
  const sleep = sleepReadIds(shelf)
  let finishedThisYear = 0
  for (const b of shelf) if (sleep.has(b.id)) for (const d of b.finished ?? []) if (d.startsWith(year) && d <= today) finishedThisYear++
  return { monthNights: nights.filter((d) => d.startsWith(month)).length, longestRun, finishedThisYear }
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "This month: 18 nights · longest run: 12 nights in a row · 3 sleep reads finished this year" */
export const numbersLine = (n: NightNumbers) =>
  `This month: ${count(n.monthNights, 'night', 'nights')} · longest run: ${count(n.longestRun, 'night', 'nights')} in a row · ${count(n.finishedThisYear, 'sleep read', 'sleep reads')} finished this year`

/** The top line: "Tonight: Bedtime Fox 2 · Auriga 3 of 7 · 42 sheep this year". */
export function topLine({ listening, now, sheep }: { listening: Listening | null; now: SkyNow; sheep: number }): string {
  const sky = now.filling ? `${now.filling.c.name} ${now.lit} of ${now.total}` : now.sky.constellations.some((l) => l.nights.length) ? `the whole ${now.season} sky lit` : ''
  const parts = [sky, `${count(sheep, 'sheep', 'sheep')} this year`].filter(Boolean)
  return listening ? `Tonight: ${listening.book.title} · ${parts.join(' · ')}` : parts.join(' · ')
}

// ---- golden milestones ------------------------------------------------------------------------

export type MilestoneKind = 'sheep' | 'stars' | 'rare' | 'instrument'

export interface Milestone {
  /** the night it happened */
  night: string
  kind: MilestoneKind
  text: string
}

/** 50, 100, 250, 500, 1000, then every thousand. */
export const isSheepMilestone = (n: number) => n === 50 || n === 100 || n === 250 || n === 500 || (n >= 1000 && n % 1000 === 0)

/** 25, 50, 100, 200, 400… */
export const isStarMilestone = (n: number) => n >= 25 && n % 25 === 0 && Number.isInteger(Math.log2(n / 25))

/** Every night a star was lit, oldest first (the season skies and the southern sky). */
function starNights(sky: StarSky): string[] {
  const out: string[] = []
  for (const y of sky.years) for (const s of Object.values(y.seasons)) for (const l of s.constellations) out.push(...l.nights)
  for (const l of sky.southern.constellations) out.push(...l.nights)
  return out.sort()
}

/** Every golden milestone up to `today`, oldest first. */
export function nightMilestones(books: readonly Book[], sky: StarSky, today = localDay()): Milestone[] {
  const out: Milestone[] = []
  allSheep(books, today).forEach((s, i) => {
    if (isSheepMilestone(i + 1)) out.push({ night: s.day, kind: 'sheep', text: `${i + 1} sheep counted!` })
  })
  starNights(sky).forEach((night, i) => {
    if (isStarMilestone(i + 1)) out.push({ night, kind: 'stars', text: `${i + 1} stars lit!` })
  })
  const years = [...new Set(sleepNightDays(books).filter((d) => d <= today).map((d) => Number(d.slice(0, 4))))]
  for (const year of years) {
    const found = new Set<string>()
    for (const s of yearFlock(books, year, today).rare) {
      found.add(s.kind)
      if (found.size === RARE_SHEEP.length) {
        out.push({ night: s.day, kind: 'rare', text: 'All four rare sheep found!' })
        break
      }
    }
    for (const inst of nightStage(books, year, today).instruments) out.push({ night: inst.day, kind: 'instrument', text: `${inst.name} joined the night stage!` })
  }
  return out.sort((a, b) => a.night.localeCompare(b.night))
}

/** The milestones shown in the scene today: the ones of last night. */
export const milestonesToday = (list: readonly Milestone[], today: string) => list.filter((m) => m.night === addDays(today, -1))

/** The milestones of one night (kept in that sheep's, star's or instrument's card). */
export const milestonesOn = (list: readonly Milestone[], nights: readonly string[], kinds?: readonly MilestoneKind[]) =>
  list.filter((m) => nights.includes(m.night) && (!kinds || kinds.includes(m.kind)))
