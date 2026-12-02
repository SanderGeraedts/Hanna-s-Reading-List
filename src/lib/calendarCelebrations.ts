import type { CelebrationSettings } from './celebrations'
import { celebrationOf, celebrationsOn, monthMarks } from './celebrations'
import { celebrationName, keepsakeFor, keepsakeFound } from './celebrationExtras'
import { KEEPSAKES_SINCE } from './celebrationKeepsakes'

/**
 * Celebration days on the Calendar page (Hanna, 2 December 2026): the small icon on each
 * celebration's date, a key of the icons shown in a month, and what the day panel says about a
 * tapped day (its name and, once found, its keepsake). Christmas keeps its own module, so its day
 * (25 December, 🎄) is added here. Everything is worked out from the date, her settings and her
 * reading days; nothing is saved.
 */

export interface CalendarMark {
  emoji: string
  name: string
}

export const CHRISTMAS_MARK: CalendarMark = { emoji: '🎄', name: 'Christmas' }

const isChristmas = (day: string) => day.slice(5) === '12-25'

/** The icons on a month's days (`month` 1–12): her celebration days and Christmas Day. */
export function calendarMarks(year: number, month: number, s: CelebrationSettings = {}): Map<string, CalendarMark[]> {
  const out = new Map<string, CalendarMark[]>()
  for (const [day, list] of monthMarks(year, month, s)) out.set(day, list.map(({ emoji, name }) => ({ emoji, name })))
  if (month === 12) {
    const day = `${year}-12-25`
    out.set(day, [CHRISTMAS_MARK, ...(out.get(day) ?? [])])
  }
  return out
}

/** The key under the month: each icon shown once, in the order of the month's days. */
export function marksKey(marks: ReadonlyMap<string, readonly CalendarMark[]>): CalendarMark[] {
  const seen = new Set<string>()
  const out: CalendarMark[] = []
  for (const day of [...marks.keys()].sort()) {
    for (const m of marks.get(day)!) {
      if (seen.has(m.name)) continue
      seen.add(m.name)
      out.push(m)
    }
  }
  return out
}

export interface DayCelebration extends CalendarMark {
  /** the keepsake line, or undefined when this celebration has no keepsake that year */
  keepsake?: string
}

/**
 * What the day panel says about the celebrations on `day`: "🎄 Christmas", and for a day with a
 * keepsake that year, the keepsake once she found it (read on one of its days; her birthday's
 * present comes with the day), or that it is still to find or was not found. A keepsake she has
 * not found stays a surprise, as in her collection.
 */
export function dayCelebrations(day: string, s: CelebrationSettings, readingDays: ReadonlySet<string>, today: string): DayCelebration[] {
  const out: DayCelebration[] = isChristmas(day) ? [{ ...CHRISTMAS_MARK }] : []
  for (const o of celebrationsOn(day, s)) {
    // New Year's Day (1 January) has its own name; its icon stays the fireworks
    const mark: CalendarMark = { emoji: celebrationOf(o.id).emoji, name: celebrationName(o, day) }
    const k = keepsakeFor(o.id, o.year)
    if (!k || o.to < KEEPSAKES_SINCE) {
      out.push(mark)
      continue
    }
    const keepsake = keepsakeFound(o, readingDays, today)
      ? `Keepsake: ${k.emoji} ${k.name}`
      : o.to >= today
        ? 'A keepsake to find: read on this day'
        : 'Keepsake not found'
    out.push({ ...mark, keepsake })
  }
  return out
}
