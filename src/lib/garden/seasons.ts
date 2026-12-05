import { isDay } from '../creatures/days'

/**
 * The real season in the garden (T-0064, D-0050): worked out from the month and
 * the day of a `yyyy-mm-dd` day, so no time zone and no leap year can get in
 * the way. Northern hemisphere, meteorological seasons: spring March to May,
 * summer June to August, autumn September to November, winter December to
 * February.
 */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter']

export const SEASON_LABEL: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
}

export const SEASON_ICON: Record<Season, string> = {
  spring: '🌸',
  summer: '☀️',
  autumn: '🍂',
  winter: '❄️',
}

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/** Whether a `yyyy-mm-dd` day is a day that really exists (29 February only in a leap year). */
export function realDay(day: string): boolean {
  if (!isDay(day)) return false
  const year = Number(day.slice(0, 4))
  const month = Number(day.slice(5, 7))
  const d = Number(day.slice(8, 10))
  if (month < 1 || month > 12 || d < 1) return false
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const max = month === 2 && !leap ? 28 : DAYS_IN_MONTH[month - 1]
  return d <= max
}

/**
 * The season of a day, or null when that day does not exist (2027-02-29) or
 * isn't a day at all. The caller decides what to do with null; the garden falls
 * back to the device's own today.
 */
/**
 * Night in the garden: from eight in the evening until six in the morning, by
 * the device's own clock. Night is a **look**, never saved: the garden is the
 * real time of day when she opens it (D-0071).
 */
export const NIGHT_FROM = 20
export const NIGHT_UNTIL = 6

export const isNight = (hour: number) => hour >= NIGHT_FROM || hour < NIGHT_UNTIL

export function seasonOf(day: string): Season | null {
  if (!realDay(day)) return null
  const month = Number(day.slice(5, 7))
  if (month >= 3 && month <= 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  if (month >= 9 && month <= 11) return 'autumn'
  return 'winter'
}

// ---- season spans (Hanna, 5 December 2026: SEASON STARTS AND ENDS) ------------------------------

/**
 * A season from its first day to its last: spring 1 March, summer 1 June, autumn 1 September and
 * winter 1 December, each running to the day before the next starts. Winter runs over New Year,
 * so `year` is the year of its first day ('Winter 2026' is December 2026 to February 2027).
 * The same months as `seasonOf`, the one source of truth for every season look.
 */
export interface SeasonSpan {
  season: Season
  /** the year of its first day */
  year: number
  /** `2026-autumn`: stable, for a device "seen" mark */
  id: string
  from: string
  to: string
}

/** The season after this one. */
export const NEXT_SEASON: Record<Season, Season> = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' }

const START_MONTH: Record<Season, number> = { spring: 3, summer: 6, autumn: 9, winter: 12 }

const lastOfMonth = (year: number, month: number) => {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return month === 2 && leap ? 29 : DAYS_IN_MONTH[month - 1] - (month === 2 ? 1 : 0)
}

/** The season that starts in `year` (winter: in December of `year`). */
export function seasonSpanOf(season: Season, year: number): SeasonSpan {
  const m = START_MONTH[season]
  const endYear = season === 'winter' ? year + 1 : year
  const endMonth = season === 'winter' ? 2 : m + 2
  return {
    season,
    year,
    id: `${year}-${season}`,
    from: `${year}-${String(m).padStart(2, '0')}-01`,
    to: `${endYear}-${String(endMonth).padStart(2, '0')}-${String(lastOfMonth(endYear, endMonth)).padStart(2, '0')}`,
  }
}

/** The season a real day is in (January and February belong to the winter that began the December before), or null. */
export function seasonSpan(day: string): SeasonSpan | null {
  const season = seasonOf(day)
  if (!season) return null
  const year = Number(day.slice(0, 4))
  const month = Number(day.slice(5, 7))
  return seasonSpanOf(season, season === 'winter' && month <= 2 ? year - 1 : year)
}

/** The season that ended just before the one `day` is in, or null for a day that doesn't exist. */
export function previousSeasonSpan(day: string): SeasonSpan | null {
  const now = seasonSpan(day)
  if (!now) return null
  const before = SEASONS[(SEASONS.indexOf(now.season) + 3) % 4]
  // the season before spring is the winter that began the December before
  return seasonSpanOf(before, before === 'winter' ? now.year - 1 : now.year)
}

/** Whether `day` is the first day of a season: 1 March, 1 June, 1 September or 1 December. */
export const isSeasonFirstDay = (day: string) => realDay(day) && day.slice(8) === '01' && ['03', '06', '09', '12'].includes(day.slice(5, 7))

/** "Autumn 2026", and "Winter 2026–27" for the winter that runs over New Year. */
export function seasonSpanLabel(s: SeasonSpan): string {
  return s.season === 'winter' ? `${SEASON_LABEL.winter} ${s.year}–${String(s.year + 1).slice(2)}` : `${SEASON_LABEL[s.season]} ${s.year}`
}
