/**
 * The Checkout of the day as a puzzle (Hanna, 29 November, T-0153): she is shown only the number
 * and throws up to three darts; any real checkout counts: the right total, at most three darts,
 * the last one a double or the bullseye. Nothing is saved but a device's "solved today".
 */

export type Ring = 'S' | 'D' | 'T'
/** a dart: a single, double or treble of 1–20, the outer bull (25) or the bullseye (50) */
export type PuzzleDart = { ring: Ring; n: number } | { bull: 25 | 50 }

export const MAX_DARTS = 3

export const dartValue = (d: PuzzleDart) => ('bull' in d ? d.bull : d.n * (d.ring === 'S' ? 1 : d.ring === 'D' ? 2 : 3))
/** "20", "D16", "T19", "25", "Bull": the way the checkout table writes them */
export const dartLabel = (d: PuzzleDart) => ('bull' in d ? (d.bull === 50 ? 'Bull' : '25') : d.ring === 'S' ? String(d.n) : `${d.ring}${d.n}`)
const finishes = (d: PuzzleDart) => ('bull' in d ? d.bull === 50 : d.ring === 'D')

export type PuzzleResult =
  | { kind: 'empty' }
  | { kind: 'shot' }
  | { kind: 'bust'; total: number }
  | { kind: 'short'; total: number }
  | { kind: 'no-double'; total: number }
  | { kind: 'too-many' }

/** What her darts make of the target. */
export function checkDarts(target: number, darts: readonly PuzzleDart[]): PuzzleResult {
  if (darts.length === 0) return { kind: 'empty' }
  if (darts.length > MAX_DARTS) return { kind: 'too-many' }
  const total = darts.reduce((t, d) => t + dartValue(d), 0)
  if (total > target) return { kind: 'bust', total }
  if (total < target) return { kind: 'short', total }
  return finishes(darts[darts.length - 1]) ? { kind: 'shot' } : { kind: 'no-double', total }
}

/**
 * Her throw is over and is checked by itself (Hanna, 3 December: no Check button): the dart that
 * reaches 0 (the finishing double, or a wrong last dart on the right total), a bust past it, or the
 * third dart.
 */
export function throwDone(target: number, darts: readonly PuzzleDart[]): boolean {
  if (darts.length === 0) return false
  if (darts.length >= MAX_DARTS) return true
  return darts.reduce((t, d) => t + dartValue(d), 0) >= target
}

/** The words under the darts: "Game shot! ✓", or a gentle try-again with what they add up to. */
export function resultLine(r: PuzzleResult): string | null {
  switch (r.kind) {
    case 'shot':
      return 'Game shot! ✓'
    case 'bust':
      return `Not quite — that's ${r.total}, over the target. Try again.`
    case 'short':
      return `Not quite — that's ${r.total}. Try again.`
    case 'no-double':
      return `Not quite — ${r.total} is right, but the last dart must be a double or the bull.`
    case 'too-many':
      return 'Three darts at most.'
    default:
      return null
  }
}

/** This device remembers a solved day. */
export const solvedKey = (day: string) => `hannas-reading-list:checkout-solved:${day}`

// ---- several routes for one number (Hanna, 29 November) ------------------------------------

const ALL_DARTS: PuzzleDart[] = [
  ...(['T', 'D', 'S'] as const).flatMap((ring) => Array.from({ length: 20 }, (_, i) => ({ ring, n: 20 - i }))),
  { bull: 50 },
  { bull: 25 },
]
const FINALS = ALL_DARTS.filter(finishes)

/**
 * One route's key: the same darts count as the same route whatever order the first ones come
 * in, but only with the same last dart (the double), since that is the finish she chose.
 */
export function routeKey(darts: readonly PuzzleDart[]): string {
  const last = darts[darts.length - 1]
  return [...darts.slice(0, -1).map(dartLabel).sort(), '|', dartLabel(last)].join(' ')
}

const parseLabel = (l: string): PuzzleDart => (l === 'Bull' ? { bull: 50 } : l === '25' ? { bull: 25 } : /^[TD]/.test(l) ? { ring: l[0] as Ring, n: Number(l.slice(1)) } : { ring: 'S', n: Number(l) })

/** "T20, 20, D20" for a key: the first darts biggest first, the finishing double last. */
export function routeWords(key: string): string {
  const [lead, last] = key.includes('|') ? key.split('|').map((p) => p.trim()) : ['', key]
  const first = lead ? lead.split(' ').sort((a, b) => dartValue(parseLabel(b)) - dartValue(parseLabel(a))) : []
  return [...first, last].join(', ')
}

/** Every route to finish `n` in at most three darts, as keys, each once. */
export function allRoutes(n: number): string[] {
  const keys = new Set<string>()
  for (const f of FINALS) {
    const rest = n - dartValue(f)
    if (rest === 0) keys.add(routeKey([f]))
    if (rest <= 0) continue
    for (const a of ALL_DARTS) {
      if (dartValue(a) === rest) keys.add(routeKey([a, f]))
      for (const b of ALL_DARTS) if (dartValue(a) + dartValue(b) === rest) keys.add(routeKey([a, b, f]))
    }
  }
  return [...keys]
}

/** The checkout table's route ("T20 11 Bull") as a key. */
export function tableKey(route: string): string {
  return routeKey(route.split(' ').map(parseLabel))
}

/** The routes she has solved, per number, on this device. */
export const routesKey = 'hannas-reading-list:checkout-routes'
export type SolvedRoutes = Record<string, string[]>

/**
 * Her darts against her solved routes: a route she used before for this number is refused while
 * other routes are left ("You've used … before — find another way!"); once she has used every
 * route, any counts again.
 */
export function checkWithRoutes(target: number, darts: readonly PuzzleDart[], solved: SolvedRoutes): PuzzleResult | { kind: 'used'; route: string } {
  const r = checkDarts(target, darts)
  if (r.kind !== 'shot') return r
  const used = solved[target] ?? []
  const key = routeKey(darts)
  if (used.includes(key) && used.length < allRoutes(target).length) return { kind: 'used', route: routeWords(key) }
  return r
}

/** Her solved routes with this one added (once every route is used, they start again). */
export function withSolved(solved: SolvedRoutes, target: number, darts: readonly PuzzleDart[]): SolvedRoutes {
  const key = routeKey(darts)
  const used = solved[target] ?? []
  const all = allRoutes(target).length
  const next = used.length >= all ? [key] : used.includes(key) ? used : [...used, key]
  return { ...solved, [target]: next }
}

/** A way to show: the table's route unless she used it, else the first route she hasn't. */
export function wayToShow(target: number, tableRoute: string, solved: SolvedRoutes): string {
  const used = solved[target] ?? []
  const first = tableKey(tableRoute)
  if (!used.includes(first)) return tableRoute.split(' ').join(', ')
  const fresh = allRoutes(target).find((k) => !used.includes(k))
  return routeWords(fresh ?? first)
}
