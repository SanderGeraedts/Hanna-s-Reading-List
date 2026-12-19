/**
 * 🐨 Home's saved state (T-0247, D-0143): one compact `home` key in the extras entry (D-0107).
 * Imports only the jobs list (which imports nothing), so extras.ts can clean it.
 *
 * | key | what | form |
 * |---|---|---|
 * | `n` | the koala's name | trimmed, at most 20 characters |
 * | `w` | jobs per weekday, Monday..Sunday | 7 digits 0–9 |
 * | `l` | leaves earned | whole number, at most 99999; only grows (Undo aside) |
 * | `a` | the day `d`, `t` and `x` count from | days since 1 January 2026 |
 * | `d` | last done per position | 66 characters: days before `a`, exact to 31, then weeks; `.` never |
 * | `o` | switched-off jobs | a 66-bit set in 11 base64url characters; left out when none |
 * | `t` | the list of day `a` and what waits | per job its position and its age in days (2 characters), at most 12 |
 * | `x` | the wash days of `a`'s week and the laundry ticks | 2 weekday digits + 1 flag character |
 * | `b` | the oboe answer | the lesson week's Monday (base 36, days since 1 Jan 2026) + `y`/`n` |
 *
 * Everything else (today's surprise, the koala's stage, leftovers, mowing season) is worked out.
 */
import { POSITIONS } from './jobs'

export interface Home {
  n?: string
  w?: string
  l?: number
  a?: number
  d?: string
  o?: string
  t?: string
  x?: string
  b?: string
}

export const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const NEVER = '.'
export const MAX_NAME = 20
export const MAX_LEAVES = 99_999
/** at most this many jobs on the list (today's and the ones waiting) */
export const MAX_LIST = 12
/** the last day `a` can be: 1 January 2126 */
export const MAX_DAY = 36_524
export const OFF_CHARS = Math.ceil(POSITIONS / 6)

const B64_RE = /^[A-Za-z0-9_-]*$/
const upTo = (s: string, n: number) => Array.from(s).slice(0, n).join('')
const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max

/** Days before `a` as one character: exact up to 31, then in weeks up to 245 days. */
export function encAgo(days: number): string {
  if (days <= 31) return B64[Math.max(0, days)]
  return B64[Math.min(62, 27 + Math.round(days / 7))]
}
/** One `d` character back to days before `a`, or null for never. */
export function decAgo(ch: string): number | null {
  const k = B64.indexOf(ch)
  if (k < 0) return null
  return k <= 31 ? k : (k - 27) * 7
}

export const emptyDone = () => NEVER.repeat(POSITIONS)

/** The switched-off set from `o`. */
export function offSet(o: string | undefined): Set<number> {
  const out = new Set<number>()
  if (!o) return out
  for (let i = 0; i < o.length; i++) {
    const v = B64.indexOf(o[i])
    for (let b = 0; b < 6; b++) if (v & (1 << b)) out.add(i * 6 + b)
  }
  return out
}
/** A switched-off set as `o`, or undefined when none. */
export function offString(set: ReadonlySet<number>): string | undefined {
  if (!set.size) return undefined
  let s = ''
  for (let i = 0; i < OFF_CHARS; i++) {
    let v = 0
    for (let b = 0; b < 6; b++) if (set.has(i * 6 + b)) v |= 1 << b
    s += B64[v]
  }
  return s
}

export interface Entry {
  p: number
  /** days since it first came up */
  age: number
}
export function listOf(t: string | undefined): Entry[] {
  const out: Entry[] = []
  if (!t) return out
  for (let i = 0; i + 1 < t.length; i += 2) out.push({ p: B64.indexOf(t[i]), age: B64.indexOf(t[i + 1]) })
  return out
}
export const listString = (list: readonly Entry[]): string | undefined =>
  list.length ? list.slice(0, MAX_LIST).map((e) => B64[e.p] + B64[Math.min(63, Math.max(0, e.age))]).join('') : undefined

/** One saved `home` key made safe, or undefined (nothing worth keeping). */
export function cleanHome(raw: unknown): Home | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const out: Home = {}
  if (typeof r.n === 'string' && r.n.trim()) out.n = upTo(r.n.trim(), MAX_NAME)
  if (typeof r.w === 'string' && /^[0-9]{7}$/.test(r.w)) out.w = r.w
  if (isInt(r.l, 0, MAX_LEAVES) && r.l > 0) out.l = r.l
  if (typeof r.b === 'string' && /^[0-9a-z]{1,4}[yn]$/.test(r.b)) out.b = r.b
  if (isInt(r.a, 0, MAX_DAY)) {
    out.a = r.a
    if (typeof r.d === 'string' && r.d.length === POSITIONS && /^[A-Za-z0-9_.-]*$/.test(r.d)) out.d = r.d
    if (typeof r.t === 'string' && r.t.length % 2 === 0 && r.t.length <= MAX_LIST * 2 && B64_RE.test(r.t)) {
      // only real positions, each once
      const seen = new Set<number>()
      const list = listOf(r.t).filter((e) => e.p < 63 && !seen.has(e.p) && seen.add(e.p))
      const t = listString(list)
      if (t) out.t = t
    }
    // two different wash days, never Tuesday (1) or Friday (4), and five laundry flags
    if (typeof r.x === 'string' && /^[02356]{2}[A-Za-z0-9_-]$/.test(r.x)) {
      if (r.x[0] !== r.x[1] && B64.indexOf(r.x[2]) < 32) out.x = r.x
    }
  }
  // switched-off jobs mean something without a day too (she can switch off before she starts)
  if (typeof r.o === 'string' && r.o.length === OFF_CHARS && B64_RE.test(r.o) && offSet(r.o).size) out.o = r.o
  return Object.keys(out).length ? out : undefined
}

/** `d` counted from day `to` instead of day `from` (to ≥ from). */
export function rebaseDone(d: string | undefined, from: number, to: number): string {
  const src = d ?? emptyDone()
  const delta = to - from
  let out = ''
  for (const ch of src) {
    const ago = decAgo(ch)
    out += ago === null ? NEVER : encAgo(ago + delta)
  }
  return out
}

/**
 * Phone and computer (T-0247): the one on the later day wins, with the leaves never fewer than
 * either had and every job done on either device counted as done. Name, numbers, switched-off
 * jobs and the oboe answer come from the winner, else the other.
 */
export function mergeHome(a: Home | undefined, b: Home | undefined): Home | undefined {
  if (!a) return b
  if (!b) return a
  const first = (a.a ?? -1) > (b.a ?? -1) || ((a.a ?? -1) === (b.a ?? -1) && (a.l ?? 0) >= (b.l ?? 0)) ? a : b
  const other = first === a ? b : a
  const out: Home = { ...other, ...first }
  const l = Math.max(a.l ?? 0, b.l ?? 0)
  if (l) out.l = l
  if (first.a !== undefined && other.a !== undefined && other.d) {
    const mine = first.d ?? emptyDone()
    const theirs = rebaseDone(other.d, other.a, first.a)
    let d = ''
    for (let i = 0; i < POSITIONS; i++) {
      const x = decAgo(mine[i])
      const y = decAgo(theirs[i])
      d += x === null ? theirs[i] : y === null || x <= y ? mine[i] : theirs[i]
    }
    out.d = d
  }
  // a key only the loser has, tied to its own day, makes no sense on the winner's day
  if (first.a !== other.a) {
    if (first.t === undefined) delete out.t
    if (first.x === undefined) delete out.x
  }
  return out
}

const same = (h: Home | undefined) => (h ? JSON.stringify(Object.keys(h).sort().map((k) => [k, h[k as keyof Home]])) : '')

/** What to send back up after reading the server: the merge, when it differs from the server's. */
export function homeToSaveBack(server: Home | undefined, local: Home | undefined): Home | undefined {
  const m = mergeHome(server, local)
  return m && same(m) !== same(server) ? m : undefined
}
