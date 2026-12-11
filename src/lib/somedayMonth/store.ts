/**
 * The Someday book of the month's saved state (T-0198, Hanna 11 December 2026): one small `sdMonth`
 * key in the extras entry (D-0107), so the server at Sander's home never changes. Imports nothing,
 * so extras.ts can clean it without a cycle; the logic with her books is in ../somedayMonth.ts.
 *
 * - `p`: the picks of the newest months, by month ('2026-12'): `b` the book (its id, cut to its
 *   first 8 characters to keep the entry small: a book id is a random UUID, so 8 characters tell
 *   her books apart), `r: 1` once "Pick another" is used, `u` when it last changed (ms). At most
 *   MAX_PICKS months are kept.
 * - `y`: older months folded into a year (D-0033 style: the outcome only, not the book): 12
 *   characters per year, `1` the month's star lit, `0` no star, `-` nothing (no pick, or not
 *   folded). At most MAX_YEARS years are kept. A month in `y` is never also in `p`.
 *
 * Two devices merge month by month: a used "Pick another" wins, then the newest change; folded
 * years merge character by character, a lit star winning.
 */
export interface SdPick {
  b: string
  r?: 1
  u: number
}

export interface SdMonth {
  p?: Record<string, SdPick>
  y?: Record<string, string>
}

/** Months kept in full (this month and last month, one to spare). */
export const MAX_PICKS = 3
/** Folded years kept (this year and last year). */
export const MAX_YEARS = 2
/** How much of a book id is saved. */
export const ID_CHARS = 8

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const YEAR_RE = /^\d{4}$/
const FOLD_RE = /^[-01]{12}$/
const ID_RE = /^[\w-]{1,8}$/

/** A book id as saved: its first ID_CHARS characters. */
export const shortId = (id: string) => id.slice(0, ID_CHARS)

/** Is month `m` folded in `y` (its character is not '-')? */
export const isFoldedIn = (y: Record<string, string> | undefined, m: string) => {
  const s = y?.[m.slice(0, 4)]
  return !!s && s[Number(m.slice(5, 7)) - 1] !== '-'
}

function cleanPick(raw: unknown): SdPick | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const { b, r, u } = raw as Record<string, unknown>
  if (typeof b !== 'string' || !ID_RE.test(b)) return null
  if (typeof u !== 'number' || !Number.isFinite(u) || u < Date.UTC(2020, 0, 1)) return null
  return { b, ...(r === 1 && { r: 1 as const }), u: Math.round(u) }
}

/** A saved value made safe, or undefined when there is nothing in it. */
export function cleanSdMonth(raw: unknown): SdMonth | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const { p, y } = raw as Record<string, unknown>
  const years: Array<[string, string]> = []
  if (y && typeof y === 'object' && !Array.isArray(y)) {
    for (const [k, v] of Object.entries(y as Record<string, unknown>)) {
      if (YEAR_RE.test(k) && typeof v === 'string' && FOLD_RE.test(v) && v !== '-'.repeat(12)) years.push([k, v])
    }
  }
  years.sort((a, b) => b[0].localeCompare(a[0]))
  const yOut = years.length ? Object.fromEntries(years.slice(0, MAX_YEARS)) : undefined
  const picks: Array<[string, SdPick]> = []
  if (p && typeof p === 'object' && !Array.isArray(p)) {
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      const pick = MONTH_RE.test(k) ? cleanPick(v) : null
      if (pick && !isFoldedIn(yOut, k)) picks.push([k, pick])
    }
  }
  picks.sort((a, b) => b[0].localeCompare(a[0]))
  const pOut = picks.length ? Object.fromEntries(picks.slice(0, MAX_PICKS)) : undefined
  if (!pOut && !yOut) return undefined
  return { ...(pOut && { p: pOut }), ...(yOut && { y: yOut }) }
}

/** Which of two copies of one month's pick wins: a used "Pick another", then the newest change. */
function winner(a: SdPick | undefined, b: SdPick | undefined): SdPick | undefined {
  if (!a || !b) return a ?? b
  if ((a.r ?? 0) !== (b.r ?? 0)) return a.r ? a : b
  if (a.u !== b.u) return a.u > b.u ? a : b
  // the same moment on two devices: the same one wins everywhere
  return a.b >= b.b ? a : b
}

const RANK: Record<string, number> = { '-': 0, '0': 1, '1': 2 }

/** Two copies merged (this device's and the server's). */
export function mergeSdMonth(a: SdMonth | undefined, b: SdMonth | undefined): SdMonth | undefined {
  const ca = cleanSdMonth(a)
  const cb = cleanSdMonth(b)
  if (!ca || !cb) return ca ?? cb
  const y: Record<string, string> = {}
  for (const k of new Set([...Object.keys(ca.y ?? {}), ...Object.keys(cb.y ?? {})])) {
    const x = ca.y?.[k] ?? '-'.repeat(12)
    const z = cb.y?.[k] ?? '-'.repeat(12)
    y[k] = Array.from(x, (c, i) => (RANK[c] >= RANK[z[i]] ? c : z[i])).join('')
  }
  const p: Record<string, SdPick> = {}
  for (const k of new Set([...Object.keys(ca.p ?? {}), ...Object.keys(cb.p ?? {})])) {
    const w = winner(ca.p?.[k], cb.p?.[k])
    if (w) p[k] = w
  }
  return cleanSdMonth({ p, y })
}

/** What to send up after loading: the merge, when it holds something the server's copy lacks. */
export function sdMonthToSaveBack(server: SdMonth | undefined, here: SdMonth | undefined): SdMonth | undefined {
  const merged = mergeSdMonth(server, here)
  return JSON.stringify(merged ?? {}) === JSON.stringify(cleanSdMonth(server) ?? {}) ? undefined : merged
}
