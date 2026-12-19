import { KINDS, MAX_BEDS, RECIPES } from './catalogue'

/**
 * The 🥕 Veg patch's saved state (T-0189): one small `veg` key in the extras entry (D-0107), so
 * every device shows the same beds, pantry and cookbook and the server at Sander's home never
 * changes. At its very most about 400 bytes (the budget test checks it). Only imports the
 * catalogue, which imports nothing.
 *
 * Everything here only grows, so two devices merge without losing a pick or a recipe: a bed keeps
 * the copy with more picks, the vegetables picked and the recipes cooked keep the larger count.
 * The pantry is never saved: it is what was picked minus what the cooked recipes used up.
 */
export interface Veg {
  /** beds by number: [pages read in all when it was sown, picks so far, the vegetable growing (its place in KINDS)]; a missing bed holds its first seed */
  b?: Array<[number, number, number] | null>
  /** vegetables picked in all, by their place in KINDS */
  g?: number[]
  /** times each recipe was cooked, by its place in RECIPES */
  c?: number[]
  /** how many recipes the cookbook had when she saw "You cooked every recipe!" */
  h?: number
  /** the moonlit bed (T-0225), like a bed but sown at sleep-read pages in all; missing: its first sprig of lavender */
  m?: [number, number, number]
}

export const MAX_SOWN_AT = 9_999_999
export const MAX_PICKS = 9_999
export const MAX_GOT = 999
export const MAX_COOKED = 999

const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max

/** A list of counts made safe: whole numbers within the cap, at most `n` long, no trailing zeros. */
function counts(raw: unknown, n: number, cap: number): number[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out = raw.slice(0, n).map((x) => (isInt(x, 0, cap) ? x : 0))
  while (out.length && out[out.length - 1] === 0) out.pop()
  return out.length ? out : undefined
}

function cleanBed(raw: unknown): [number, number, number] | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null
  const [at, picks, kind] = raw
  if (!isInt(at, 0, MAX_SOWN_AT) || !isInt(picks, 0, MAX_PICKS) || !isInt(kind, 0, KINDS.length - 1)) return null
  return [at, picks, kind]
}

/** A saved veg patch made safe, or undefined when there is nothing in it. */
export function cleanVeg(raw: unknown): Veg | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const out: Veg = {}
  if (Array.isArray(r.b)) {
    const beds = r.b.slice(0, MAX_BEDS).map(cleanBed)
    while (beds.length && beds[beds.length - 1] === null) beds.pop()
    if (beds.length) out.b = beds
  }
  const g = counts(r.g, KINDS.length, MAX_GOT)
  if (g) out.g = g
  const c = counts(r.c, RECIPES.length, MAX_COOKED)
  if (c) out.c = c
  if (isInt(r.h, 1, 999)) out.h = r.h
  const m = cleanBed(r.m)
  if (m) out.m = m
  return Object.keys(out).length ? out : undefined
}

const maxOf = (a: readonly number[] | undefined, b: readonly number[] | undefined): number[] =>
  Array.from({ length: Math.max(a?.length ?? 0, b?.length ?? 0) }, (_, i) => Math.max(a?.[i] ?? 0, b?.[i] ?? 0))

/**
 * Two copies merged (this device's and the server's, or a view's and the latest): each bed from
 * the copy that picked it more often (`a` at a tie), each count the larger of the two.
 */
export function mergeVeg(a: Veg | undefined, b: Veg | undefined): Veg | undefined {
  const ca = cleanVeg(a)
  const cb = cleanVeg(b)
  if (!ca || !cb) return ca ?? cb
  const n = Math.max(ca.b?.length ?? 0, cb.b?.length ?? 0)
  const beds = Array.from({ length: n }, (_, i) => {
    const x = ca.b?.[i] ?? null
    const y = cb.b?.[i] ?? null
    if (!x || !y) return x ?? y
    return y[1] > x[1] ? y : x
  })
  const h = Math.max(ca.h ?? 0, cb.h ?? 0)
  // the moonlit bed (T-0225): the copy that picked it more often, like the other beds
  const m = !ca.m || !cb.m ? (ca.m ?? cb.m) : cb.m[1] > ca.m[1] ? cb.m : ca.m
  return cleanVeg({ b: beds, g: maxOf(ca.g, cb.g), c: maxOf(ca.c, cb.c), ...(h && { h }), ...(m && { m }) })
}

/** What to send up after loading: the merge, when it holds something the server's copy lacks. */
export function vegToSaveBack(server: Veg | undefined, here: Veg | undefined): Veg | undefined {
  const merged = mergeVeg(server, here)
  return JSON.stringify(merged ?? {}) === JSON.stringify(cleanVeg(server) ?? {}) ? undefined : merged
}
