import type { Darts } from './store'
import { cleanDarts, dartsDays, setDartsDay } from './store'
import { weekOf } from './nights'
import type { Window } from './tournaments'
import { decodeWindows, encodeWindows } from './tournaments'

/**
 * What a calendar answer changes in her darts settings (D-0117 §2, D-0118 §3–§5). Days before
 * today never change, so a past leg stays what it was. From today on, a week with calendar days
 * follows the calendar exactly (an event taken out clears its day); a week without any keeps her
 * Monday ticks. Windows that ended before today stay as they were; the rest come from the answer.
 *
 * `before`: the days of the last answer this device read. A coming day that was in it and is gone
 * now (its event moved or was taken out) is cleared, also in a week left with no event; a day she
 * ticked was never a calendar day, so it stays. (The saved bitmap can't tell the two apart.)
 */

/** The answer the server function gives: days and tournament windows, nothing else. */
export interface CalendarAnswer {
  days: string[]
  windows: Window[]
}

export function mergeCalendar(d: Darts, answer: CalendarAnswer, today: string, before: readonly string[] = []): Darts {
  const cal = new Set(answer.days)
  let next: Darts = { ...d }
  // a tournament that has started keeps its dates and darts days (Hanna, 3 December 2026): its
  // rounds are spread over those days, so a calendar change mid-way never changes a round she played
  const running = decodeWindows(d.t, dartsDays(d)).filter((w) => w.start < today && w.end >= today)
  const frozen = (day: string) => running.some((w) => w.start <= day && day <= w.end)
  for (const day of before) if (day >= today && !frozen(day) && !cal.has(day) && dartsDays(next).has(day)) next = setDartsDay(next, day, false, today)
  const weeks = new Set<string>()
  for (const day of cal) if (day >= today) weeks.add(weekOf(day)[0])
  const have = dartsDays(next)
  for (const monday of weeks)
    for (const day of weekOf(monday)) {
      if (day < today || frozen(day)) continue
      const on = cal.has(day)
      if (have.has(day) !== on) next = setDartsDay(next, day, on, today)
    }
  const fixed = decodeWindows(d.t, dartsDays(next)).filter((w) => w.end < today || (w.start < today && w.end >= today))
  const fresh = answer.windows.filter(
    (w) => w.end >= today && !fixed.some((f) => f.code === w.code && (f.start === w.start || (f.start <= w.end && w.start <= f.end))),
  )
  const t = encodeWindows([...fixed, ...fresh].sort((a, b) => a.start.localeCompare(b.start)))
  if (Object.keys(t).length) next.t = t
  else delete next.t
  return cleanDarts(next) ?? {}
}
