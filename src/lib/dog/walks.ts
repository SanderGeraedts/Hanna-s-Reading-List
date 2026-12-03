import type { DartsPages } from '../darts/pages'
import { usualReadingDay } from '../darts/pages'
import { addDays } from '../insightsMore'
import { BOOKS_LETTER, bookStops, routeLength, routeOf } from './routes'
import type { Route, Town } from './routes'
import type { Dog } from './store'

/**
 * Reading walks (D-0123 §2-§7, T-0155): kilometres from her darts pages, settled into the dog
 * key's `w` through `s`, finishes into `f`, toys into `y` (D-0120). Postcards, today's kilometres
 * and the dashboard line are worked out here, never saved. Kilometres are whole tenths.
 */

/** A usual reading day walks 8 km (D-0123 §3). */
export const KM_A_DAY = 8
const MAX_BACK = 400
const MAX_TENTHS = 99_999

/** One day's walk in tenths of a km: 8 km × clamp(pages ÷ usual day, 0.5, 1.5) × pace; nothing without pages. */
export function dayTenths(pages: number, usual: number, pace: number): number {
  if (!(pages > 0) || !(usual > 0)) return 0
  const share = Math.min(1.5, Math.max(0.5, pages / usual))
  return Math.round(KM_A_DAY * 10 * share * pace)
}

/** A night with a sleep read adds a short evening stroll: half a km (Hanna, 3 December 2026, (31)). */
export const STROLL_TENTHS = 5
/** The evening stroll counts from this day, so the kilometres already walked don't change. */
export const STROLL_FROM = '2026-12-04'

/** The evening stroll on a day, in tenths: only with a sleep read that day (`sleep` in byDay). */
export function strollOn(byDay: DartsPages, day: string): number {
  return day >= STROLL_FROM && (byDay[day]?.sleep ?? 0) > 0 ? STROLL_TENTHS : 0
}

/**
 * A day's walk from her darts pages (sleep reads never, a listen-only or Storytel book by its
 * estimate, kept days carry no pages), against her usual reading day before it, plus the evening
 * stroll of a night with a sleep read (only when `byDay` was worked out with `sleep: true`).
 */
export function walkOn(byDay: DartsPages, day: string, pace: number): number {
  return dayTenths(byDay[day]?.pages ?? 0, usualReadingDay(byDay, day), pace) + strollOn(byDay, day)
}

// ---- toys found on walks (D-0123 §5, Design §3) ------------------------------------------------

export const TOYS: ReadonlyArray<{ letter: string; name: string; colour: string }> = [
  { letter: 'a', name: 'squeaky duck', colour: '#f6e3a1' },
  { letter: 'b', name: 'rope toy', colour: '#c8b1ee' },
  { letter: 'c', name: 'plush bunny', colour: '#f4b6cf' },
  { letter: 'd', name: 'frisbee', colour: '#a8cbf2' },
  { letter: 'e', name: 'bone toy', colour: '#f6c6a8' },
  { letter: 'f', name: 'plush carrot', colour: '#f6c6a8' },
  { letter: 'g', name: 'knotted sock', colour: '#a6dfc4' },
  { letter: 'h', name: 'plush star', colour: '#f6e3a1' },
  { letter: 'i', name: 'squeaky hedgehog', colour: '#f6c6a8' },
  { letter: 'j', name: 'soft ball', colour: '#c8b1ee' },
  { letter: 'k', name: 'plush fish', colour: '#a8cbf2' },
  { letter: 'l', name: 'little dragon', colour: '#a6dfc4' },
]
export const MAX_TOYS = 16
export const toyName = (letter: string) => TOYS.find((t) => t.letter === letter)?.name ?? 'toy'

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY
/** a small steady hash, so the same week always gives the same answer */
const hash = (n: number) => {
  let x = (n * 2654435761) >>> 0
  x ^= x >>> 15
  x = Math.imul(x, 2246822519) >>> 0
  x ^= x >>> 13
  return x >>> 0
}

/**
 * The day of a week (Monday to Sunday) on which a walk may find a toy: one day in most weeks
 * (now and then, D-0123 §5), none in every third week or so. At most one a week.
 */
export function isToyDay(day: string): boolean {
  const n = dayNumber(day)
  const week = Math.floor((n + 3) / 7) // 1970-01-01 was a Thursday: weeks start on Monday
  const h = hash(week + 7919)
  if (h % 3 === 0) return false
  return (n + 3) % 7 === (h >>> 4) % 7
}

/** Which toy a walk on a toy day finds: one she hasn't found yet, the same on every run. */
export function toyFound(day: string, have: string): string {
  const start = hash(Math.floor((dayNumber(day) + 3) / 7)) % TOYS.length
  for (let i = 0; i < TOYS.length; i++) {
    const t = TOYS[(start + i) % TOYS.length].letter
    if (!have.includes(t)) return t
  }
  return TOYS[start].letter
}
const addToy = (have: string, toy: string) => (have + toy).slice(-MAX_TOYS)

// ---- settling (D-0123 §3) -----------------------------------------------------------------------

/** Moves her current route into the finished ones (D-0123 §6); its badge comes from `f`. */
function finish(dog: Dog, day: string): Dog {
  const out: Dog = { ...dog, s: day, f: ((dog.f ?? '') + dog.r).slice(-16) }
  delete out.r
  delete out.w
  return out
}

/**
 * Settles the days after `s` up to yesterday into `w`, each with the pace of now (D-0123 §3):
 * running it again changes nothing, today is never settled, and a book changed afterwards
 * doesn't change what was settled. A walk on a toy day finds a toy; the walk that reaches the
 * route's end finishes it. Without a route nothing walks.
 */
export function settleWalk(dog: Dog, byDay: DartsPages, today: string, pace: number): Dog {
  if (!dog.r) return dog
  const route = routeOf(dog.r, dog.b)
  if (!route) return dog
  const yesterday = addDays(today, -1)
  const s = dog.s ?? yesterday
  if (s >= yesterday) return dog.s === s ? dog : { ...dog, s }
  const total = routeLength(route) * 10
  let w = dog.w ?? 0
  let y = dog.y ?? ''
  let day = s
  const lastBack = addDays(today, -MAX_BACK)
  if (day < lastBack) day = lastBack
  while (day < yesterday) {
    day = addDays(day, 1)
    const km = walkOn(byDay, day, pace)
    if (km <= 0) continue
    w = Math.min(MAX_TENTHS, w + km)
    if (isToyDay(day)) y = addToy(y, toyFound(day, y))
    if (w >= total) return finish({ ...dog, ...(y && { y }) }, day)
  }
  const out: Dog = { ...dog, s: yesterday }
  if (w) out.w = w
  else delete out.w
  if (y) out.y = y
  return out
}

/**
 * Her walk brought up to now: settled through yesterday, and finished today already when
 * today's kilometres reach the end (today then counts for that route, and the next route starts
 * tomorrow's count from today on).
 */
export function walkNow(dog: Dog, byDay: DartsPages, today: string, pace: number): Dog {
  const settled = settleWalk(dog, byDay, today, pace)
  if (!settled.r) return settled
  const route = routeOf(settled.r, settled.b)
  if (!route) return settled
  if (settled.s && settled.s >= today) return settled
  const live = (settled.w ?? 0) + walkOn(byDay, today, pace)
  return live >= routeLength(route) * 10 ? finish(settled, today) : settled
}

/**
 * She picks a route (D-0123 §2): it starts on the day she picks it, from 0 km. The books'
 * countries route fixes its stops now (`b`), so later books don't move it. A route can't be
 * changed half-way: undefined while one is being walked, or for the books' route without stops.
 */
export function pickRoute(dog: Dog, letter: string, today: string, bookCountries: Iterable<string> = []): Dog | undefined {
  if (dog.r) return undefined
  const out: Dog = { ...dog, r: letter }
  delete out.w
  if (letter === BOOKS_LETTER) {
    const b = bookStops(bookCountries)
    if (!b) return undefined
    out.b = b
  } else if (!routeOf(letter)) return undefined
  const yesterday = addDays(today, -1)
  // a route finished today already took today's kilometres
  out.s = dog.s && dog.s > yesterday ? dog.s : yesterday
  return out
}

// ---- what she sees ------------------------------------------------------------------------------

export interface WalkView {
  route: Route
  /** tenths of a km walked, today included, never past the end */
  walked: number
  /** tenths of a km today, so far */
  today: number
  total: number
  /** the next town (the finish town on the last stretch) and how far, in tenths */
  next: Town
  nextIn: number
  /** the index of the last town reached */
  reached: number
}

/** Her current walk as she sees it now, from a dog already brought up to now (`walkNow`). */
export function walkView(dog: Dog, byDay: DartsPages, today: string, pace: number): WalkView | null {
  const route = routeOf(dog.r, dog.b)
  if (!route) return null
  const total = routeLength(route) * 10
  // a route picked on the day another was finished starts counting tomorrow
  const todayKm = dog.s && dog.s >= today ? 0 : walkOn(byDay, today, pace)
  const walked = Math.min(total, (dog.w ?? 0) + todayKm)
  let reached = 0
  route.towns.forEach((t, i) => {
    if (t.km * 10 <= walked) reached = i
  })
  const next = route.towns[Math.min(route.towns.length - 1, reached + 1)]
  return { route, walked, today: todayKm, total, next, nextIn: Math.max(0, next.km * 10 - walked), reached }
}

export interface Postcard {
  /** steady per route and town: the device remembers which ones she has seen */
  id: string
  letter: string
  route: string
  town: string
  /** the town's place on its route (1 = the first stop) */
  index: number
  /** the route's pastel */
  pastel: Route['pastel']
  /** her current route's card, not a finished one */
  current: boolean
}

/**
 * Her postcards (D-0123 §5), worked out, never saved: one per town reached after the start, in
 * the order reached, finished routes first (each route once, in the order first finished), then
 * her current walk's towns up to `walked` (tenths).
 */
export function postcardsOf(dog: Dog, walked = dog.w ?? 0): Postcard[] {
  const out: Postcard[] = []
  const seen = new Set<string>()
  const add = (route: Route, upTo: number, current: boolean) => {
    route.towns.forEach((t, i) => {
      if (i === 0 || t.km * 10 > upTo) return
      const id = `${route.letter}:${t.name}`
      if (seen.has(id)) return
      seen.add(id)
      out.push({ id, letter: route.letter, route: route.name, town: t.name, index: i, pastel: route.pastel, current })
    })
  }
  for (const letter of new Set(dog.f ?? '')) {
    const r = routeOf(letter, dog.b)
    if (r) add(r, Infinity, false)
  }
  const current = routeOf(dog.r, dog.b)
  if (current) add(current, walked, true)
  return out
}

/** Whole kilometres for the line, the bar and the map. */
export const wholeKm = (tenths: number) => Math.floor(tenths / 10)
/** Today's kilometres in tenths ("6.4"). */
export const tenthsKm = (tenths: number) => (tenths / 10).toFixed(1)

export interface DogLine {
  /** the line's text in whole bits (it wraps only between them) */
  bits: string[]
  /** what a screen reader hears */
  label: string
}

/** The one line in Reading today (D-0123 §7, Design §5). */
export function dogLine(input: { met: boolean; name: string; dog: Dog; view: WalkView | null }): DogLine {
  const { met, name, dog, view } = input
  if (!met) return { bits: ['🐾 Meet your dog'], label: 'Meet your dog' }
  if (!view) {
    if (dog.f) return { bits: [`🐾 ${name}: where next?`], label: `${name}: where next? Open ${name} and you` }
    return { bits: ['🐾 Pick your first walk'], label: `Pick your first walk. Open ${name} and you` }
  }
  const km = wholeKm(view.walked)
  const of = wholeKm(view.total)
  return {
    bits: [`🐾 ${name}: ${km} of ${of} km`, ` · next: ${view.next.name}`],
    label: `${name} has walked ${km} of ${of} kilometres, next stop ${view.next.name}. Open ${name} and you`,
  }
}
