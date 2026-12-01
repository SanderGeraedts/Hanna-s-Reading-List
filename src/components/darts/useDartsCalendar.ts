import { useEffect, useRef, useState } from 'react'
import { getDartsCalendar } from '#/server/dartsCalendar'
import { mergeCalendar } from '#/lib/darts/calendarSync'
import type { CalendarAnswer } from '#/lib/darts/calendarSync'
import { addDaysIso, parseIcal } from '#/lib/darts/ical'
import { windowsFromEvents } from '#/lib/darts/tournaments'
import { hashOf } from '#/lib/darts/players'
import type { DartsState } from './useDarts'

/**
 * Her darts calendar on this device (D-0118 §3): read once a day through the app's server function,
 * the answer (days and windows only, never the link) kept on this device, and written into her
 * darts days from today on. Without an answer the darts days already saved do the work, and only
 * the Darts tab says "Couldn't reach your darts calendar".
 */

const KEY = 'hannas-reading-list:darts-calendar'

interface Kept {
  /** a short hash of the saved parts, so a new link is read again (never the link itself) */
  h: number
  day: string
  answer: CalendarAnswer
}

function readKept(): Kept | null {
  try {
    const raw = localStorage.getItem(KEY)
    const k = raw ? (JSON.parse(raw) as Kept) : null
    return k && Array.isArray(k.answer?.days) && Array.isArray(k.answer?.windows) ? k : null
  } catch {
    return null
  }
}

function keep(k: Kept | null) {
  try {
    if (k) localStorage.setItem(KEY, JSON.stringify(k))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage blocked: it is read again next time */
  }
}

/**
 * In dev only, `localStorage['hannas-reading-list:dev-darts-calendar'] = '1'` answers with a made-up
 * calendar (darts on Tuesdays and Thursdays, the Worlds from 11 December to 3 January) without any
 * fetch, so the darts calendar can be tried with demo data and never a real calendar.
 */
function devAnswer(today: string): CalendarAnswer | null {
  if (!import.meta.env.DEV) return null
  try {
    if (localStorage.getItem('hannas-reading-list:dev-darts-calendar') !== '1') return null
  } catch {
    return null
  }
  // the Thursday four weeks before this week's Thursday
  const wd = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
  const plStart = addDaysIso(today, 3 - wd - 28)
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'DTSTART;TZID=Europe/Amsterdam:20261103T200000',
    'RRULE:FREQ=WEEKLY;BYDAY=TU,TH',
    'SUMMARY:Darts',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20261211',
    'DTEND;VALUE=DATE:20261212',
    'RRULE:FREQ=DAILY;INTERVAL=2;UNTIL=20270103',
    'SUMMARY:Worlds',
    'END:VEVENT',
    // a Premier League season of 8 Thursday nights around today, so its table can be checked
    'BEGIN:VEVENT',
    `DTSTART;TZID=Europe/Amsterdam:${plStart.replace(/-/g, '')}T200000`,
    'RRULE:FREQ=WEEKLY;COUNT=8',
    'SUMMARY:Premier League night',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const events = parseIcal(ics, addDaysIso(today, -400), addDaysIso(today, 60))
  return { days: [...new Set(events.map((e) => e.day))], windows: windowsFromEvents(events) }
}

export interface DartsCalendar {
  /** the last answer kept on this device, or null */
  answer: CalendarAnswer | null
  /** the link is saved but today's read failed */
  failed: boolean
}

export function useDartsCalendar(state: DartsState): DartsCalendar {
  const { darts, today, save } = state
  const c = darts.c
  const [answer, setAnswer] = useState<CalendarAnswer | null>(() => (c ? (readKept()?.answer ?? null) : null))
  const [failed, setFailed] = useState(false)
  const saveRef = useRef({ darts, save })
  saveRef.current = { darts, save }

  useEffect(() => {
    if (!c) {
      setAnswer(null)
      setFailed(false)
      return
    }
    const h = hashOf(c)
    const kept = readKept()
    const apply = (a: CalendarAnswer, before: readonly string[] = []) => {
      setAnswer(a)
      const cur = saveRef.current
      const next = mergeCalendar(cur.darts, a, today, before)
      if (JSON.stringify(next) !== JSON.stringify(cur.darts)) cur.save(next)
    }
    if (kept && kept.h === h && kept.day === today) {
      apply(kept.answer)
      return
    }
    let gone = false
    const fake = devAnswer(today)
    const read = fake ? Promise.resolve(fake) : getDartsCalendar({ data: { c, today } }).catch(() => null)
    void read.then((a) => {
      if (gone) return
      if (!a) {
        setFailed(true)
        if (kept && kept.h === h) setAnswer(kept.answer)
        return
      }
      setFailed(false)
      keep({ h, day: today, answer: a })
      // days the last answer had and this one hasn't are cleared from today on
      apply(a, kept && kept.h === h ? kept.answer.days : [])
    })
    return () => {
      gone = true
    }
  }, [c, today])

  return { answer: c ? answer : null, failed: !!c && failed }
}

/** Forgets the kept answer (the link was removed). */
export const forgetDartsCalendar = () => keep(null)
