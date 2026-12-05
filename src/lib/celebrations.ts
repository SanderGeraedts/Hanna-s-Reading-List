import { addDays } from './creatures/days'

/**
 * Celebration days (Hanna, 29 November 2026): one shared system for her birthday, her dog's
 * birthday and the holidays she picked, built the way Christmas is (T-0146, D-0113): everything
 * is worked out again from the date, her settings and her reading days every time. Nothing here
 * is saved and no event is written. Christmas keeps its own module (`christmas.ts`); the days
 * here follow its pattern and stand beside it.
 *
 * Days are yyyy-mm-dd strings on the device's own clock.
 */

export type CelebrationId =
  | 'birthday'
  | 'dog-birthday'
  | 'valentine'
  | 'book-week'
  | 'easter'
  | 'world-book-day'
  | 'kings-day'
  | 'mothers-day'
  | 'fathers-day'
  | 'pride'
  | 'summer-start'
  | 'summer-holiday'
  | 'kinderboekenweek'
  | 'autumn-cosy'
  | 'halloween'
  | 'sinterklaas'
  | 'winter-start'
  | 'new-year'

export interface Celebration {
  id: CelebrationId
  name: string
  emoji: string
}

/** Every celebration, in the order of the year (her birthdays first: they can fall on any day). */
export const CELEBRATIONS: readonly Celebration[] = [
  { id: 'birthday', name: 'Your birthday', emoji: '🎂' },
  { id: 'dog-birthday', name: "Your dog's birthday", emoji: '🐶' },
  { id: 'valentine', name: "Valentine's Day", emoji: '💗' },
  { id: 'book-week', name: 'Book Week', emoji: '📚' },
  { id: 'easter', name: 'Easter', emoji: '🐣' },
  { id: 'world-book-day', name: 'World Book Day', emoji: '📖' },
  { id: 'kings-day', name: "King's Day", emoji: '👑' },
  { id: 'mothers-day', name: "Mother's Day", emoji: '💐' },
  { id: 'fathers-day', name: "Father's Day", emoji: '👔' },
  { id: 'pride', name: 'Pride Month', emoji: '🌈' },
  { id: 'summer-start', name: 'First day of summer', emoji: '☀️' },
  { id: 'summer-holiday', name: 'Summer holiday reading', emoji: '🏖️' },
  { id: 'kinderboekenweek', name: 'Kinderboekenweek', emoji: '🧸' },
  { id: 'autumn-cosy', name: 'Autumn cosy week', emoji: '🕯️' },
  { id: 'halloween', name: 'Halloween', emoji: '🎃' },
  { id: 'sinterklaas', name: 'Sinterklaas', emoji: '🎁' },
  { id: 'winter-start', name: 'First day of winter', emoji: '❄️' },
  { id: 'new-year', name: "New Year's Eve", emoji: '🎆' },
]

export const CELEBRATION_IDS = CELEBRATIONS.map((c) => c.id)
const BY_ID = new Map(CELEBRATIONS.map((c) => [c.id, c]))
export const celebrationOf = (id: CelebrationId): Celebration => BY_ID.get(id)!
export const isCelebrationId = (v: unknown): v is CelebrationId => typeof v === 'string' && BY_ID.has(v as CelebrationId)

/** What the days depend on: her birthday and her dog's (`MM-DD`, from her settings), and the switches she turned off. */
export interface CelebrationSettings {
  birthday?: string
  dogBirthday?: string
  off?: Iterable<string>
}

/** One celebration in one year: its first and last day. `year` is the year it belongs to (New Year's Eve: the year of 31 December). */
export interface Occurrence {
  id: CelebrationId
  year: number
  from: string
  to: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const weekday = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay()
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

/** The n-th (1-based) `wd` (0 = Sunday) of a month. */
export function nthWeekday(year: number, month: number, wd: number, n: number): string {
  const first = weekday(year, month, 1)
  return ymd(year, month, 1 + ((wd - first + 7) % 7) + (n - 1) * 7)
}

/** The last `wd` (0 = Sunday) of a month. */
export function lastWeekday(year: number, month: number, wd: number): string {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const last = weekday(year, month, days)
  return ymd(year, month, days - ((last - wd + 7) % 7))
}

/** Easter Sunday (the Gregorian computus). */
export function easterSunday(year: number): string {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return ymd(year, month, day)
}

/** King's Day: 27 April, or 26 April when the 27th is a Sunday. */
export function kingsDay(year: number): string {
  return weekday(year, 4, 27) === 0 ? ymd(year, 4, 26) : ymd(year, 4, 27)
}

/** Sinterklaas arrives in the Netherlands (the intocht): the Saturday from 12 to 18 November. */
export function intocht(year: number): string {
  for (let d = 12; d <= 18; d++) if (weekday(year, 11, d) === 6) return ymd(year, 11, d)
  return ymd(year, 11, 15)
}

/** A birthday's day in a year: `MM-DD`, with 29 February on 28 February in other years. Undefined for a bad value. */
export function birthdayIn(year: number, mmdd: string | undefined): string | undefined {
  if (!mmdd || !/^\d\d-\d\d$/.test(mmdd)) return undefined
  const m = Number(mmdd.slice(0, 2))
  const d = Number(mmdd.slice(3))
  if (m < 1 || m > 12 || d < 1 || d > 31) return undefined
  if (m === 2 && d === 29 && !isLeap(year)) return ymd(year, 2, 28)
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate()
  return d <= days ? ymd(year, m, d) : undefined
}

/** One celebration's days in `year`, or null (a birthday that isn't set). */
export function occurrence(id: CelebrationId, year: number, s: CelebrationSettings = {}): Occurrence | null {
  const one = (day: string | undefined) => (day ? { id, year, from: day, to: day } : null)
  const span = (from: string, to: string) => ({ id, year, from, to })
  switch (id) {
    case 'birthday':
      return one(birthdayIn(year, s.birthday))
    case 'dog-birthday':
      return one(birthdayIn(year, s.dogBirthday))
    case 'valentine':
      return one(ymd(year, 2, 14))
    // Boekenweek: about nine days in March, from the second Saturday (the real dates can shift a little)
    case 'book-week': {
      const from = nthWeekday(year, 3, 6, 2)
      return span(from, addDays(from, 8))
    }
    // the Easter weekend: Saturday to Easter Monday
    case 'easter': {
      const sunday = easterSunday(year)
      return span(addDays(sunday, -1), addDays(sunday, 1))
    }
    case 'world-book-day':
      return one(ymd(year, 4, 23))
    case 'kings-day':
      return one(kingsDay(year))
    // the Netherlands: the second Sunday of May, the third Sunday of June
    case 'mothers-day':
      return one(nthWeekday(year, 5, 0, 2))
    case 'fathers-day':
      return one(nthWeekday(year, 6, 0, 3))
    case 'pride':
      return span(ymd(year, 6, 1), ymd(year, 6, 30))
    case 'summer-start':
      return one(ymd(year, 6, 21))
    case 'summer-holiday':
      return span(ymd(year, 7, 1), ymd(year, 8, 31))
    // Kinderboekenweek: from the first Wednesday of October to the Sunday of the next week
    case 'kinderboekenweek': {
      const from = nthWeekday(year, 10, 3, 1)
      return span(from, addDays(from, 11))
    }
    // the week the clocks go back (the last Sunday of October)
    case 'autumn-cosy': {
      const from = lastWeekday(year, 10, 0)
      return span(from, addDays(from, 6))
    }
    // a cosy spooky week up to 31 October
    case 'halloween':
      return span(ymd(year, 10, 25), ymd(year, 10, 31))
    // from the intocht to the morning of 6 December (the shoe's surprise)
    case 'sinterklaas':
      return span(intocht(year), ymd(year, 12, 6))
    case 'winter-start':
      return one(ymd(year, 12, 21))
    case 'new-year':
      return span(ymd(year, 12, 31), ymd(year + 1, 1, 1))
  }
}

const offSet = (s: CelebrationSettings) => new Set(s.off ?? [])

/** Whether a celebration is switched on (all are, by default). */
export const isOn = (id: CelebrationId, s: CelebrationSettings = {}) => !offSet(s).has(id)

/** The celebrations on `day` that are switched on, in the order of CELEBRATIONS. */
export function celebrationsOn(day: string, s: CelebrationSettings = {}): Occurrence[] {
  const off = offSet(s)
  const year = Number(day.slice(0, 4))
  const out: Occurrence[] = []
  for (const { id } of CELEBRATIONS) {
    if (off.has(id)) continue
    for (const y of [year - 1, year]) {
      const o = occurrence(id, y, s)
      if (o && o.from <= day && day <= o.to) {
        out.push(o)
        break
      }
    }
  }
  return out
}

/** A celebration's occurrence that holds `day`, or the next one after it (looks two years ahead). */
export function nextOccurrence(id: CelebrationId, day: string, s: CelebrationSettings = {}): Occurrence | null {
  const year = Number(day.slice(0, 4))
  for (const y of [year - 1, year, year + 1]) {
    const o = occurrence(id, y, s)
    if (o && o.to >= day) return o
  }
  return null
}

/** The occurrence just before `day` (ended before it), or null. */
export function previousOccurrence(id: CelebrationId, day: string, s: CelebrationSettings = {}): Occurrence | null {
  const year = Number(day.slice(0, 4))
  for (const y of [year, year - 1, year - 2]) {
    const o = occurrence(id, y, s)
    if (o && o.to < day) return o
  }
  return null
}

/** Whole days from `a` to `b`. */
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86_400_000)

/** The small marks for her Calendar page: one emoji per celebration day of a month (`month` 1–12). */
export function monthMarks(year: number, month: number, s: CelebrationSettings = {}): Map<string, Celebration[]> {
  const out = new Map<string, Celebration[]>()
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  for (let d = 1; d <= days; d++) {
    const day = ymd(year, month, d)
    const on = celebrationsOn(day, s)
      // a long one (Pride, the summer holiday, Sinterklaas' weeks) marks only its first day and its big day
      .filter((o) => o.from === o.to || o.from === day || bigDay(o) === day)
      .map((o) => celebrationOf(o.id))
    if (on.length) out.set(day, on)
  }
  return out
}

/** The one day a longer celebration is about: Easter Sunday, 31 October, 5 December, 31 December; else its first day. */
export function bigDay(o: Occurrence): string {
  switch (o.id) {
    case 'easter':
      return addDays(o.from, 1)
    case 'halloween':
      return o.to
    case 'sinterklaas':
      return `${o.year}-12-05`
    default:
      return o.from
  }
}

// ---------------------------------------------------------------------------
// What the room shows, by the hour (the pieces themselves are in CelebrationRoom)
// ---------------------------------------------------------------------------

export type RoomTouch =
  | 'birthday'
  | 'valentine'
  | 'book-week'
  | 'easter'
  | 'world-book-day'
  | 'kings-day'
  | 'mothers-day'
  | 'fathers-day'
  | 'pride'
  | 'summer-start'
  | 'summer-holiday'
  | 'kinderboekenweek'
  | 'autumn-cosy'
  | 'halloween'
  | 'halloween-night'
  | 'sint-letter'
  | 'sint-shoe'
  | 'sint-surprise'
  /** her shoe's small surprise on a morning after a shoe evening (sinterklaasShoe.ts) */
  | 'sint-gift'
  /** little felt Pieten on the bookcase and peeking from the chimney, in the Sinterklaas weeks */
  | 'sint-pieten'
  | 'winter-start'
  | 'oliebollen'
  | 'fireworks'

/**
 * The room's touches at this moment: one or two small things per celebration that is on. The dog's
 * birthday has none in the room in this version (the dog's basket lives on another branch).
 * Sinterklaas: the chocolate letter H from the intocht to 5 December, the shoe on 5 December and
 * its surprise on the morning of 6 December, then the shoe goes. New Year: oliebollen on both days,
 * fireworks from 23:00 on 31 December and all through 1 January.
 */
export function roomTouches(now: Date, s: CelebrationSettings = {}): RoomTouch[] {
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const hour = now.getHours()
  const out: RoomTouch[] = []
  for (const o of celebrationsOn(day, s)) {
    switch (o.id) {
      case 'dog-birthday':
        break
      case 'halloween':
        out.push('halloween')
        if (hour >= 19 || hour < 6) out.push('halloween-night')
        break
      case 'sinterklaas':
        if (day <= `${o.year}-12-05`) out.push('sint-letter')
        if (day === `${o.year}-12-05`) out.push('sint-shoe')
        if (day === `${o.year}-12-06` && hour < 12) out.push('sint-shoe', 'sint-surprise')
        break
      case 'new-year':
        out.push('oliebollen')
        if (day !== o.from || hour >= 23) out.push('fireworks')
        break
      default:
        out.push(o.id)
    }
  }
  return out
}
