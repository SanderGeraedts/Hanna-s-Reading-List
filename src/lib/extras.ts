import type { OwnChallenge } from './ownChallenges'

/**
 * The extras entry (D-0107): small settings that ride in her own challenges, so the server at
 * Sander's home never changes. It is one entry of `kind: 'extras'` and `id: 'extras'`, an
 * `OwnChallenge` with filler fields (so `src/server/shelf.ts` builds unchanged), which
 * `cleanChallenges` keeps and every challenge view skips.
 *
 * Today it holds "Treat yourself" (T-0139): a wishlist book every N first reads, and her own
 * treats in her own words. A later setting is one more optional key with its own cleaner, cap
 * and round-trip test.
 *
 * This file has no imports at run time, so `ownChallenges.ts` can use it without a cycle.
 */

export const EXTRAS_ID = 'extras'
/** What earns a treat. */
export type TreatOn = 'series' | 'streak' | 'book' | 'challenge' | 'goal'
export const TREAT_KINDS: readonly TreatOn[] = ['series', 'streak', 'book', 'challenge', 'goal']

export interface Treat {
  /** `t` + the moment it was made + 4 random characters (`newTreatId`) */
  id: string
  /** her words, at most 60 characters */
  text: string
  on: TreatOn
  /** series key (left out: any series), days in a row, book id, challenge id or year */
  value?: string | number
  /** how many times she ticked "I had it"; left out = 0 */
  had?: number
}

export interface Extras {
  /** a wishlist book every N first reads (2–100); left out = off */
  treatEvery?: number
  /** the moment she turned it on; counting starts here */
  treatsFrom?: number
  treats?: Treat[]
}

export const MAX_TREATS = 20
export const MAX_TREAT_TEXT = 60
export const TREAT_EVERY_MIN = 2
export const TREAT_EVERY_MAX = 100
export const STREAK_MIN = 2
export const STREAK_MAX = 365
/** the extras entry, serialised, stays under this (D-0107 §6) */
export const EXTRAS_BUDGET = 5 * 1024

export const isExtras = (c: Pick<OwnChallenge, 'kind'>): boolean => c.kind === 'extras'

/** Her challenges without the extras entry: what every challenge view gets. */
export const withoutExtras = <T extends Pick<OwnChallenge, 'kind'>>(list: readonly T[]): T[] => list.filter((c) => !isExtras(c))

/** The extras kept in a (cleaned) list, or nothing set. */
export function extrasOf(list: readonly OwnChallenge[]): Extras {
  const e = list.find(isExtras)
  if (!e) return {}
  return {
    ...(e.treatEvery !== undefined && { treatEvery: e.treatEvery }),
    ...(e.treatsFrom !== undefined && { treatsFrom: e.treatsFrom }),
    ...(e.treats !== undefined && { treats: e.treats }),
  }
}

export const extrasEmpty = (x: Extras) => x.treatEvery === undefined && !x.treats?.length

/** The entry that carries the extras, with its filler fields (D-0107 §1). */
export function extrasEntry(x: Extras, year: number): OwnChallenge {
  return {
    id: EXTRAS_ID,
    name: 'Extras',
    target: 1,
    year,
    rule: 'any',
    kind: 'extras',
    ...(x.treatEvery !== undefined && x.treatsFrom !== undefined && { treatEvery: x.treatEvery, treatsFrom: x.treatsFrom }),
    ...(x.treats?.length && { treats: x.treats }),
  }
}

/** Her challenges with these extras first (so the 50-entry cap never cuts them off), or none when nothing is set. */
export function withExtras(challenges: readonly OwnChallenge[], x: Extras, year: number): OwnChallenge[] {
  const rest = withoutExtras(challenges)
  return extrasEmpty(x) ? rest : [extrasEntry(x, year), ...rest]
}

export const byteSize = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length

const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max
const isId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)
/** at most `n` characters, counting an emoji as one, so one is never cut in half */
const upTo = (s: string, n: number) => Array.from(s).slice(0, n).join('')

/** One treat made safe, or null. */
export function cleanTreat(raw: unknown): Treat | null {
  if (!raw || typeof raw !== 'object') return null
  const { id, text, on, value, had } = raw as Record<string, unknown>
  if (!isId(id) || typeof text !== 'string' || !text.trim()) return null
  if (!TREAT_KINDS.includes(on as TreatOn)) return null
  let v: string | number | undefined
  switch (on as TreatOn) {
    case 'series':
      // left out: any series
      if (typeof value === 'string' && value && value.length <= 100) v = value
      else if (value !== undefined) return null
      break
    case 'streak':
      if (!isInt(value, STREAK_MIN, STREAK_MAX)) return null
      v = value
      break
    case 'book':
      if (typeof value !== 'string' || !value || value.length > 100) return null
      v = value
      break
    case 'challenge':
      if (!isId(value)) return null
      v = value
      break
    case 'goal':
      if (!isInt(value, 1900, 3000)) return null
      v = value
      break
  }
  return {
    id,
    text: upTo(text.trim(), MAX_TREAT_TEXT),
    on: on as TreatOn,
    ...(v !== undefined && { value: v }),
    ...(isInt(had, 1, 10_000) && { had }),
  }
}

/**
 * The extras keys of a saved entry made safe (D-0107 §3-6): the setting only with both its
 * keys, at most 20 treats, each once, unknown keys dropped, and the whole entry under 5 kB
 * (the oldest treats go first).
 */
export function cleanExtras(raw: Record<string, unknown>, year: number): Extras {
  const out: Extras = {}
  const { treatEvery, treatsFrom, treats } = raw
  if (
    isInt(treatEvery, TREAT_EVERY_MIN, TREAT_EVERY_MAX) &&
    typeof treatsFrom === 'number' &&
    Number.isFinite(treatsFrom) &&
    treatsFrom > Date.UTC(2020, 0, 1)
  ) {
    out.treatEvery = treatEvery
    out.treatsFrom = Math.round(treatsFrom)
  }
  if (Array.isArray(treats)) {
    const seen = new Set<string>()
    const list: Treat[] = []
    for (const t of treats) {
      const clean = cleanTreat(t)
      if (!clean || seen.has(clean.id)) continue
      seen.add(clean.id)
      list.push(clean)
    }
    // the newest 20; then the oldest go until the entry fits its budget
    const kept = list.slice(-MAX_TREATS)
    while (kept.length && byteSize(extrasEntry({ ...out, treats: kept }, year)) > EXTRAS_BUDGET) kept.shift()
    if (kept.length) out.treats = kept
  }
  return out
}

export const newTreatId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6).padEnd(4, '0')}`

/** When a treat was made, from its id; an id that doesn't carry it counts nothing (Infinity). */
export function treatStart(t: Pick<Treat, 'id'>): number {
  const m = /^t([0-9a-z]+)[0-9a-z]{4}$/.exec(t.id)
  const at = m ? parseInt(m[1], 36) : NaN
  if (Number.isFinite(at) && at > Date.UTC(2020, 0, 1) && at <= Date.now() + 86_400_000) return at
  return Infinity
}

/**
 * What to save (T-0139): her challenges always whole, the extras entry first only while it fits
 * under the server's cap (`MAX_CHALLENGES`, passed in to keep this file free of imports). With
 * `cap` challenges of her own the extras are left out of the saved list, never a challenge.
 */
export function listToSave(challenges: readonly OwnChallenge[], x: Extras, year: number, cap: number): OwnChallenge[] {
  const rest = withoutExtras(challenges)
  return !extrasEmpty(x) && rest.length < cap ? [extrasEntry(x, year), ...rest] : rest
}

/**
 * Her extras: the saved entry, or, when her challenges fill the list and there is no room for it,
 * the copy kept on this device (so treats keep working there).
 */
export function extrasFrom(list: readonly OwnChallenge[], device: Extras, cap: number): Extras {
  if (list.some(isExtras)) return extrasOf(list)
  return withoutExtras(list).length >= cap ? device : {}
}

/** The treats are kept on this device only: her challenges leave no room in the saved list. */
export const extrasOnDeviceOnly = (list: readonly OwnChallenge[], device: Extras, cap: number) =>
  !list.some(isExtras) && withoutExtras(list).length >= cap && !extrasEmpty(device)

/** Why a new challenge can't be added, or undefined while there is room (T-0139). */
export function challengesFullLine(own: number, x: Extras, cap: number): string | undefined {
  if (own >= cap) return `${cap} challenges is the most.`
  if (own >= cap - 1 && !extrasEmpty(x)) return `${cap - 1} challenges is the most: your treats use one place.`
  return undefined
}
