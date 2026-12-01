import { createServerFn } from '@tanstack/react-start'
import { CALENDAR_HOST, calendarUrl } from '#/lib/darts/calendarLink'
import { addDaysIso, parseIcal } from '#/lib/darts/ical'
import { windowsFromEvents } from '#/lib/darts/tournaments'
import type { CalendarAnswer } from '#/lib/darts/calendarSync'
import { sessionToken, tokenUserId } from './pocketbase'

/**
 * Her darts calendar (D-0118 §2–§3): Google Calendar's private iCal feed of a calendar she made
 * for darts, an outside service with no key of Sander's (guardrails group 1).
 *
 * The client sends only the two private parts (`<id>/<token>`, D-0117 `c`); this rebuilds the
 * address itself on calendar.google.com, so no other host is ever fetched. 5-second timeout, 2 MB
 * cap, no redirects followed. It returns **only** darts days (400 days back to 60 ahead) and
 * tournament windows; never the address, the token or an event's text. On anything odd it returns
 * null ("no answer") without throwing, and nothing here ever logs.
 */

export const TIMEOUT_MS = 5000
export const MAX_BYTES = 2 * 1024 * 1024
export const DAYS_BACK = 400
export const DAYS_AHEAD = 60

type Fetch = typeof fetch

/** The body as text, or null when it is bigger than the cap. */
async function readCapped(res: Response): Promise<string | null> {
  const length = Number(res.headers.get('content-length') ?? '0')
  if (length > MAX_BYTES) return null
  if (!res.body) return null
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  const all = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    all.set(c, at)
    at += c.byteLength
  }
  return new TextDecoder().decode(all)
}

/** Reads her darts calendar; null on any failure. Exported for the tests (with a stand-in fetch). */
export async function readDartsCalendar(c: unknown, today: string, fetcher: Fetch = fetch): Promise<CalendarAnswer | null> {
  try {
    const url = calendarUrl(c)
    if (!url || url.hostname !== CALENDAR_HOST || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null
    const res = await fetcher(url, {
      headers: { Accept: 'text/calendar', 'User-Agent': 'HannasReadingList/0.1 (personal reading list app)' },
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok || res.status !== 200) return null
    const text = await readCapped(res)
    if (text === null) return null
    const events = parseIcal(text, addDaysIso(today, -DAYS_BACK), addDaysIso(today, DAYS_AHEAD))
    const days = [...new Set(events.map((e) => e.day))].sort()
    return { days, windows: windowsFromEvents(events) }
  } catch {
    return null
  }
}

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/**
 * The server function the Darts tab calls. POST, so the two parts never sit in an address bar or an
 * access log; only a signed-in user gets an answer.
 */
export const getDartsCalendar = createServerFn({ method: 'POST' })
  .validator((input: { c: string; today: string }) => ({
    c: typeof input?.c === 'string' ? input.c.slice(0, 100) : '',
    today: isDay(input?.today) ? input.today : '',
  }))
  .handler(async ({ data }): Promise<CalendarAnswer | null> => {
    try {
      const token = sessionToken()
      if (!token || !tokenUserId(token)) return null
    } catch {
      return null
    }
    return readDartsCalendar(data.c, data.today)
  })
