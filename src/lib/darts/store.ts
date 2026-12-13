import { KEPT_BYTES, dayAt, dayOfYear, fromBase64, toBase64 } from '../keptDays'
import type { MatchLevels } from './levels'

/**
 * Her darts settings (D-0117): one compact `darts` key in the extras entry (D-0107), at most 800
 * bytes. Only these keys, never a game, score or reward (D-0116). Every key is optional; unknown
 * keys are dropped. Typed here for all three darts parts (T-0150 Notes).
 *
 * Imports only `keptDays.ts` (no imports of its own at run time), so `extras.ts` can use it
 * without a cycle.
 */
export interface Darts {
  /** her nickname, trimmed, at most 30 characters */
  n?: string
  /** the opponent's name; left out: "The Bookworm" */
  o?: string
  /** chosen flights: an id from the app's list; left out: pastel rainbow */
  f?: string
  /** kick-off day, the first 501 starts (yyyy-mm-dd) */
  k?: string
  /** darts calendar: `<calendar id>/<token>`, only the two private parts (D-0117 §4); never log it */
  c?: string
  /** the darts look outside tournaments: 1 on (D-0119) */
  l?: 1
  /** darts days: `yyyy` → the D-0110 bitmap, newest 2 years */
  d?: Record<string, string>
  /** tournament windows: `yyyy` → 4 characters per tournament (code, start day base 36 ×2, length base 36), at most 16 */
  t?: Record<string, string>
  /** dartboard swaps: `yyyy` → 21 characters (segments 1–20, then the bull), `0` the ready-made goal */
  b?: Record<string, string>
  /** darts ranking winners: `yyyy` → a book id, newest 3 years */
  w?: Record<string, string>
  /** best Order of Merit place ever, 1–999 */
  m?: number
  /**
   * Her easy / normal / hard per 501 match (T-0207): held in memory only, filled in from the
   * account's `games` field (`levels.ts`, `useMatchLevels`) so every view of the 501 plays the same
   * match. Never saved here: `cleanDarts` drops it.
   */
  x?: MatchLevels
}

export const DARTS_BUDGET = 800
export const NAME_MAX = 30
export const DEFAULT_OPPONENT = 'The Bookworm'
export const DEFAULT_NICK = 'Hanna'
export const PASTEL_RAINBOW = 'pastel-rainbow'

const byteSize = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
/** at most `n` characters, counting an emoji as one, so one is never cut in half */
const upTo = (s: string, n: number) => Array.from(s).slice(0, n).join('')
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))
const yearKey = (y: string) => /^\d{4}$/.test(y) && Number(y) >= 2000 && Number(y) <= 2100

/** A `yyyy` record kept to the newest `years`, each value passing `ok`. */
function cleanYears(raw: unknown, years: number, ok: (v: unknown) => string | null): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const out: Array<[string, string]> = []
  for (const [y, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!yearKey(y)) continue
    const clean = ok(v)
    if (clean !== null) out.push([y, clean])
  }
  if (!out.length) return undefined
  out.sort(([a], [b]) => a.localeCompare(b))
  return Object.fromEntries(out.slice(-years))
}

const bitmap = (v: unknown) => {
  const bytes = fromBase64(v)
  return bytes && bytes.some((b) => b !== 0) ? toBase64(bytes) : null
}
const windows = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length <= 64 && /^([a-z][0-9a-z]{3})+$/.test(v) ? v : null)
const board = (v: unknown) => (typeof v === 'string' && /^[0-9a-z]{21}$/.test(v) ? v : null)
const bookId = (v: unknown) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : null)

/** A name made safe: trimmed, at most 30 characters, or nothing. */
export function cleanName(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const s = upTo(v.trim().replace(/\s+/g, ' '), NAME_MAX).trim()
  return s || undefined
}

/** The saved darts key made safe (D-0117 §1, §3): only known keys, each by its rule, under 800 bytes. */
export function cleanDarts(raw: unknown): Darts | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const out: Darts = {}
  const n = cleanName(r.n)
  if (n) out.n = n
  const o = cleanName(r.o)
  if (o && o !== DEFAULT_OPPONENT) out.o = o
  if (typeof r.f === 'string' && /^[a-z0-9-]{1,12}$/.test(r.f) && r.f !== PASTEL_RAINBOW) out.f = r.f
  if (isDay(r.k)) out.k = r.k
  if (typeof r.c === 'string' && r.c.length <= 100 && /^[A-Za-z0-9._%-]+\/[A-Za-z0-9._%-]+$/.test(r.c)) out.c = r.c
  if (r.l === 1) out.l = 1
  const d = cleanYears(r.d, 2, bitmap)
  if (d) out.d = d
  const t = cleanYears(r.t, 2, windows)
  if (t) out.t = t
  const b = cleanYears(r.b, 2, board)
  if (b) out.b = b
  const w = cleanYears(r.w, 3, bookId)
  if (w) out.w = w
  if (Number.isInteger(r.m) && (r.m as number) >= 1 && (r.m as number) <= 999) out.m = r.m as number
  // over budget: the oldest years go first (D-0117 §3)
  const yearly = ['d', 't', 'b', 'w'] as const
  while (byteSize(out) > DARTS_BUDGET) {
    let oldest: { key: (typeof yearly)[number]; year: string } | null = null
    for (const key of yearly)
      for (const year of Object.keys(out[key] ?? {})) if (!oldest || year < oldest.year) oldest = { key, year }
    if (!oldest) break
    const rec = { ...out[oldest.key]! }
    delete rec[oldest.year]
    if (Object.keys(rec).length) out[oldest.key] = rec
    else delete out[oldest.key]
  }
  return Object.keys(out).length ? out : undefined
}

/** Her nickname, or "Hanna" until she picks one. */
export const nickOf = (d: Darts | undefined) => d?.n || DEFAULT_NICK
/** The opponent's name, or "The Bookworm". */
export const opponentOf = (d: Darts | undefined) => d?.o || DEFAULT_OPPONENT

/** Her darts days (D-0117 `d`) as `yyyy-mm-dd`. */
export function dartsDays(d: Darts | undefined): Set<string> {
  const days = new Set<string>()
  for (const [y, v] of Object.entries(d?.d ?? {})) {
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
 * A darts day turned on or off (D-0117 §2): only today and later days may change, so a past leg
 * stays what it was. A day before `today` is refused (the settings come back unchanged).
 */
export function setDartsDay(d: Darts, day: string, on: boolean, today: string): Darts {
  if (!isDay(day) || day < today) return d
  const y = day.slice(0, 4)
  const i = dayOfYear(day)
  const bytes = fromBase64(d.d?.[y]) ?? new Uint8Array(KEPT_BYTES)
  if (on) bytes[i >> 3] |= 1 << (i & 7)
  else bytes[i >> 3] &= ~(1 << (i & 7))
  const rec = { ...(d.d ?? {}) }
  if (bytes.some((b) => b !== 0)) rec[y] = toBase64(bytes)
  else delete rec[y]
  const next: Darts = { ...d }
  if (Object.keys(rec).length) next.d = rec
  else delete next.d
  return cleanDarts(next) ?? {}
}
