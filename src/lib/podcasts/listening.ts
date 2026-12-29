/**
 * Podcast listening in darts (Hanna, 5 December 2026): every episode she marks as heard one by one
 * (a Heard tap, or +1 on a hand counter) adds its minutes to the day she tapped it; an episode
 * without a known length counts as NO_LENGTH_MINUTES. In 501 against The Bookworm a day's podcast
 * minutes are darts pages at 5 per 15 minutes (never doubled on a darts night), and they count in
 * her usual day, so The Bookworm keeps pace. Catching up in bulk and skipping count nothing; an
 * un-tick of an episode that counted takes its minutes back.
 *
 * Saved in the extras entry (D-0107) as one compact `listen` key: the first day, then two base-36
 * characters of minutes per calendar day (about 730 bytes a year). No imports, so extras.ts stays light.
 */

export interface Listening {
  /** the first day in `d` (YYYY-MM-DD) */
  s: string
  /** minutes per day from `s`, two base-36 characters each (00 to zz, at most 1295) */
  d: string
  /** what counted lately: `<mark>.<day offset>.<minutes>` (base 36), newest last; an un-tick takes it back */
  u?: string[]
}

/** an episode with no known length (a hand counter, or a feed without durations) */
export const NO_LENGTH_MINUTES = 30
/** darts pages per minute: 5 pages per 15 minutes */
export const PAGES_PER_MINUTE = 5 / 15
export const MAX_DAY_MINUTES = 36 * 36 - 1
export const MAX_UNDO = 20
/** about 15 years of days */
const MAX_DAYS = 5500

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000
const dayOf = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)
const UNDO_RE = /^[0-9a-z]{1,24}\.[0-9a-z]{1,4}\.[0-9a-z]{1,2}$/

/** A saved listening record made safe, or undefined. */
export function cleanListening(raw: unknown): Listening | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  if (!isDay(r.s) || Number.isNaN(dayNumber(r.s)) || typeof r.d !== 'string' || !/^([0-9a-z]{2})*$/.test(r.d) || !r.d.length) return undefined
  const out: Listening = { s: r.s, d: r.d.slice(0, MAX_DAYS * 2) }
  if (Array.isArray(r.u)) {
    const u = r.u.filter((x): x is string => typeof x === 'string' && UNDO_RE.test(x)).slice(-MAX_UNDO)
    if (u.length) out.u = u
  }
  return /[1-9a-z]/.test(out.d) || out.u ? out : undefined
}

function minutesList(l: Listening | undefined): number[] {
  if (!l) return []
  const out: number[] = []
  for (let i = 0; i < l.d.length; i += 2) out.push(parseInt(l.d.slice(i, i + 2), 36) || 0)
  return out
}

const encode = (list: number[]) => list.map((m) => Math.max(0, Math.min(MAX_DAY_MINUTES, Math.round(m))).toString(36).padStart(2, '0')).join('')

/** Her minutes per day (days with none left out). */
export function minutesByDay(l: Listening | undefined): Record<string, number> {
  const out: Record<string, number> = {}
  if (!l) return out
  const start = dayNumber(l.s)
  minutesList(l).forEach((m, i) => {
    if (m > 0) out[dayOf(start + i)] = m
  })
  return out
}

/** Her podcast darts pages per day: whole pages, 5 per 15 minutes. */
export function podcastPagesByDay(l: Listening | undefined): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [day, m] of Object.entries(minutesByDay(l))) {
    const pages = Math.floor(m * PAGES_PER_MINUTE + 1e-9)
    if (pages > 0) out[day] = pages
  }
  return out
}

/** One more episode heard today: `minutes` (no or 0: NO_LENGTH_MINUTES), remembered by `mark` for an un-tick. */
export function addListen(l: Listening | undefined, mark: string, minutes: number | undefined, today: string): Listening | undefined {
  if (!isDay(today) || !/^[0-9a-z]{1,24}$/.test(mark)) return l
  const min = Math.max(1, Math.min(MAX_DAY_MINUTES, Math.round(minutes && minutes > 0 ? minutes : NO_LENGTH_MINUTES)))
  const s = l?.s ?? today
  const list = minutesList(l)
  const at = dayNumber(today) - dayNumber(s)
  if (at < 0 || at >= MAX_DAYS) return l
  while (list.length <= at) list.push(0)
  list[at] = Math.min(MAX_DAY_MINUTES, list[at] + min)
  const u = [...(l?.u ?? []), `${mark}.${at.toString(36)}.${min.toString(36)}`].slice(-MAX_UNDO)
  return cleanListening({ s, d: encode(list), u })
}

/** An un-tick: takes back the minutes `mark` added, when it was one of the latest that counted. */
export function takeListen(l: Listening | undefined, mark: string): Listening | undefined {
  if (!l?.u) return l
  const i = l.u.map((x) => x.split('.')[0]).lastIndexOf(mark)
  if (i < 0) return l
  const [, off, min] = l.u[i].split('.')
  const at = parseInt(off, 36)
  const list = minutesList(l)
  if (at < list.length) list[at] = Math.max(0, list[at] - parseInt(min, 36))
  const u = l.u.filter((_, j) => j !== i)
  return cleanListening({ s: l.s, d: encode(list), ...(u.length && { u }) })
}

/**
 * Two devices' listening together (T-0297): what each added or took back since `base` (what both
 * had) counts, day by day, and the latest marks of both stay, so an un-tick still finds its minutes.
 */
export function mergeListening(base: Listening | undefined, here: Listening | undefined, there: Listening | undefined): Listening | undefined {
  if (!here || !there) return here ?? there
  const [b, h, t] = [base, here, there].map(minutesByDay)
  const s = here.s < there.s ? here.s : there.s
  const days = [...new Set([...Object.keys(h), ...Object.keys(t)])].sort()
  const list: number[] = Array.from({ length: Math.min(MAX_DAYS, dayNumber(days.at(-1) ?? s) - dayNumber(s) + 1) }, () => 0)
  for (const d of days) {
    const at = dayNumber(d) - dayNumber(s)
    if (at < list.length) list[at] = Math.max(0, (t[d] ?? 0) + (h[d] ?? 0) - (b[d] ?? 0))
  }
  // a mark says which day after `s` it counted on: both lists told from the same first day
  const marks = (l: Listening | undefined) =>
    (l?.u ?? []).map((x) => {
      const [mark, off, min] = x.split('.')
      return `${mark}.${(parseInt(off, 36) + dayNumber(l!.s) - dayNumber(s)).toString(36)}.${min}`
    })
  const [mb, mh, mt] = [marks(base), marks(here), marks(there)]
  const u = [...mt.filter((x) => mh.includes(x) || !mb.includes(x)), ...mh.filter((x) => !mt.includes(x) && !mb.includes(x))].slice(-MAX_UNDO)
  return cleanListening({ s, d: encode(list), ...(u.length && { u }) })
}
