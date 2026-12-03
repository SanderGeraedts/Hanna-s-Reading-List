/**
 * Holiday mode's saved settings (Hanna, 29 November 2026; handover "Holiday mode"): `holiday` in
 * the extras entry (D-0107), so they sync like her other small settings and the server at
 * Sander's home doesn't change. Short keys keep it small (well under 1 kB):
 *
 * - `f`, `t`: the holiday's first and last day (`yyyy-mm-dd`, at most 60 days)
 * - `g`: her holiday goal in books (1–30); left out = the suggested one
 * - `p`: the ids of the books she packed (at most 12)
 * - `e`: the day she ended it early; from that day on it is over
 * - `w`: the first days of the holidays whose goal she reached (the beach badge), at most 20
 *
 * Imports nothing, so `extras.ts` can use it without a cycle.
 */
export interface Holiday {
  f?: string
  t?: string
  g?: number
  p?: string[]
  e?: string
  w?: string[]
}

/**
 * Was holiday mode on that day (`yyyy-mm-dd`)? From its first day to its last, until the day she
 * ended it early. Only the holiday she has set now is known (an older one isn't kept).
 */
export function holidayCovers(h: Holiday | undefined, day: string): boolean {
  if (!h?.f || !h.t) return false
  if (day < h.f || day > h.t) return false
  return !(h.e && day >= h.e)
}

export const HOLIDAY_MAX_DAYS = 60
export const HOLIDAY_GOAL_MAX = 30
export const MAX_PACKED = 12
export const MAX_WON = 20
export const HOLIDAY_BUDGET = 900

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`))
const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64
const span = (f: string, t: string) => (Date.parse(`${t}T00:00:00Z`) - Date.parse(`${f}T00:00:00Z`)) / 86_400_000

/** Saved holiday settings made safe, or undefined when nothing is left. */
export function cleanHoliday(raw: unknown): Holiday | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const { f, t, g, p, e, w } = raw as Record<string, unknown>
  const out: Holiday = {}
  if (isDay(f) && isDay(t) && t >= f && span(f, t) < HOLIDAY_MAX_DAYS) {
    out.f = f
    out.t = t
    if (Number.isInteger(g) && (g as number) >= 1 && (g as number) <= HOLIDAY_GOAL_MAX) out.g = g as number
    if (Array.isArray(p)) {
      const ids = [...new Set(p.filter(isId))].slice(0, MAX_PACKED)
      if (ids.length) out.p = ids
    }
    if (isDay(e) && e >= f && e <= t) out.e = e
  }
  if (Array.isArray(w)) {
    const days = [...new Set(w.filter(isDay))].sort().slice(-MAX_WON)
    if (days.length) out.w = days
  }
  if (!Object.keys(out).length) return undefined
  // never more than its budget: packed books go first, newest last
  while (out.p?.length && new TextEncoder().encode(JSON.stringify(out)).length > HOLIDAY_BUDGET) out.p = out.p.slice(0, -1)
  if (out.p && !out.p.length) delete out.p
  return out
}
