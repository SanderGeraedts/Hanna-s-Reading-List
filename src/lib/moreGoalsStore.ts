/**
 * The more-goals setting as saved in the extras entry (D-0107; see moreGoals.ts). No imports, so
 * extras.ts (which the server reads too) stays light.
 */
export interface MoreGoals {
  /** the monthly goal: `k` books (`b`) or pages (`p`), `n` of them */
  m?: { k: 'b' | 'p'; n: number }
  /** pages goal per year */
  p?: Record<string, number>
  /** pile goal per year: how many books smaller the pile should be by the year's end */
  pile?: Record<string, number>
  /** the last year whose New Year goal card she finished or skipped (fresh start, T-0174) */
  fs?: number
}

const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max
const YEARS_KEPT = 3

function cleanYears(raw: unknown, max: number): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const out: Record<string, number> = {}
  const years = Object.keys(raw)
    .filter((y) => /^\d{4}$/.test(y) && isInt((raw as Record<string, unknown>)[y], 1, max))
    .sort()
    .slice(-YEARS_KEPT)
  for (const y of years) out[y] = (raw as Record<string, number>)[y]
  return years.length ? out : undefined
}

/** Saved goals made safe: unknown values dropped, the newest 3 years kept. */
export function cleanMoreGoals(raw: unknown): MoreGoals | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const out: MoreGoals = {}
  const m = r.m as Record<string, unknown> | undefined
  if (m && (m.k === 'b' || m.k === 'p') && isInt(m.n, 1, m.k === 'b' ? 100 : 100_000)) out.m = { k: m.k, n: m.n }
  const p = cleanYears(r.p, 1_000_000)
  if (p) out.p = p
  const pile = cleanYears(r.pile, 1000)
  if (pile) out.pile = pile
  if (isInt(r.fs, 2000, 3000)) out.fs = r.fs
  return Object.keys(out).length ? out : undefined
}
