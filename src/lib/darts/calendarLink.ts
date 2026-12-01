/**
 * Her darts calendar link (D-0118 §1, D-0117 `c`). The app accepts only Google's "Secret address
 * in iCal format" of a calendar she made herself:
 *
 *   https://calendar.google.com/calendar/ical/<id>%40group.calendar.google.com/private-<token>/basic.ics
 *
 * and keeps only `<id>/<token>`. The server rebuilds the address from those two parts, on
 * calendar.google.com only. Nothing here logs, throws or returns any part of what was pasted
 * except the two parts, and only for a valid address.
 */

export const CALENDAR_HOST = 'calendar.google.com'
const ID = /^[A-Za-z0-9._-]{1,80}$/
const TOKEN = /^[A-Za-z0-9]{8,64}$/
const MAX = 100

/** `<id>/<token>` from a pasted address, or null when it isn't the secret iCal address. */
export function parseCalendarLink(input: string): string | null {
  if (typeof input !== 'string') return null
  const s = input.trim()
  if (s.length > 400) return null
  const m = /^https:\/\/calendar\.google\.com\/calendar\/ical\/([^/?#]+)(?:%40|@)group\.calendar\.google\.com\/private-([^/?#]+)\/basic\.ics$/i.exec(s)
  if (!m) return null
  const [, id, token] = m
  if (!ID.test(id) || !TOKEN.test(token)) return null
  const c = `${id}/${token}`
  return c.length <= MAX ? c : null
}

/** The two saved parts, checked again (they come from the client); null when they don't pass. */
export function splitCalendarLink(c: unknown): { id: string; token: string } | null {
  if (typeof c !== 'string' || c.length > MAX) return null
  const parts = c.split('/')
  if (parts.length !== 2) return null
  const [id, token] = parts
  return ID.test(id) && TOKEN.test(token) ? { id, token } : null
}

/** The address the server fetches, always on calendar.google.com; null for anything else. */
export function calendarUrl(c: unknown): URL | null {
  const p = splitCalendarLink(c)
  if (!p) return null
  const url = new URL(`https://${CALENDAR_HOST}/calendar/ical/${p.id}%40group.calendar.google.com/private-${p.token}/basic.ics`)
  return url.hostname === CALENDAR_HOST ? url : null
}
