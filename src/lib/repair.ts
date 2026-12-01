import { KEPT_BYTES, dayAt, dayOfYear, fromBase64, toBase64 } from './keptDays'

/**
 * Skip days / streak repair (Hanna, 29 November 2026; handover "Skip days / streak repair").
 *
 * - She earns one skip day for every full 7 days of reading in a row, and saves up to 5.
 * - A missed day breaks a streak, but for 3 days after it she can repair it with a skip day
 *   ("Repair Tuesday? 🛡️ · 3 left" in Waiting for you). After that the chance quietly goes.
 * - A repaired day keeps every streak going (the reading streak, the garden's benches, the
 *   checkout puzzle run, darts moments that need every day read), but it gives no pages,
 *   colour or rewards.
 *
 * Repaired days are kept like kept days (D-0110): `repaired` in the extras entry (D-0107), one
 * 46-byte bitmap per year (bit *i* = day-of-year *i*), base64 without padding, the newest 3
 * years. Bits are only ever added, so two devices never undo each other. How many skip days she
 * has is never saved: it is worked out from her reading days and her repaired days.
 *
 * Imports only `keptDays.ts` (which imports nothing at run time), so `extras.ts` can use it.
 */

/** `yyyy` → the year's bitmap of repaired days */
export type Repaired = Record<string, string>

export const REPAIR_YEARS = 3
/** one skip day for every this many reading days in a row */
export const EARN_EVERY = 7
/** she saves up to this many */
export const MAX_SKIP_DAYS = 5
/** a missed day can be repaired on the 3 days after it */
export const REPAIR_WINDOW = 3

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)

/** Saved repaired days made safe: `yyyy` keys 2000–2100, 46 bytes each, no empty years, the newest 3. */
export function cleanRepaired(raw: unknown): Repaired | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const years: Array<[string, string]> = []
  for (const [y, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}$/.test(y) || Number(y) < 2000 || Number(y) > 2100) continue
    const bytes = fromBase64(v)
    if (!bytes || bytes.every((b) => b === 0)) continue
    years.push([y, toBase64(bytes)])
  }
  if (!years.length) return undefined
  years.sort(([a], [b]) => a.localeCompare(b))
  return Object.fromEntries(years.slice(-REPAIR_YEARS))
}

/** Both sets together: bits are only ever added. */
export function mergeRepaired(a: Repaired | undefined, b: Repaired | undefined): Repaired | undefined {
  const out: Record<string, Uint8Array> = {}
  for (const src of [a, b])
    for (const [y, v] of Object.entries(src ?? {})) {
      const bytes = fromBase64(v)
      if (!bytes) continue
      const into = (out[y] ??= new Uint8Array(KEPT_BYTES))
      for (let i = 0; i < KEPT_BYTES; i++) into[i] |= bytes[i]
    }
  return cleanRepaired(Object.fromEntries(Object.entries(out).map(([y, bytes]) => [y, toBase64(bytes)])))
}

/** This day added to the repaired days. */
export function addRepaired(r: Repaired | undefined, day: string): Repaired | undefined {
  if (!isDay(day)) return cleanRepaired(r)
  const i = dayOfYear(day)
  if (!(i >= 0 && i < 366)) return cleanRepaired(r)
  const bytes = new Uint8Array(KEPT_BYTES)
  bytes[i >> 3] |= 1 << (i & 7)
  return mergeRepaired(r, { [day.slice(0, 4)]: toBase64(bytes) })
}

/** The repaired days as `yyyy-mm-dd`. */
export function repairedDaySet(r: Repaired | undefined): Set<string> {
  const days = new Set<string>()
  for (const [y, v] of Object.entries(r ?? {})) {
    const bytes = fromBase64(v)
    if (!bytes) continue
    for (let i = 0; i < 366; i++) {
      if (!(bytes[i >> 3] & (1 << (i & 7)))) continue
      const day = dayAt(Number(y), i)
      if (day.startsWith(`${y}-`)) days.add(day)
    }
  }
  return days
}

/**
 * The repaired days to save back when the server's list wins on load: this device's ORed into
 * the server's, or undefined when the server already has every one (like `keptToSaveBack`).
 */
export function repairedToSaveBack(server: Repaired | undefined, here: Repaired | undefined): Repaired | undefined {
  const merged = mergeRepaired(server, here)
  const before = cleanRepaired(server)
  return JSON.stringify(merged ?? {}) === JSON.stringify(before ?? {}) ? undefined : merged
}

/**
 * The days that keep a streak going: her reading days (kept days included) and her repaired
 * days. Pass it wherever a *streak* is counted, never where pages, books or reading days are.
 */
export function streakDaySet(kept: ReadonlySet<string> | undefined, repaired: ReadonlySet<string> | undefined): ReadonlySet<string> {
  if (!repaired?.size) return kept ?? new Set()
  if (!kept?.size) return repaired
  return new Set([...kept, ...repaired])
}

const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000
const dayOf = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)

export interface SkipDays {
  /** skip days saved now (0–5) */
  left: number
  /** skip days saved at the end of each day, by day number, for `repairOffer` */
  at: Map<number, number>
}

/**
 * How many skip days she has, worked out day by day from her first reading day to `today`:
 * every 7th reading day of an unbroken run earns one (at most 5 saved), every repaired day uses
 * one. A repaired day keeps the run going but doesn't count towards the next 7. Today counts
 * only once she has read; until then it doesn't break anything.
 */
export function skipDays(read: ReadonlySet<string>, repaired: ReadonlySet<string>, today: string): SkipDays {
  const at = new Map<number, number>()
  const all = [...read, ...repaired].filter((d) => isDay(d) && d <= today)
  if (!all.length) return { left: 0, at }
  const readN = new Set([...read].filter(isDay).map(dayNumber))
  const repairedN = new Set([...repaired].filter(isDay).map(dayNumber))
  const end = dayNumber(today)
  let left = 0
  let real = 0
  for (let n = Math.min(...all.map(dayNumber)); n <= end; n++) {
    if (readN.has(n)) {
      real++
      if (real % EARN_EVERY === 0) left = Math.min(MAX_SKIP_DAYS, left + 1)
    } else if (repairedN.has(n)) {
      left = Math.max(0, left - 1)
    } else if (n < end) {
      real = 0
    }
    at.set(n, left)
  }
  return { left, at }
}

export interface RepairOffer {
  /** the missed day, `yyyy-mm-dd` */
  day: string
  /** skip days saved now */
  left: number
}

/**
 * The missed day she can repair now, or null: the earliest of the last 3 days before today
 * that she didn't read, didn't repair, and that broke a streak (the day before it was read or
 * repaired), while she had a skip day saved by then. One at a time: once it is repaired, a
 * second missed day after it is offered next.
 */
export function repairOffer(read: ReadonlySet<string>, repaired: ReadonlySet<string>, today: string): RepairOffer | null {
  if (!isDay(today)) return null
  const s = skipDays(read, repaired, today)
  if (s.left < 1) return null
  const t = dayNumber(today)
  const kept = (n: number) => read.has(dayOf(n)) || repaired.has(dayOf(n))
  for (let n = t - REPAIR_WINDOW; n < t; n++) {
    if (kept(n) || !kept(n - 1)) continue
    if ((s.at.get(n - 1) ?? 0) < 1) continue
    return { day: dayOf(n), left: s.left }
  }
  return null
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "Tuesday": the missed day's weekday (within 3 days, so never mistaken for another). */
export const weekdayOf = (day: string) => WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()]

/** "Repair Tuesday? 🛡️ · 3 left": no guilt, just the offer. */
export const repairLine = (o: RepairOffer) => `Repair ${weekdayOf(o.day)}? 🛡️ · ${o.left} left`

/** The muted line under it. */
export const REPAIR_NOTE = 'A skip day keeps your streak going. You earn one for every 7 days in a row.'

/** "🛡️ 2 skip days saved", or null with none. */
export const skipDaysLine = (left: number): string | null => (left > 0 ? `🛡️ ${left} skip ${left === 1 ? 'day' : 'days'} saved` : null)
