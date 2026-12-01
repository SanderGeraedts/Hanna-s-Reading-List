import { KEPT_BYTES, dayAt, dayOfYear, fromBase64, toBase64 } from './keptDays'

/**
 * Music practice (T-0156, D-0125): one "Practised today" tick a day, kept as `practice` in the
 * extras entry (D-0107): `yyyy` → the D-0110 bitmap (bit *i* = day-of-year *i*, 46 bytes, base64
 * without padding, 62 characters), the newest 5 years, under 400 bytes. No streak, no instrument,
 * no minutes. Only today's bit is ever written (D-0125 §3).
 *
 * Imports only `keptDays.ts` (which imports nothing at run time), so `extras.ts` can use it
 * without a cycle.
 */

/** `yyyy` → the year's practice bitmap */
export type Practice = Record<string, string>

export const PRACTICE_YEARS = 5
export const PRACTICE_BUDGET = 400

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)

/** Saved practice made safe (D-0125 §2): `yyyy` keys 2000–2100, 46 bytes each, no empty years, the newest 5. */
export function cleanPractice(raw: unknown): Practice | undefined {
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
  return Object.fromEntries(years.slice(-PRACTICE_YEARS))
}

/** Was this day practised? */
export function practised(p: Practice | undefined, day: string): boolean {
  if (!isDay(day)) return false
  const bytes = fromBase64(p?.[day.slice(0, 4)])
  if (!bytes) return false
  const i = dayOfYear(day)
  return i >= 0 && i < 366 && (bytes[i >> 3] & (1 << (i & 7))) !== 0
}

/**
 * The practice with only this day's bit set or cleared (D-0125 §3): every other bit, and every
 * other year, stays as it is in `p`. Pass the extras as they are at that moment (the latest
 * loaded, then the device copy), so another device's ticks are never undone.
 */
export function setPractised(p: Practice | undefined, day: string, on: boolean): Practice | undefined {
  if (!isDay(day)) return cleanPractice(p)
  const i = dayOfYear(day)
  if (!(i >= 0 && i < 366)) return cleanPractice(p)
  const y = day.slice(0, 4)
  const bytes = fromBase64(p?.[y]) ?? new Uint8Array(KEPT_BYTES)
  if (on) bytes[i >> 3] |= 1 << (i & 7)
  else bytes[i >> 3] &= ~(1 << (i & 7))
  return cleanPractice({ ...(p ?? {}), [y]: toBase64(bytes) })
}

/** Every practised day as `yyyy-mm-dd`. */
export function practiceDays(p: Practice | undefined): Set<string> {
  const days = new Set<string>()
  for (const [y, v] of Object.entries(p ?? {})) {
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

/** How many of these days were practised. */
export const practisedCount = (days: ReadonlySet<string>, among: Iterable<string>) => {
  let n = 0
  for (const d of among) if (days.has(d)) n++
  return n
}

/** "Practised 5 of 7 days" for Your week (D-0125 §4), or null for 0: no telling-off. */
export const practiceWeekLine = (n: number): string | null => (n > 0 ? `🎵 Practised ${n} of 7 days` : null)

/** "42 practice days" for the year's concert, or null for 0. */
export const practiceDaysLine = (n: number): string | null => (n > 0 ? `${n} practice ${n === 1 ? 'day' : 'days'}` : null)

/**
 * A tick or untick this device made that may not have reached the server yet (T-0156 tester
 * send-back): kept on the device until a save succeeds. On load the server's list wins, so this
 * one change is laid on top of it and saved back; nothing else of the server's is touched, so an
 * untick from another device is never revived.
 */
export interface PendingPractice {
  day: string
  on: boolean
}

/** The one day whose tick changed between two practice records, or null. */
export function practiceChange(before: Practice | undefined, after: Practice | undefined): PendingPractice | null {
  const a = practiceDays(before)
  const b = practiceDays(after)
  for (const d of b) if (!a.has(d)) return { day: d, on: true }
  for (const d of a) if (!b.has(d)) return { day: d, on: false }
  return null
}

/** The server's practice with a pending change laid on it, or null when it already says the same. */
export function practiceToSaveBack(server: Practice | undefined, pending: PendingPractice | null): { practice: Practice | undefined } | null {
  if (!pending || !isDay(pending.day) || practised(server, pending.day) === pending.on) return null
  return { practice: setPractised(server, pending.day, pending.on) }
}

/** A saved pending change made safe, or null. */
export function cleanPending(raw: unknown): PendingPractice | null {
  if (!raw || typeof raw !== 'object') return null
  const { day, on } = raw as Record<string, unknown>
  return isDay(day) && typeof on === 'boolean' ? { day, on } : null
}
