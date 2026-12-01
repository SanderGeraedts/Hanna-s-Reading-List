import type { Book } from './library'

/**
 * Kept days (T-0143, D-0110): a reading day of a book she removed, that no book left on her
 * shelf covers, keeps counting. They ride in the extras entry (D-0107) as one small bitmap per
 * year: bit *i* is day-of-year *i* (1 January = 0, always 366 bits), packed into 46 bytes, least
 * significant bit first, written as base64 without padding (62 characters).
 *
 * A kept day says only "she read": no pages, minutes, book, colour or reward (D-0110 §5).
 *
 * This file imports only a type, so `extras.ts` can use it without a cycle.
 */

/** `yyyy` → the year's bitmap, base64 without padding */
export type KeptDays = Record<string, string>

export const KEPT_BYTES = 46
export const KEPT_YEARS = 10
const KEPT_CHARS = 62

const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d)

/** Day of the year, 1 January = 0, counted the same everywhere (no time zones). */
export function dayOfYear(day: string): number {
  const y = Number(day.slice(0, 4))
  return (Date.UTC(y, Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) - Date.UTC(y, 0, 1)) / 86_400_000
}

export const dayAt = (year: number, i: number) => new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10)

/** A year bitmap's bytes as base64 without padding (D-0110; darts days reuse it, D-0117). */
export function toBase64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/=+$/, '')
}

/** The year's 46 bytes, or null when the value isn't one. */
export function fromBase64(value: unknown): Uint8Array | null {
  if (typeof value !== 'string' || value.length !== KEPT_CHARS || !/^[A-Za-z0-9+/]+$/.test(value)) return null
  try {
    const s = atob(value + '==')
    if (s.length !== KEPT_BYTES) return null
    return Uint8Array.from(s, (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

/** Saved kept days made safe (D-0110 §3): `yyyy` keys 2000–2100, 46 bytes each, no empty years, the newest 10. */
export function cleanKeptDays(raw: unknown): KeptDays | undefined {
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
  return Object.fromEntries(years.slice(-KEPT_YEARS))
}

/** Both sets of kept days together: bits are only ever added (D-0110 §3). */
export function mergeKeptDays(a: KeptDays | undefined, b: KeptDays | undefined): KeptDays | undefined {
  const out: Record<string, Uint8Array> = {}
  for (const src of [a, b])
    for (const [y, v] of Object.entries(src ?? {})) {
      const bytes = fromBase64(v)
      if (!bytes) continue
      const into = (out[y] ??= new Uint8Array(KEPT_BYTES))
      for (let i = 0; i < KEPT_BYTES; i++) into[i] |= bytes[i]
    }
  return cleanKeptDays(Object.fromEntries(Object.entries(out).map(([y, bytes]) => [y, toBase64(bytes)])))
}

/** These days added to the kept days. */
export function addKeptDays(kept: KeptDays | undefined, days: Iterable<string>): KeptDays | undefined {
  const out: Record<string, Uint8Array> = {}
  for (const day of days) {
    if (!isDay(day)) continue
    const i = dayOfYear(day)
    if (!(i >= 0 && i < 366)) continue
    const into = (out[day.slice(0, 4)] ??= new Uint8Array(KEPT_BYTES))
    into[i >> 3] |= 1 << (i & 7)
  }
  return mergeKeptDays(kept, Object.fromEntries(Object.entries(out).map(([y, bytes]) => [y, toBase64(bytes)])))
}

/** The kept days as `yyyy-mm-dd` days. */
export function keptDaySet(kept: KeptDays | undefined): Set<string> {
  const days = new Set<string>()
  for (const [y, v] of Object.entries(kept ?? {})) {
    const bytes = fromBase64(v)
    if (!bytes) continue
    for (let i = 0; i < 366; i++) {
      if (!(bytes[i >> 3] & (1 << (i & 7)))) continue
      const day = dayAt(Number(y), i)
      // bit 365 in a common year is unused: it would be 1 January of the next year
      if (day.startsWith(`${y}-`)) days.add(day)
    }
  }
  return days
}

/**
 * **The one function** (D-0110 §4): the days she read, as `yyyy-mm-dd`. A day with any amount
 * in a book's reading log, and every kept day. Every reader that asks "did she read on this
 * day?" uses it; what counts pages, minutes, books or rewards stays on the books.
 */
export function readingDays(books: readonly Pick<Book, 'readingLog'>[], kept?: ReadonlySet<string>): Set<string> {
  const days = new Set<string>(kept)
  for (const b of books) for (const [day, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0) days.add(day)
  return days
}

/** The days of a book she removes that no book left covers: the days to keep (D-0110 §1). */
export function daysToKeep(removed: Pick<Book, 'readingLog'>, remaining: readonly Pick<Book, 'readingLog'>[]): string[] {
  const covered = readingDays(remaining)
  return Object.entries(removed.readingLog ?? {})
    .filter(([day, amount]) => amount > 0 && isDay(day) && !covered.has(day))
    .map(([day]) => day)
    .sort()
}

/**
 * The kept days to save back when the server's list wins on load (D-0110 §3): this browser's
 * kept days ORed into the server's, or undefined when the server already has every one. A day
 * kept while offline, or while the save failed, is then never lost at the next reload.
 */
export function keptToSaveBack(server: KeptDays | undefined, here: KeptDays | undefined): KeptDays | undefined {
  const merged = mergeKeptDays(server, here)
  const before = cleanKeptDays(server)
  return JSON.stringify(merged ?? {}) === JSON.stringify(before ?? {}) ? undefined : merged
}
