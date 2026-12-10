import type { Book } from './library'
import { localDay } from './library'
import { PIECES_PER_COTTAGE, showsComingSoon, villageFrom, villagePreviewAll } from './cottage'
import type { Cottage, Village } from './cottage'
import { BUILDINGS, seededText } from './surprise'
import { isNight, seasonOf } from './garden/seasons'
import type { Season } from './garden/seasons'
import { pileBooks, pileFinishDays } from './someday'
import { pagesRead } from './moreGoals'
import { PIECES_PER_TREEHOUSE } from './podcasts/treehouse'
import type { FinishedTreehouse, Forest, Treehouse } from './podcasts/treehouse'
import type { Podcast } from './podcasts/store'
import { shopName } from './shops'
import type { Shop, Shops } from './shops'

/**
 * The 🏡 Village page (Hanna, 9 December 2026, T-0173): one drawn hillside whose lane winds down the
 * page, newest at the top, with her finished cottages, surprise buildings and podcast treehouses by
 * the day they were finished. Everything here is worked out from what is already saved (her books,
 * the `treehouse` and `village` extras): nothing new is kept.
 */

// ---- the lane: cottages and treehouses by finish date, newest first ------------------------------

export type LaneStop =
  | { kind: 'building'; key: string; day?: string; cottage: Cottage }
  | { kind: 'treehouse'; key: string; day?: string; tree: FinishedTreehouse }
  | { kind: 'shop'; key: string; day?: string; shop: Shop }
  | { kind: 'signpost'; key: string; day?: string; year: number }

/**
 * Every finished building and treehouse, newest first by the day it was finished. On the same day a
 * cottage stands before a treehouse, and a later one of the same kind before an earlier one.
 * Treehouses without a kept finish day (older than the newest MAX_FINISHED) stand at the old end.
 */
export function villageTimeline(v: Pick<Village, 'done'>, forest: Pick<Forest, 'done'>): LaneStop[] {
  const stops: LaneStop[] = [
    ...v.done.map((c): LaneStop => ({ kind: 'building', key: `c${c.index}`, day: c.finishedOn, cottage: c })),
    ...forest.done.map((t): LaneStop => ({ kind: 'treehouse', key: `t${t.index}`, day: t.day, tree: t })),
  ]
  const index = (s: LaneStop) => (s.kind === 'building' ? s.cottage.index : s.kind === 'treehouse' ? s.tree.index : 0)
  return stops.sort((a, b) => {
    if (!a.day !== !b.day) return a.day ? -1 : 1
    if (a.day && b.day && a.day !== b.day) return b.day.localeCompare(a.day)
    if (a.kind !== b.kind) return a.kind === 'building' ? -1 : 1
    return index(b) - index(a)
  })
}

/**
 * The whole lane (T-0187): the buildings and treehouses by finish date with her shops among them,
 * and a signpost at the top of every reading year's street. This year's shop in progress stands
 * first, under this year's signpost. On the same day a shop stands after that day's buildings and
 * treehouses; undated treehouses stay at the old end, after the oldest street.
 */
export function villageLane(v: Pick<Village, 'done'>, forest: Pick<Forest, 'done'>, s: Pick<Shops, 'done' | 'current'>): LaneStop[] {
  const shopStops = [...s.done].reverse().map((shop): LaneStop => ({ kind: 'shop', key: `s${shop.index}`, day: shop.finishedOn, shop }))
  const merged: LaneStop[] = []
  let i = 0
  for (const stop of villageTimeline(v, forest)) {
    while (i < shopStops.length && (stop.day === undefined || shopStops[i].day! > stop.day)) merged.push(shopStops[i++])
    merged.push(stop)
  }
  merged.push(...shopStops.slice(i))
  const out: LaneStop[] = [
    { kind: 'signpost', key: `y${s.current.year}`, year: s.current.year },
    { kind: 'shop', key: `s${s.current.index}`, shop: s.current },
  ]
  let year = s.current.year
  for (const stop of merged) {
    const y = stop.day ? Number(stop.day.slice(0, 4)) : year
    if (y !== year) {
      out.push({ kind: 'signpost', key: `y${y}`, year: y })
      year = y
    }
    out.push(stop)
  }
  return out
}

/** The lane in rows of `cols` stops; the drawing runs every other row the other way, like a zigzag. */
export function laneRows<T>(stops: readonly T[], cols: number): T[][] {
  const n = Math.max(1, Math.floor(cols))
  const rows: T[][] = []
  for (let i = 0; i < stops.length; i += n) rows.push(stops.slice(i, i + n))
  return rows
}

/** How many stops fit side by side: two on a phone, up to five on a wide screen. */
export function laneCols(width: number): number {
  if (width >= 1100) return 5
  if (width >= 820) return 4
  if (width >= 560) return 3
  return 2
}

// ---- names and short lines ------------------------------------------------------------------------

/** "Cottage 3", "The bakery", "Treehouse 2". */
export function stopName(s: LaneStop): string {
  if (s.kind === 'treehouse') return `Treehouse ${s.tree.index + 1}`
  if (s.kind === 'shop') return shopName(s.shop)
  if (s.kind === 'signpost') return String(s.year)
  const c = s.cottage
  return c.surprise ? BUILDINGS[c.surprise.kind].name.replace(/^the /, 'The ') : `Cottage ${c.index + 1}`
}

/** The dashboard strip's line: "Cottage 7: 12 of 20 pieces" (the surprise's name once its sign is up). */
export function stripLine(current: Pick<Cottage, 'index' | 'pieces' | 'done'> & Partial<Pick<Cottage, 'surprise'>>): string {
  const name = showsComingSoon(current) ? BUILDINGS[current.surprise!.kind].name.replace(/^the /, 'The ') : `Cottage ${current.index + 1}`
  if (current.pieces === 0) return `${name}: a fresh plot`
  return `${name}: ${current.pieces} of ${PIECES_PER_COTTAGE} pieces`
}

/** "3 finished treehouses live in your village" (the Treehouse block's line), or '' with none. */
export function treehousesLine(count: number): string {
  if (count <= 0) return ''
  return count === 1 ? '1 finished treehouse lives in your village' : `${count} finished treehouses live in your village`
}

/** "Built from 20 episodes" for every finished treehouse. */
export const treehouseBuiltLine = () => `Built from ${PIECES_PER_TREEHOUSE} episodes`

/**
 * The podcasts behind the newest finished treehouse, as far as they are still remembered: the
 * earned-by marks (`k`, the latest 20) that came before the pieces on the tree in progress, matched
 * to a hand counter's id or an episode tick or skip she still has. Names only, each once; empty
 * when nothing matches (older treehouses never name podcasts).
 */
export function newestTreehousePodcasts(t: Treehouse | undefined, podcasts: readonly Podcast[] | undefined): string[] {
  if (!t || !podcasts?.length || t.n < PIECES_PER_TREEHOUSE) return []
  const onTree = t.n % PIECES_PER_TREEHOUSE
  const marks = (t.k ?? []).slice(0, Math.max(0, (t.k?.length ?? 0) - onTree)).slice(-PIECES_PER_TREEHOUSE)
  const names: string[] = []
  for (const m of marks) {
    const p = podcasts.find((x) => x.i === m || x.t?.includes(m) || x.s?.includes(m))
    if (p && !names.includes(p.n)) names.push(p.n)
  }
  return names
}

// ---- the time of day and the season ---------------------------------------------------------------

export type DayPart = 'morning' | 'day' | 'evening' | 'night'

/** Morning 6 to 11, day 11 to 17, evening 17 to 20, night 20 to 6 (the garden's night, D-0071). */
export function dayPart(hour: number): DayPart {
  if (isNight(hour)) return 'night'
  if (hour < 11) return 'morning'
  if (hour < 17) return 'day'
  return 'evening'
}

/** The village's season on a day (the garden's months); a day that can't be read counts as winter. */
export const villageSeason = (day: string): Season => seasonOf(day) ?? 'winter'

/** A little Christmas all December. */
export const isDecember = (day: string) => day.slice(5, 7) === '12'

/** The windows are lit from evening until seven in the morning, as on the dashboard. */
export const windowsLit = (hour: number) => hour >= 17 || hour < 7

/**
 * The scene's own colours by the time of day: the sky's two stops, the hillside, and the label
 * pills and cards drawn on it (ink on paper), checked for contrast in colours.test.ts.
 */
export interface SceneColours {
  skyTop: string
  skyLow: string
  /** text written straight on the hillside (the empty village's line) */
  groundInk: string
  pill: string
  pillInk: string
}

export const SCENE_COLOURS: Readonly<Record<DayPart, SceneColours>> = {
  morning: { skyTop: '#ffd9c7', skyLow: '#fff1dc', groundInk: '#2f4a2a', pill: '#fffaf3', pillInk: '#3d2f52' },
  day: { skyTop: '#a9d6f5', skyLow: '#e3f3fd', groundInk: '#2f4a2a', pill: '#fffaf3', pillInk: '#3d2f52' },
  evening: { skyTop: '#9b86c9', skyLow: '#f5b99b', groundInk: '#2f4a2a', pill: '#fff4e6', pillInk: '#3d2f52' },
  night: { skyTop: '#1f2747', skyLow: '#3c4672', groundInk: '#f4ecff', pill: '#2c2850', pillInk: '#f4ecff' },
}

/** The hillside's colour by season, by day and at night (darker, under the stars). */
export const GROUND: Readonly<Record<Season, { day: string; night: string }>> = {
  spring: { day: '#d6efc4', night: '#2e4436' },
  summer: { day: '#c4e5a6', night: '#2b4230' },
  autumn: { day: '#ecd9a8', night: '#43402e' },
  winter: { day: '#eef3f8', night: '#3a4560' },
}

// ---- hello lines ----------------------------------------------------------------------------------

export interface HelloInput {
  /** YYYY-MM-DD */
  today: string
  hour: number
  /** the day the season lines go by, when it isn't `today` (the dev preview's day) */
  seasonDay?: string
  books: readonly Book[]
  /** a stable key for the building (its lane key), so each one says its own line all day */
  key: string
  /** the book whose finish put up its last piece (cottages and surprise buildings) */
  builtBy?: string
  /** a treehouse: built from podcast episodes */
  treehouse?: boolean
  /** a shop (T-0187): its name, "the bakery" */
  shop?: string
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const dayBefore = (day: string) => {
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) - 1))
  return d.toISOString().slice(0, 10)
}

/** What the time of year and the clock make a resident say. */
export function seasonLines(today: string, hour: number): string[] {
  const part = dayPart(hour)
  const season = villageSeason(today)
  const lines: string[] = []
  if (isDecember(today)) {
    const date = Number(today.slice(8, 10))
    if (date < 25) lines.push(`Only ${plural(25 - date, 'sleep')} until Christmas!`, 'The lights are up all along the lane!')
    else if (date <= 26) lines.push('Merry Christmas! I hope there was a book under your tree.')
    else lines.push('Happy almost New Year! What will you read first?')
  }
  if (part === 'morning') lines.push(season === 'winter' ? 'Brr, frosty this morning!' : 'Good morning! Tea and a chapter?')
  if (part === 'evening') lines.push('Good evening, the lamps are on.')
  if (part === 'night') lines.push('Shh… the village is asleep. Sweet dreams!')
  if (part === 'day' || lines.length === 0)
    lines.push(
      season === 'spring'
        ? 'The blossom is out!'
        : season === 'summer'
          ? 'What a sunny day for reading outside!'
          : season === 'autumn'
            ? 'Crunchy leaves all along the lane today!'
            : 'Snow on the roofs: perfect reading weather!',
    )
  return lines
}

/** What her reading makes a resident say (nothing when there is nothing to tell). */
export function readingLines(input: Pick<HelloInput, 'today' | 'books' | 'builtBy' | 'treehouse' | 'shop'>): string[] {
  const { today, books } = input
  const lines: string[] = []
  const now = pagesRead(books, (d) => d === today)
  const yesterday = dayBefore(today)
  const before = pagesRead(books, (d) => d === yesterday)
  if (now > 0) lines.push(`You've read ${plural(now, 'page')} today. Lovely!`)
  else if (before > 0) lines.push(`${plural(before, 'page')} yesterday! I saw your lamp on.`)
  const month = today.slice(0, 7)
  const fromPile = pileFinishDays(books, today).filter((s) => s.day.startsWith(month)).length
  if (fromPile > 0) lines.push(`${plural(fromPile, 'book')} from your pile finished this month!`)
  const pile = pileBooks(books).length
  if (pile > 0) lines.push(`${plural(pile, 'book')} ${pile === 1 ? 'is' : 'are'} waiting on your pile. I counted!`)
  if (input.shop) lines.push(`Welcome to ${input.shop}! Your finished books built it, piece by piece.`)
  else if (input.builtBy) lines.push(`My house was built from ${input.builtBy}. I think of it every day.`)
  if (input.treehouse) lines.push(`My treehouse was built from ${PIECES_PER_TREEHOUSE} podcast episodes!`)
  return lines
}

/**
 * A resident's hello (fixed lines, no AI): one of the reading lines and the season and clock lines,
 * the same all day for each building, a different one tomorrow.
 */
export function helloLine(input: HelloInput): string {
  const lines = [...readingLines(input), ...seasonLines(input.seasonDay ?? input.today, input.hour)]
  return lines[Math.floor(seededText(`${input.today}|${input.key}`) * lines.length)]
}

// ---- dev-only previews ----------------------------------------------------------------------------

/** `?villageDay=2026-01-15T20:00` keeps a day and hour for the Village page in this browser (dev only). */
export const VILLAGE_DAY_KEY = 'hrl-dev-village-day'

/** "2026-01-15T20:00" read as a day and an hour; undefined when it isn't one. */
export function parseVillageDay(raw: string | null | undefined): { day: string; hour: number } | undefined {
  const m = raw ? /^(\d{4}-\d{2}-\d{2})(?:T(\d{1,2})(?::\d{2})?)?$/.exec(raw.trim()) : null
  if (!m || !seasonOf(m[1])) return undefined
  const hour = m[2] === undefined ? 12 : Number(m[2])
  return hour >= 0 && hour <= 23 ? { day: m[1], hour } : undefined
}

/** The Village page's clock: the dev preview's day and hour when one is kept, else now. */
export function villageClock(now = new Date()): { day: string; hour: number } {
  if (import.meta.env.DEV && import.meta.env.MODE !== 'test') {
    try {
      const kept = parseVillageDay(localStorage.getItem(VILLAGE_DAY_KEY))
      if (kept) return kept
    } catch {
      /* storage blocked: the real clock */
    }
  }
  return { day: localDay(now), hour: now.getHours() }
}

/**
 * The treehouse `?village=all` lends the Village page on the dev server: nine finished treehouses
 * (the last six with a finish day, so three stand at the old end) and a tree half built. Never saved.
 */
export function previewTreehouse(today: string): Treehouse {
  const at = (back: number) => {
    const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) - back))
    return d.toISOString().slice(0, 10)
  }
  return { n: PIECES_PER_TREEHOUSE * 9 + 12, f: [at(70), at(52), at(33), at(19), at(8), at(1)] }
}

/** Her treehouse as the village shows it: on the dev server with `?village=all`, the preview's when she has fewer finished. */
export function villageTreehouse(t: Treehouse | undefined, today: string): Treehouse | undefined {
  if (!villagePreviewAll()) return t
  const lent = previewTreehouse(today)
  return (t?.n ?? 0) >= lent.n ? t : lent
}

/**
 * The lane's buildings `?village=all` lends the Village page on the dev server while her own village
 * has fewer than two: six finished buildings over the last hundred days, built from her (demo) books,
 * so cottages and treehouses mix along the lane. Only the lane; never saved, never in production.
 */
export function villagePreviewOf(v: Village, books: readonly Book[], today: string): Village {
  if (!villagePreviewAll() || v.done.length >= 2) return v
  return previewVillage(books, today) ?? v
}

/** Six finished buildings and seven pieces on the plot, from these books (undefined without any). */
export function previewVillage(books: readonly Book[], today: string): Village | undefined {
  if (books.length === 0) return undefined
  const n = PIECES_PER_COTTAGE * 6 + 7
  const steps = Array.from({ length: n }, (_, j) => {
    const back = Math.round(((n - 1 - j) * 100) / n)
    const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) - back))
    return { book: books[j % books.length], day: d.toISOString().slice(0, 10) }
  })
  return villageFrom(steps, today)
}
