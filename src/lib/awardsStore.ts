/**
 * Her year awards as saved in the extras entry (D-0107; see awards.ts). No imports, so extras.ts
 * (which the server reads too) stays light. Per year: her nominations (`n`, at most 3 books per
 * award) and her winners (`w`, one book per award). Winners are kept for the newest 3 years,
 * nominations only for the newest 2 (award night runs until 31 January), so it stays small.
 */
export interface YearAwards {
  /** nominations: award id → book ids */
  n?: Record<string, string[]>
  /** winners: award id → book id */
  w?: Record<string, string>
}
export type Awards = Record<string, YearAwards>

export const AWARD_IDS = ['best', 'twist', 'char', 'surprise', 'cry', 'cover', 'series', 'unput'] as const
export const MAX_NOMINATIONS = 3
const WINNER_YEARS = 3
const NOMINATION_YEARS = 2

const isId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)
const KNOWN = new Set<string>(AWARD_IDS)

/** Saved awards made safe: unknown awards and odd ids dropped, the newest years kept. */
export function cleanAwards(raw: unknown): Awards | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const years = Object.keys(r)
    .filter((y) => /^\d{4}$/.test(y))
    .sort()
    .slice(-WINNER_YEARS)
  const out: Awards = {}
  years.forEach((y, i) => {
    const v = r[y] as Record<string, unknown> | undefined
    if (!v || typeof v !== 'object') return
    const one: YearAwards = {}
    const w = v.w as Record<string, unknown> | undefined
    if (w && typeof w === 'object')
      for (const k of AWARD_IDS) if (isId(w[k])) (one.w ??= {})[k] = w[k] as string
    const n = v.n as Record<string, unknown> | undefined
    if (i >= years.length - NOMINATION_YEARS && n && typeof n === 'object')
      for (const k of Object.keys(n)) {
        if (!KNOWN.has(k) || !Array.isArray(n[k])) continue
        const ids = [...new Set((n[k] as unknown[]).filter(isId))].slice(-MAX_NOMINATIONS)
        if (ids.length) (one.n ??= {})[k] = ids
      }
    if (one.n || one.w) out[y] = one
  })
  return Object.keys(out).length ? out : undefined
}
