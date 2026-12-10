/**
 * The 🌳 Choice tree's saved state (T-0190): one small `tree` key in the extras entry (D-0107).
 * Only her picks are saved; every bonus is worked out from them (choiceTree.ts), and earned
 * cookies stay worked out, never stored (D-0033). Imports nothing, so extras.ts can clean it.
 *
 * Per reading year one short string of branch letters in pick order (at most 20: four branches of
 * five steps): the n-th letter is her pick for the n-th bonus finish of that year. `p` garden path,
 * `c` cookies & creatures, `v` village, `g` veg patch. Years before last year are folded into four
 * digits (the steps of each branch, "5530"), which keeps every bonus they gave; at most
 * MAX_TREE_YEARS years are kept. At its very most about 190 bytes (the budget test checks it).
 */
export type Tree = Record<string, string>

export const BRANCH_LETTERS = ['p', 'c', 'v', 'g'] as const
export type BranchLetter = (typeof BRANCH_LETTERS)[number]

/** Steps on a branch; the last one gives its crown. */
export const STEPS = 5
/** Picks in a year's tree: every step of every branch. */
export const PICKS_PER_YEAR = BRANCH_LETTERS.length * STEPS
/** Years kept in all (this year and last year in full, the ones before folded). */
export const MAX_TREE_YEARS = 10

const YEAR_RE = /^\d{4}$/
const FOLDED_RE = /^[0-5]{4}$/

export const isBranch = (x: unknown): x is BranchLetter => typeof x === 'string' && (BRANCH_LETTERS as readonly string[]).includes(x)

/** Letters made safe: only branch letters, cut off where a branch would get a sixth step. */
export function cleanPicks(raw: string): string {
  const count: Record<string, number> = { p: 0, c: 0, v: 0, g: 0 }
  let out = ''
  for (const ch of raw.slice(0, PICKS_PER_YEAR)) {
    if (!isBranch(ch) || count[ch] >= STEPS) break
    count[ch]++
    out += ch
  }
  return out
}

/** The steps per branch (p, c, v, g) of a year's picks, letters or folded. */
export function stepsOf(value: string): [number, number, number, number] {
  if (FOLDED_RE.test(value)) return value.split('').map(Number) as [number, number, number, number]
  const picks = cleanPicks(value)
  return BRANCH_LETTERS.map((l) => [...picks].filter((c) => c === l).length) as [number, number, number, number]
}

/** A year folded into its four step counts ("5530"). */
export const foldPicks = (value: string): string => stepsOf(value).join('')

/** A year as letters: its own picks, or for a folded year the steps in a fixed order (step 1 of every branch, then step 2, …). */
export function picksOf(value: string | undefined): string {
  if (!value) return ''
  if (!FOLDED_RE.test(value)) return cleanPicks(value)
  const steps = stepsOf(value)
  let out = ''
  for (let s = 1; s <= STEPS; s++) BRANCH_LETTERS.forEach((l, i) => steps[i] >= s && (out += l))
  return out
}

export const isFolded = (value: string | undefined): boolean => !!value && FOLDED_RE.test(value)

const thisYear = () => new Date().getFullYear()

/**
 * A saved tree made safe, or undefined when there is nothing in it. `year` is the current year:
 * years before last year are folded, later years than next year dropped, at most MAX_TREE_YEARS kept.
 */
export function cleanTree(raw: unknown, year = thisYear()): Tree | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const rows: Array<[string, string]> = []
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!YEAR_RE.test(key) || typeof value !== 'string' || Number(key) > year + 1) continue
    const old = Number(key) < year - 1
    let v = isFolded(value) ? value : cleanPicks(value)
    if (old && !isFolded(v)) v = foldPicks(v)
    if (!v || v === '0000') continue
    rows.push([key, v])
  }
  rows.sort((a, b) => b[0].localeCompare(a[0]))
  const kept = rows.slice(0, MAX_TREE_YEARS)
  return kept.length ? Object.fromEntries(kept) : undefined
}

/** One year from two copies: the longer string of picks (one device picked on); folded: each branch's larger count. */
function mergeYear(a: string | undefined, b: string | undefined): string | undefined {
  if (!a || !b) return a ?? b
  if (isFolded(a) || isFolded(b)) {
    const x = stepsOf(a)
    const y = stepsOf(b)
    return x.map((n, i) => Math.max(n, y[i])).join('')
  }
  if (a.length !== b.length) return a.length > b.length ? a : b
  // two devices picked differently at the same time: the same one wins everywhere
  return a >= b ? a : b
}

/** Two copies merged (this device's and the server's): a pick is never lost. */
export function mergeTree(a: Tree | undefined, b: Tree | undefined, year = thisYear()): Tree | undefined {
  const ca = cleanTree(a, year)
  const cb = cleanTree(b, year)
  if (!ca || !cb) return ca ?? cb
  const out: Tree = {}
  for (const key of new Set([...Object.keys(ca), ...Object.keys(cb)])) {
    const v = mergeYear(ca[key], cb[key])
    if (v) out[key] = v
  }
  return cleanTree(out, year)
}

/** What to send up after loading: the merge, when it holds something the server's copy lacks. */
export function treeToSaveBack(server: Tree | undefined, here: Tree | undefined, year = thisYear()): Tree | undefined {
  const merged = mergeTree(server, here, year)
  return JSON.stringify(merged ?? {}) === JSON.stringify(cleanTree(server, year) ?? {}) ? undefined : merged
}
