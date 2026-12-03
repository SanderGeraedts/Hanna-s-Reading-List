import { addRepaired, cleanRepaired, mergeRepaired, repairedDaySet } from '../repair'
import type { Repaired } from '../repair'
import { dartLabel, routeKey, withSolved } from './checkoutPuzzle'
import type { PuzzleDart, SolvedRoutes } from './checkoutPuzzle'

/**
 * The checkout puzzle's record, synced across her devices (Hanna, 3 December 2026): one
 * `checkout` key in the extras entry (D-0107), so the server at Sander's home never changes.
 *
 * - `p`, `s`, `h`: three day bitmaps, the same as repaired days (one 46-byte bitmap per year,
 *   base64, the newest 3 years): days she played the daily puzzle, solved it, and used a hint.
 *   Bits are only ever added, so two devices never undo each other, and a hint used on any device
 *   counts for that day (Hanna's choice).
 * - `r`: the routes she solved per number, as `121:abc,de;60:fg` (one character per dart, the
 *   finishing dart last), oldest number first, trimmed from the front to stay under 600 characters.
 * - `v`: the view while solving, `l` (what's left) or `o` (off); left out = thrown so far.
 *
 * Old per-device records are not carried over (Hanna: start fresh). Under 1.2 kB in all.
 * Imports only `repair.ts` and `checkoutPuzzle.ts` (neither imports anything else at run time),
 * so `extras.ts` can use it without a cycle.
 */
export interface CheckoutRecord {
  p?: Repaired
  s?: Repaired
  h?: Repaired
  r?: string
  v?: 'l' | 'o'
}

export type CheckoutView = 'thrown' | 'left' | 'off'
export const ROUTES_BUDGET = 600

// one character per dart: singles, doubles, trebles of 1–20, the outer bull and the bull
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const DARTS: PuzzleDart[] = [
  ...(['S', 'D', 'T'] as const).flatMap((ring) => Array.from({ length: 20 }, (_, i) => ({ ring, n: i + 1 }))),
  { bull: 25 },
  { bull: 50 },
]
const LABELS = DARTS.map(dartLabel)
const charOf = (label: string) => CHARS[LABELS.indexOf(label)] ?? ''
const dartOf = (c: string) => DARTS[CHARS.indexOf(c)]

/** A route key ("T11 T20 | D14") as characters, the finishing dart last; '' when it isn't one. */
export function routeCode(key: string): string {
  const [lead, last] = key.includes('|') ? key.split('|').map((p) => p.trim()) : ['', key.trim()]
  const labels = [...(lead ? lead.split(' ') : []), last]
  const code = labels.map(charOf).join('')
  return code.length === labels.length && code.length <= 3 ? code : ''
}

/** Characters back to a route key, or '' when they aren't one. */
export function routeFromCode(code: string): string {
  const darts = Array.from(code, dartOf)
  return darts.length >= 1 && darts.length <= 3 && darts.every(Boolean) ? routeKey(darts) : ''
}

type RouteList = Array<[number, string[]]>

function parseRoutes(r: unknown): RouteList {
  if (typeof r !== 'string') return []
  const out: RouteList = []
  for (const part of r.split(';')) {
    const [n, codes] = part.split(':')
    const num = Number(n)
    if (!Number.isInteger(num) || num < 2 || num > 170 || !codes) continue
    const keys = [...new Set(codes.split(',').map(routeFromCode).filter(Boolean))]
    if (!keys.length) continue
    const at = out.findIndex(([m]) => m === num)
    if (at >= 0) out.splice(at, 1)
    out.push([num, keys])
  }
  return out
}

function writeRoutes(list: RouteList): string | undefined {
  const parts = list.map(([n, keys]) => `${n}:${keys.map(routeCode).filter(Boolean).join(',')}`).filter((p) => !p.endsWith(':'))
  while (parts.length && parts.join(';').length > ROUTES_BUDGET) parts.shift()
  return parts.length ? parts.join(';') : undefined
}

/** A saved record made safe, or nothing when nothing is in it. */
export function cleanCheckout(raw: unknown): CheckoutRecord | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const { p, s, h, r, v } = raw as Record<string, unknown>
  const out: CheckoutRecord = {}
  const pc = cleanRepaired(p)
  const sc = cleanRepaired(s)
  const hc = cleanRepaired(h)
  if (pc) out.p = pc
  if (sc) out.s = sc
  if (hc) out.h = hc
  const rc = writeRoutes(parseRoutes(r))
  if (rc) out.r = rc
  if (v === 'l' || v === 'o') out.v = v
  return Object.keys(out).length ? out : undefined
}

/** Two records together: day bits and routes are only ever added; the view of `b` wins. */
export function mergeCheckout(a: CheckoutRecord | undefined, b: CheckoutRecord | undefined): CheckoutRecord | undefined {
  const routes = parseRoutes(a?.r)
  for (const [n, keys] of parseRoutes(b?.r)) {
    const at = routes.findIndex(([m]) => m === n)
    if (at < 0) routes.push([n, keys])
    else routes[at] = [n, [...new Set([...routes[at][1], ...keys])]]
  }
  const view = b ? b.v : a?.v
  return cleanCheckout({
    p: mergeRepaired(a?.p, b?.p),
    s: mergeRepaired(a?.s, b?.s),
    h: mergeRepaired(a?.h, b?.h),
    r: writeRoutes(routes),
    ...(view && { v: view }),
  })
}

/** What to save back to the server when this device knows more than it does, else nothing. */
export function checkoutToSaveBack(server: CheckoutRecord | undefined, here: CheckoutRecord | undefined): CheckoutRecord | undefined {
  const merged = mergeCheckout(here, server)
  const before = cleanCheckout(server)
  return JSON.stringify(merged ?? {}) === JSON.stringify(before ?? {}) ? undefined : merged
}

// ---- reading it ----------------------------------------------------------------------------

/** n = solved without a hint, h = solved with a hint, x = played (or gave up) but not solved */
export type DayMark = 'n' | 'h' | 'x'
export type PuzzleLog = Record<string, DayMark>

/** The record as one mark per day she played. */
export function logOf(rec: CheckoutRecord | undefined): PuzzleLog {
  const played = repairedDaySet(rec?.p)
  const solved = repairedDaySet(rec?.s)
  const hinted = repairedDaySet(rec?.h)
  const log: PuzzleLog = {}
  for (const d of [...new Set([...played, ...solved])].sort()) log[d] = solved.has(d) ? (hinted.has(d) ? 'h' : 'n') : 'x'
  return log
}

/** Her solved routes per number. */
export function routesOf(rec: CheckoutRecord | undefined): SolvedRoutes {
  return Object.fromEntries(parseRoutes(rec?.r).map(([n, keys]) => [String(n), keys]))
}

export const viewOf = (rec: CheckoutRecord | undefined): CheckoutView => (rec?.v === 'l' ? 'left' : rec?.v === 'o' ? 'off' : 'thrown')

// ---- changing it (each change only adds, so it can be laid on any copy) ----------------------

/** She played today's puzzle (a wrong check, or a hint). */
export const played = (rec: CheckoutRecord | undefined, day: string) => cleanCheckout({ ...rec, p: addRepaired(rec?.p, day) })

/** She used a hint today (only before solving it: a solve without a hint stays one). */
export function hinted(rec: CheckoutRecord | undefined, day: string): CheckoutRecord | undefined {
  if (repairedDaySet(rec?.s).has(day)) return cleanCheckout(rec)
  return cleanCheckout({ ...rec, p: addRepaired(rec?.p, day), h: addRepaired(rec?.h, day) })
}

/** She solved today's puzzle with these darts: the day, and the route for "find another way" (`withSolved`). */
export function solved(rec: CheckoutRecord | undefined, day: string, score: number, darts: readonly PuzzleDart[]): CheckoutRecord | undefined {
  const list = parseRoutes(rec?.r)
  const used = list.find(([n]) => n === score)?.[1] ?? []
  // the number just solved goes last, so it is the last to be trimmed
  const next: RouteList = [...list.filter(([n]) => n !== score), [score, withSolved({ [score]: used }, score, darts)[score]]]
  return cleanCheckout({ ...rec, p: addRepaired(rec?.p, day), s: addRepaired(rec?.s, day), r: writeRoutes(next) })
}

/** The view while solving (a setting: the last choice wins). */
export function withView(rec: CheckoutRecord | undefined, view: CheckoutView): CheckoutRecord | undefined {
  const rest: CheckoutRecord = { ...rec }
  delete rest.v
  return cleanCheckout({ ...rest, ...(view === 'left' && { v: 'l' }), ...(view === 'off' && { v: 'o' }) })
}
