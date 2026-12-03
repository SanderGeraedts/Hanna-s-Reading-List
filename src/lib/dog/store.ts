/**
 * Her dog's settings (D-0120): one compact `dog` key in the extras entry (D-0107), at most 400
 * bytes. Every key is optional; unknown keys are dropped. Typed here for both dog parts (T-0154,
 * T-0155), so part 2 changes no stored shape. The dog's name is her content: it lives only in
 * her saved extras, never in the repository.
 *
 * Its only run-time imports are `about.ts` and `outfits.ts` (no imports), so `extras.ts` can use it without a cycle.
 */
import { cleanAbout } from './about'
import { OUTFIT_LETTERS } from './outfits'
import type { About } from './about'

/** the toy letters of TOYS in walks.ts (kept here so this file imports nothing heavier) */
const TOY_LETTERS = [...'abcdefghijkl']
export interface Dog {
  /** her dog's name, typed by her: trimmed, at most 20 characters (an emoji counts as one) */
  n?: string
  /** coat colours: up to 3 × 6 hex digits run together (coat, feathering, nose & eyes); left out: the model's own */
  c?: string
  /** companion: 1 = the dog does the shelf pet's jobs (D-0121 §6); left out = the shelf pet */
  m?: 1
  /** current route: one letter (D-0123); left out = not picked yet */
  r?: string
  /** the book-countries route's stops: ISO alpha-2 codes run together, at most 16 */
  b?: string
  /** the last day whose walk is settled, yyyy-mm-dd */
  s?: string
  /** tenths of a km walked on the current route through `s`, 0-99,999 */
  w?: number
  /** finished routes, in order: route letters, at most 16 */
  f?: string
  /** toys found on walks and kept: toy letters, at most 16 */
  y?: string
  /** friendship points, 0-99,999; only grows (D-0122) */
  p?: number
  /** the day of the care counts in `a`, yyyy-mm-dd */
  d?: string
  /** that day's care counts: 6 digits (walk, petting, washing, brushing, treats, fetch) */
  a?: string
  /** About her (3 December 2026): favourite toy, treat, spot, habits, age and quirks (about.ts) */
  h?: About
  /** her picked outfit (3 December 2026): one outfit letter (outfits.ts); left out = none */
  o?: string
}

export const DOG_BUDGET = 600
export const DOG_NAME_MAX = 20
export const POINTS_MAX = 99_999
/** the daily caps per care action, in the order of `a` (D-0122 §2) */
export const CARE_CAPS = [1, 3, 1, 1, 2, 2] as const

const byteSize = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
/** at most `n` characters, counting an emoji as one, so one is never cut in half */
const upTo = (s: string, n: number) => {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter
  const parts = Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment) : Array.from(s)
  return parts.slice(0, n).join('')
}
const splitCount = (s: string) => {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<unknown> } }).Segmenter
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s)).length : Array.from(s).length
}
/** How many characters she sees in a name (an emoji counts as one): the Meet-your-dog field uses it. */
export const nameLength = splitCount
/** A typed name cut to 20 characters she sees, for the field (not trimmed, so she can type a space). */
export const cutName = (s: string) => upTo(s, DOG_NAME_MAX)
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))
const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max
const letters = (x: unknown, max: number) => (typeof x === 'string' && x.length > 0 && x.length <= max && /^[a-z]+$/.test(x) ? x : undefined)

/** A name made safe: trimmed, at most 20 characters, or nothing. */
export function cleanDogName(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const s = upTo(v.trim().replace(/\s+/g, ' '), DOG_NAME_MAX).trim()
  return s || undefined
}

/** Care counts made safe: 6 digits, each at most its cap; anything else is none. */
export function cleanCounts(v: unknown): string | undefined {
  if (typeof v !== 'string' || !/^\d{6}$/.test(v)) return undefined
  if (![...v].every((d, i) => Number(d) <= CARE_CAPS[i])) return undefined
  return v === '000000' ? undefined : v
}

/** The saved dog key made safe (D-0120 §2): only known keys, each by its rule, under 400 bytes. */
export function cleanDog(raw: unknown): Dog | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const out: Dog = {}
  const n = cleanDogName(r.n)
  if (n) out.n = n
  if (typeof r.c === 'string' && /^([0-9a-f]{6}){1,3}$/.test(r.c)) out.c = r.c
  if (r.m === 1) out.m = 1
  if (typeof r.r === 'string' && /^[a-z]$/.test(r.r)) out.r = r.r
  if (typeof r.b === 'string' && r.b.length <= 32 && /^([A-Z]{2})+$/.test(r.b)) out.b = r.b
  if (isDay(r.s)) out.s = r.s
  if (isInt(r.w, 0, POINTS_MAX)) out.w = r.w
  const f = letters(r.f, 16)
  if (f) out.f = f
  const y = letters(r.y, 16)
  if (y) out.y = y
  // points only grow: a bad value is dropped (never turned into a lower one); too many is the most
  if (isInt(r.p, 0, Number.MAX_SAFE_INTEGER) && r.p > 0) out.p = Math.min(r.p, POINTS_MAX)
  const a = cleanCounts(r.a)
  if (isDay(r.d)) {
    out.d = r.d
    if (a) out.a = a
  }
  const h = cleanAbout(r.h, TOY_LETTERS)
  if (h) out.h = h
  if (typeof r.o === 'string' && r.o.length === 1 && OUTFIT_LETTERS.includes(r.o)) out.o = r.o
  // quirks go first when it doesn't fit (long emoji), one at a time
  while (out.h?.q && byteSize(out) > DOG_BUDGET) {
    out.h.q = out.h.q.slice(0, -1)
    if (!out.h.q.length) delete out.h.q
  }
  // every other key is bounded (about 300 bytes at most); only a name of 20 long joined emoji
  // could pass the budget, and then it loses its last characters until it fits
  while (out.n && byteSize(out) > DOG_BUDGET) {
    const shorter = cleanDogName(upTo(out.n, Math.max(0, splitCount(out.n) - 1)))
    if (shorter) out.n = shorter
    else delete out.n
  }
  return Object.keys(out).length ? out : undefined
}

/**
 * Two copies of her dog meeting (D-0120 §3): nothing that only grows ever goes down. `p` takes
 * the larger; `w` and `s` for the same route the larger; `f` and `y` the longer; `a` for the same
 * day the larger digit each (else the later day's). Name, colours, companion, About her and the picked outfit come from `b`,
 * the newer copy (the one being saved).
 */
export function mergeDog(a: Dog | undefined, b: Dog | undefined): Dog | undefined {
  if (!a) return cleanDog(b)
  if (!b) return cleanDog(a)
  const out: Dog = { ...a, ...b }
  for (const k of ['n', 'c', 'm', 'r', 'b', 'h', 'o'] as const) if (b[k] === undefined) delete out[k]
  const p = Math.max(a.p ?? 0, b.p ?? 0)
  if (p) out.p = p
  if (a.r && a.r === b.r) {
    const w = Math.max(a.w ?? 0, b.w ?? 0)
    if (w) out.w = w
    const s = [a.s, b.s].filter(Boolean).sort().at(-1)
    if (s) out.s = s
    if (a.b && !b.b) out.b = a.b
  }
  for (const k of ['f', 'y'] as const) {
    const longer = (a[k] ?? '').length > (b[k] ?? '').length ? a[k] : b[k]
    if (longer) out[k] = longer
  }
  if (a.d && b.d) {
    if (a.d === b.d) {
      const x = (a.a ?? '000000').padEnd(6, '0')
      const y = (b.a ?? '000000').padEnd(6, '0')
      out.a = [...x].map((d, i) => String(Math.max(Number(d), Number(y[i])))).join('')
      out.d = a.d
    } else {
      const later = a.d > b.d ? a : b
      out.d = later.d
      if (later.a) out.a = later.a
      else delete out.a
    }
  }
  return cleanDog(out)
}

/** Her coat colours as `#rrggbb`, or nothing where she kept the model's own. */
export function dogColours(d: Dog | undefined): [string?, string?, string?] {
  const c = d?.c ?? ''
  return [0, 1, 2].map((i) => (c.length >= (i + 1) * 6 ? `#${c.slice(i * 6, i * 6 + 6)}` : undefined)) as [string?, string?, string?]
}

/** Up to three `#rrggbb` colours stored the D-0120 way: a colour after a left-out one takes the default's place. */
export function coloursKey(colours: Array<string | undefined>, defaults: readonly string[]): string | undefined {
  const hex = (s: string | undefined, i: number) => (s && /^#[0-9a-fA-F]{6}$/.test(s) ? s : defaults[i]).slice(1).toLowerCase()
  const all = [0, 1, 2].map((i) => hex(colours[i], i))
  // trailing defaults are left out
  while (all.length && all.at(-1) === defaults[all.length - 1].slice(1).toLowerCase()) all.pop()
  return all.length ? all.join('') : undefined
}

/** She has met her dog: a name was typed and Done pressed. */
export const hasMet = (d: Dog | undefined): boolean => !!d?.n

/**
 * When the server's copy comes in (D-0120 §3): this device's progress that the server doesn't
 * have yet (care done offline, or while a save failed) is merged in and saved back; the server's
 * name, colours and companion stay. Nothing to save back: undefined.
 */
export function dogToSaveBack(server: Dog | undefined, local: Dog | undefined): Dog | undefined {
  if (!local) return undefined
  if (!server) return cleanDog(local)
  const merged = mergeDog(local, server)
  if (!merged) return undefined
  const grew = (merged.p ?? 0) > (server?.p ?? 0) || (merged.d === server?.d && (merged.a ?? '') !== (server?.a ?? '')) || (!!merged.d && merged.d > (server?.d ?? ''))
  return grew ? { ...merged, ...(server.n && { n: server.n }) } : undefined
}
