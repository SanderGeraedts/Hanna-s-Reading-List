import type { Dog } from './dog/store'
import { cleanDog, mergeDog } from './dog/store'
import type { Darts } from './darts/store'
import { mergeCheckout } from './darts/checkoutStore'
import type { Extras, Treat } from './extras'
import { extrasEmpty, extrasEntry, extrasFrom, extrasOf, isExtras, listToSave, withoutExtras } from './extras'
import { KEPT_BYTES, fromBase64, mergeKeptDays, toBase64 } from './keptDays'
import { mergeRepaired } from './repair'
import { mergeSint } from './sintStore'
import { mergeConcerts } from './concerts'
import { mergeArrangement } from './arrangeStore'
import { mergeVeg } from './veg/store'
import { mergeTree } from './tree/store'
import { mergeSdMonth } from './somedayMonth/store'
import { mergeGarden } from './walledGarden'
import { mergePack } from './packing'
import { mergeBind } from './bookbinding'
import { mergePost } from './bookPost/store'
import { mergeListening } from './podcasts/listening'
import type { Podcast } from './podcasts/store'
import type { Holiday } from './holidayStore'
import { MAX_NOMINATIONS } from './awardsStore'
import type { YearAwards } from './awardsStore'
import { MAX_CHALLENGES, cleanChallenges } from './ownChallenges'
import type { OwnChallenge } from './ownChallenges'

/**
 * Her challenges and extras from two devices put together (T-0297).
 *
 * The server keeps them as one list and writes the whole of it, so a device has to put only *its own
 * change* on the newest list. It knows what it changed by comparing with `base`: the last list this
 * device knows her account had. For every challenge and every setting:
 *
 * - changed only here: this device's; changed only there: the account's;
 * - the same change on both: that;
 * - changed differently on both (`clash`): the one just made here wins, except on a device that has
 *   never seen the account (`prefer: 'there'`), and she is told;
 * - deleted on one side and untouched on the other: deleted; deleted on one side and *changed* on the
 *   other can't be decided, so it is kept, and she is told.
 *
 * What only grows (kept days, her dog's friendship, concerts, the games…) keeps its own merge.
 */

export interface Ctx {
  /** whose value stays when both changed the same thing */
  prefer: 'here' | 'there'
  /** both changed the same thing, or one deleted what the other changed: she should have a look */
  clash: () => void
}
const quiet = (c: Ctx): Ctx => ({ ...c, clash: () => {} })

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
/** the same text for the same content, whatever the order of the keys; a key set to undefined is no key */
const text = (x: unknown): string =>
  JSON.stringify(x, (_, v: unknown) => (isObject(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)) ?? ''
export const same = (a: unknown, b: unknown) => a === b || text(a) === text(b)

/** One value, as a whole. */
function whole<T>(base: T, here: T, there: T, c: Ctx): T {
  if (same(here, there) || same(there, base)) return here
  if (same(here, base)) return there
  c.clash()
  return c.prefer === 'here' ? here : there
}

/** Settings key by key; anything that isn't a plain object as a whole. */
function each<T>(base: T, here: T, there: T, c: Ctx, rules: Record<string, (b: never, h: never, t: never, c: Ctx) => unknown> = {}): T {
  if (!isObject(here) || !isObject(there)) return whole(base, here, there, c)
  const b: Record<string, unknown> = isObject(base) ? base : {}
  const out: Record<string, unknown> = {}
  for (const k of new Set([...Object.keys(there), ...Object.keys(here)])) {
    const rule = (rules[k] ?? each) as (b: unknown, h: unknown, t: unknown, c: Ctx) => unknown
    const v = rule(b[k], here[k], there[k], c)
    if (v !== undefined) out[k] = v
  }
  return out as T
}

/** A list of marks: there's, without what was taken out here, with what was added here (a mark may stand in it twice). */
function marks<T>(base: readonly T[] | undefined, here: readonly T[] | undefined, there: readonly T[] | undefined): T[] | undefined {
  const less = (from: readonly T[] | undefined, take: readonly T[] | undefined) => {
    const left = [...(take ?? [])]
    return (from ?? []).filter((x) => {
      const i = left.indexOf(x)
      if (i >= 0) left.splice(i, 1)
      return i < 0
    })
  }
  const out = [...less(there, less(base, here)), ...less(here, base)]
  return out.length ? out : undefined
}
/** Every mark this device added is there already (a save that did arrive, though it looked failed): nothing to add up again. */
const arrived = (base: readonly string[] | undefined, here: readonly string[] | undefined, there: readonly string[] | undefined) => {
  const mine = marks(undefined, here, undefined)?.filter((x) => !base?.includes(x)) ?? []
  return mine.length > 0 && mine.every((x) => there?.includes(x)) && (base ?? []).every((x) => here?.includes(x) || !there?.includes(x))
}
/** The same, with everything once. */
const set = <T,>(base: readonly T[] | undefined, here: readonly T[] | undefined, there: readonly T[] | undefined): T[] | undefined => {
  const out = marks(base, here, there)
  return out && [...new Set(out)]
}

/** Things with an id, one by one. */
function things<T>(base: readonly T[] | undefined, here: readonly T[] | undefined, there: readonly T[] | undefined, id: (x: T) => string, merge: (b: T | undefined, h: T, t: T, c: Ctx) => T, c: Ctx): T[] {
  const by = (list: readonly T[] | undefined) => new Map((list ?? []).map((x) => [id(x), x]))
  const b = by(base)
  const h = by(here)
  const t = by(there)
  const out: T[] = []
  /** on one side only: new there, or deleted on the other side; deleted there but changed here stays */
  const alone = (x: T) => {
    const was = b.get(id(x))
    if (was === undefined) return out.push(x)
    if (same(x, was)) return
    c.clash()
    out.push(x)
  }
  for (const x of t.values()) {
    const mine = h.get(id(x))
    if (mine === undefined) alone(x)
    else out.push(merge(b.get(id(x)), mine, x, c))
  }
  for (const x of h.values()) if (!t.has(id(x))) alone(x)
  return out
}

/** A bitmap of days (base64): each day by itself, so two devices can't disagree about more than one day. */
function bits(base: string | undefined, here: string | undefined, there: string | undefined): string | undefined {
  const [b, h, t] = [base, here, there].map((x) => fromBase64(x) ?? new Uint8Array(KEPT_BYTES))
  const out = t.map((x, i) => {
    const changed = h[i] ^ b[i]
    return (x & ~changed) | (h[i] & changed)
  })
  return out.some((x) => x !== 0) ? toBase64(out) : undefined
}
const dayMaps = (b: Record<string, string> | undefined, h: Record<string, string> | undefined, t: Record<string, string> | undefined, c: Ctx) => {
  const out = each(b ?? {}, h ?? {}, t ?? {}, c, new Proxy({}, { get: () => bits }))
  return Object.keys(out).length ? out : undefined
}

/** A count that both devices may have raised: both raises count. (One that is the same on both never comes here.) */
const count = (b: number | undefined, h: number | undefined, t: number | undefined): number | undefined => {
  const n = Math.max(0, (t ?? 0) + (h ?? 0) - (b ?? 0))
  return n || undefined
}
const most = (_: unknown, h: number | undefined, t: number | undefined) => (h === undefined ? t : t === undefined ? h : Math.max(h, t))

/** A board of swaps: 21 characters, one per number. */
function squares(b: string | undefined, h: string | undefined, t: string | undefined, c: Ctx): string | undefined {
  if (!h || !t || h.length !== t.length) return whole(b, h, t, c)
  return [...h].map((x, i) => whole(b?.[i] ?? '0', x, t[i], c)).join('')
}

const mergeDarts = (b: Darts | undefined, h: Darts | undefined, t: Darts | undefined, c: Ctx) =>
  each(b, h ?? {}, t ?? {}, c, {
    d: dayMaps,
    b: (x: Darts['b'], y: Darts['b'], z: Darts['b']) => {
      const out = each(x ?? {}, y ?? {}, z ?? {}, c, new Proxy({}, { get: () => squares }))
      return Object.keys(out).length ? out : undefined
    },
    // worked out by the app: which of the two stays never needs a word
    t: (x: Darts['t'], y: Darts['t'], z: Darts['t']) => each(x, y, z, quiet(c)),
    m: (_: unknown, y?: number, z?: number) => (y && z ? Math.min(y, z) : (y ?? z)),
  } as never)

/**
 * The holiday's dates and its early end belong together. Taken away on one side while the other
 * side changed it: kept. Her beach badges are only ever added.
 */
function mergeHoliday(b: Holiday | undefined, h: Holiday | undefined, t: Holiday | undefined, c: Ctx): Holiday | undefined {
  const rest = (x: Holiday | undefined) => ({ ...x, w: undefined })
  const dates = (x: Holiday | undefined) => ({ f: x?.f, t: x?.t, e: x?.e })
  let out: Holiday
  if (!!h?.f !== !!t?.f) {
    const [set, gone] = h?.f ? [h, t] : [t!, h]
    const touched = !same(rest(set), rest(b))
    // new, or changed after the other side last saw it: it stays
    if (touched && b?.f && !same(rest(gone), rest(b))) c.clash()
    out = touched ? { ...set } : { ...gone }
  } else {
    const d = whole(dates(b), dates(h), dates(t), c)
    out = { ...d }
    const g = whole(b?.g, h?.g, t?.g, c)
    const p = set(b?.p, h?.p, t?.p)
    if (g) out.g = g
    if (p) out.p = p
  }
  const w = [...new Set([...(t?.w ?? []), ...(h?.w ?? [])])].sort()
  if (w.length) out.w = w
  else delete out.w
  for (const k of Object.keys(out) as Array<keyof Holiday>) if (out[k] === undefined) delete out[k]
  return Object.keys(out).length ? out : undefined
}

const LOOKS = ['n', 'c', 'm', 'o', 'h'] as const
/** Her dog: name, colours, companion, outfit and About her one by one; the walk with its route; the rest only grows. */
function mergeDogs(b: Dog | undefined, h: Dog | undefined, t: Dog | undefined, c: Ctx): Dog | undefined {
  if (!h || !t) return h ?? t
  const looks = (x: Dog | undefined): Dog => Object.fromEntries(LOOKS.filter((k) => x?.[k] !== undefined).map((k) => [k, x![k]]))
  // a new route starts its walk again, so the walk goes with the side that picked the route
  const mine = h.r === t.r || h.r !== b?.r ? (h.r !== t.r && t.r !== b?.r ? (t.f ?? '').length <= (h.f ?? '').length : true) : false
  const [walker, other] = mine ? [h, t] : [t, h]
  const out: Dog = { ...mergeDog(other, walker) }
  if (walker.r !== other.r) {
    for (const k of ['b', 's', 'w'] as const) {
      if (walker[k] === undefined) delete out[k]
      else Object.assign(out, { [k]: walker[k] })
    }
  }
  for (const k of LOOKS) delete out[k]
  return cleanDog({ ...out, ...each(looks(b), looks(h), looks(t), c) })
}

const mergeTreat = (b: Treat | undefined, h: Treat, t: Treat, c: Ctx): Treat => each<Treat>(b as Treat, h, t, c, { had: most as never })
const mergePodcast = (b: Podcast | undefined, h: Podcast, t: Podcast, c: Ctx): Podcast =>
  each<Podcast>(b as Podcast, h, t, c, { t: set as never, s: set as never, c: ((x?: number, y?: number, z?: number) => (y === z ? y : count(x, y, z))) as never, h: most as never, v: most as never })

/** One year's awards: the nominations of an award together while they fit, its winner as a whole. */
const mergeYearAwards = (b: YearAwards | undefined, h: YearAwards | undefined, t: YearAwards | undefined, c: Ctx): YearAwards | undefined => {
  const lists = new Proxy({}, {
    get: () => (x: string[] | undefined, y: string[] | undefined, z: string[] | undefined) => {
      const all = set(x, y, z)
      return (all?.length ?? 0) > MAX_NOMINATIONS ? whole(x, y, z, c) : all
    },
  })
  return each(b, h, t, c, { n: ((x: unknown, y: unknown, z: unknown) => each(x ?? {}, y ?? {}, z ?? {}, c, lists)) as never })
}

type Rules = { [K in keyof Extras]-?: (b: Extras[K], h: Extras[K], t: Extras[K], c: Ctx) => Extras[K] }

/** For the merges where only a tie matters: this device's copy first when it changed something. */
const first = <T,>(b: T, h: T, t: T): [T, T] => (same(h, b) ? [t, h] : [h, t])

const RULES: Omit<Rules, 'treatEvery' | 'treatsFrom'> = {
  treats: (b, h, t, c) => {
    const list = things(b, h, t, (x) => x.id, mergeTreat, c)
    return list.length ? list : undefined
  },
  darts: (b, h, t, c) => {
    const out = mergeDarts(b, h, t, c)
    return out && Object.keys(out).length ? out : undefined
  },
  dog: mergeDogs,
  holiday: mergeHoliday,
  practice: (b, h, t, c) => dayMaps(b, h, t, c),
  // a goal's number belongs to its kind (books or pages)
  goals: (b, h, t, c) => each(b, h, t, c, { m: whole as never, fs: most as never }),
  awards: (b, h, t, c) => each(b, h, t, c, new Proxy({}, { get: () => mergeYearAwards })),
  podcasts: (b, h, t, c) => {
    const list = things(b, h, t, (x) => x.i, mergePodcast, c)
    return list.length ? list : undefined
  },
  treehouse: (b, h, t, c) => (arrived(b?.k, h?.k, t?.k) ? t : each(b, h, t, c, { n: count as never, k: marks as never, f: ((x: string[], y: string[], z: string[]) => set(x, y, z)?.sort()) as never })),
  listen: (b, h, t) => (h?.s === t?.s && arrived(b?.u, h?.u, t?.u) ? t : mergeListening(b, h, t)),
  village: (b, h, t) => set(b, h, t),
  attic: (_, h, t) => h ?? t,
  // these only grow, or carry the moment of their newest change
  keptDays: (_, h, t) => mergeKeptDays(t, h),
  repaired: (_, h, t) => mergeRepaired(t, h),
  sint: (_, h, t) => mergeSint(t, h),
  concerts: (_, h, t) => mergeConcerts(t, h),
  sdMonth: (_, h, t) => mergeSdMonth(t, h),
  tree: (_, h, t) => mergeTree(t, h),
  checkout: (b, h, t) => mergeCheckout(...(first(b, h, t).reverse() as [typeof h, typeof h])),
  pack: (b, h, t) => mergePack(...(first(b, h, t).reverse() as [typeof h, typeof h])),
  post: (b, h, t) => mergePost(...(first(b, h, t).reverse() as [typeof h, typeof h])),
  veg: (b, h, t) => mergeVeg(...first(b, h, t)),
  arrange: (b, h, t) => mergeArrangement(...first(b, h, t)),
  garden: (b, h, t) => mergeGarden(...first(b, h, t)),
  bind: (b, h, t) => mergeBind(...first(b, h, t)),
}

/** Only ever added to, also from this device's own copy of the extras. */
const GROWS = ['keptDays', 'dog', 'repaired', 'checkout', 'sint', 'concerts', 'arrange', 'garden', 'pack', 'bind', 'post', 'veg', 'tree', 'sdMonth'] as const

/** Two devices' extras, setting by setting. */
export function mergeExtras(base: Extras, here: Extras, there: Extras, c: Ctx): Extras {
  const out: Extras = {}
  // the wishlist treat is on or off with the moment it was turned on
  const pair = (x: Extras) => (x.treatEvery === undefined ? undefined : { treatEvery: x.treatEvery, treatsFrom: x.treatsFrom })
  Object.assign(out, whole(pair(base), pair(here), pair(there), c))
  for (const k of Object.keys(RULES) as Array<keyof typeof RULES>) {
    if (here[k] === undefined && there[k] === undefined) continue
    const changedHere = !same(here[k], base[k])
    if (!(GROWS as readonly string[]).includes(k) && (!changedHere || same(there[k], base[k]) || same(here[k], there[k]))) {
      const v = changedHere ? here[k] : there[k]
      if (v !== undefined) Object.assign(out, { [k]: v })
      continue
    }
    const v = (RULES[k] as (b: unknown, h: unknown, t: unknown, c: Ctx) => unknown)(base[k], here[k], there[k], c)
    if (v !== undefined) Object.assign(out, { [k]: v })
  }
  return out
}

/** What a challenge counts belongs together; its name, badge and month picks can change by themselves. */
const FREE = ['name', 'badge', 'colour', 'months'] as const
function mergeChallenge(b: OwnChallenge | undefined, h: OwnChallenge, t: OwnChallenge, c: Ctx): OwnChallenge {
  const split = (x: OwnChallenge | undefined) => {
    const free: Record<string, unknown> = {}
    const core: Record<string, unknown> = { ...x }
    for (const k of FREE) {
      if (core[k] !== undefined) free[k] = core[k]
      delete core[k]
    }
    return { free, core }
  }
  const [x, y, z] = [split(b), split(h), split(t)]
  return { ...whole(b && x.core, y.core, z.core, c), ...each(x.free, y.free, z.free, c) } as unknown as OwnChallenge
}

/** Two devices' challenges, without the extras entry. */
export function mergeChallenges(base: readonly OwnChallenge[], here: readonly OwnChallenge[], there: readonly OwnChallenge[], c: Ctx): OwnChallenge[] {
  // nothing new there: exactly this device's list, in its own order
  if (same(there, base)) return [...here]
  return things(base, here, there, (x) => x.id, mergeChallenge, c)
}

/** The same challenges and settings (the extras entry also carries the year it was saved in). */
export const sameList = (a: readonly OwnChallenge[], b: readonly OwnChallenge[]) => same(withoutExtras(a), withoutExtras(b)) && same(extrasOf(a), extrasOf(b))

export interface Merged {
  list: OwnChallenge[]
  extras: Extras
  clash: boolean
  /** together there is more than one saved list can hold: nothing may be sent, or something would be cut off */
  full: boolean
}

/**
 * The account's list with this device's changes on it. `base`: what this device last knew the
 * account had; null when it has never seen it (then everything here was made here). `device`: the
 * extras' copy on this device, for a list with no room for them and for what only grows.
 */
export function mergeLists(base: readonly OwnChallenge[] | null, here: readonly OwnChallenge[], there: readonly OwnChallenge[], device: Extras, year: number): Merged {
  let clash = false
  const c: Ctx = { prefer: base ? 'here' : 'there', clash: () => (clash = true) }
  const own = mergeChallenges(withoutExtras(base ?? []), withoutExtras(here), withoutExtras(there), c)
  const x0 = extrasFrom(base ?? [], device, MAX_CHALLENGES)
  // a full list has no room for the extras: that says nothing about them
  const known = (list: readonly OwnChallenge[]) => (!list.some(isExtras) && withoutExtras(list).length >= MAX_CHALLENGES ? x0 : extrasOf(list))
  const mine = known(here)
  const grown: Extras = { ...mine }
  for (const k of GROWS) {
    const v = (RULES[k] as (b: unknown, h: unknown, t: unknown, c: Ctx) => unknown)(device[k], mine[k], device[k], quiet(c))
    if (v !== undefined) Object.assign(grown, { [k]: v })
  }
  const extras = mergeExtras(x0, grown, known(there), c)
  const list = listToSave(own, extras, year, MAX_CHALLENGES)
  // cut off by the caps, or the extras pushed out by a 50th challenge
  const clean = cleanChallenges([extrasEntry(extras, year), ...own])
  const x = extrasOf(clean)
  const hadEntry = here.some(isExtras) || there.some(isExtras)
  const full =
    own.length > MAX_CHALLENGES ||
    (hadEntry && !extrasEmpty(extras) && own.length >= MAX_CHALLENGES) ||
    withoutExtras(cleanChallenges(own)).length < own.length ||
    (x.treats?.length ?? 0) < (extras.treats?.length ?? 0) ||
    (x.podcasts?.length ?? 0) < (extras.podcasts?.length ?? 0)
  return { list: cleanChallenges(list), extras, clash, full }
}
