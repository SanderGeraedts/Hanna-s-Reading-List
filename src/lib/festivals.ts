/**
 * Village festivals (Hanna, 9 December 2026, T-0175): four times a year the village holds a
 * week-long festival on the 🏡 Village page. Every day she reads that week adds the next thing
 * (bunting, stalls, lanterns, a band, and on the fifth day the big centrepiece); 5 of 7 days is the
 * full festival, and a day without reading never takes anything away. Her villagers run stalls
 * that fit them, and cottage creatures run the rest. Afterwards a keepsake goes into the village
 * album, the fancier the more days she read. Worked out from her reading log: nothing is saved.
 */
import type { Book } from './library'
import type { BuildingKind } from './surprise'

export type FestivalId = 'spring' | 'summer' | 'harvest' | 'winter'

export interface FestivalInfo {
  id: FestivalId
  name: string
  icon: string
  centrepiece: string
  /** what the band plays, for the line on day 4 */
  band: string
}

export const FESTIVALS: Readonly<Record<FestivalId, FestivalInfo>> = {
  spring: { id: 'spring', name: 'Spring fair', icon: '🌸', centrepiece: 'a maypole with ribbons', band: 'a fiddle and a flute' },
  summer: { id: 'summer', name: 'Summer fête', icon: '☀️', centrepiece: 'a summer bonfire', band: 'a brass band' },
  harvest: { id: 'harvest', name: 'Harvest festival', icon: '🍂', centrepiece: 'a harvest wagon piled with pumpkins', band: 'an accordion' },
  winter: { id: 'winter', name: 'Winter market', icon: '🎄', centrepiece: 'a big Christmas tree', band: 'carol singers' },
}

/** The first festival counted: the winter market of 2026/27 (built in December 2026). */
export const FIRST_FESTIVAL = '2026-12-27'
export const FESTIVAL_DAYS = 7
/** reading days for the full festival */
export const FULL_FESTIVAL = 5

/** The stages, one per reading day. */
export const STAGES = ['bunting', 'stalls', 'lanterns', 'band', 'centrepiece'] as const
export type Stage = (typeof STAGES)[number]

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return ymd(d)
}

/** The second full week (Monday to Sunday) of a month: from its second Monday. */
function secondWeek(year: number, month: number): string {
  const first = new Date(year, month - 1, 1, 12)
  const toMonday = (8 - first.getDay()) % 7
  return ymd(new Date(year, month - 1, 1 + toMonday + 7, 12))
}

export interface FestivalWeek {
  info: FestivalInfo
  /** first and last day (yyyy-mm-dd) */
  start: string
  end: string
  /** "Winter market 2026" (the year it began) */
  label: string
}

/** The four festivals that begin in a year: spring fair, summer fête, harvest festival (2nd week of April, July, October) and the winter market (27 December – 2 January). */
export function festivalsOf(year: number): FestivalWeek[] {
  const week = (id: FestivalId, start: string): FestivalWeek => ({ info: FESTIVALS[id], start, end: addDays(start, FESTIVAL_DAYS - 1), label: `${FESTIVALS[id].name} ${year}` })
  return [week('spring', secondWeek(year, 4)), week('summer', secondWeek(year, 7)), week('harvest', secondWeek(year, 10)), week('winter', `${year}-12-27`)]
}

/** The festival on `day`, if there is one (from the first festival on). */
export function festivalOn(day: string): FestivalWeek | undefined {
  const y = Number(day.slice(0, 4))
  return [...festivalsOf(y - 1), ...festivalsOf(y)].find((f) => f.start <= day && day <= f.end && f.start >= FIRST_FESTIVAL)
}

/** Days with reading on them (an amount above nothing). */
export function readDays(books: readonly Book[]): Set<string> {
  const out = new Set<string>()
  for (const b of books) for (const [day, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0) out.add(day)
  return out
}

/** Her reading days in a festival's week, up to `today`. */
export function festivalReadDays(f: FestivalWeek, days: ReadonlySet<string>, today: string): number {
  let n = 0
  for (let d = f.start; d <= f.end && d <= today; d = addDays(d, 1)) if (days.has(d)) n++
  return n
}

/** Which day of the festival `day` is (1–7). */
export const festivalDay = (f: FestivalWeek, day: string) => Math.round((new Date(`${day}T12:00:00`).getTime() - new Date(`${f.start}T12:00:00`).getTime()) / 86_400_000) + 1

/**
 * Dev server only: `?festival=<0-7>` lends that many reading days to the festival on show, so Hanna
 * can watch it grow on demo data (`?festival=off` clears it). Never saved, never on the live site.
 */
export function previewFestivalDays(): number | undefined {
  if (!import.meta.env.DEV || import.meta.env.MODE === 'test' || typeof window === 'undefined') return undefined
  try {
    const q = new URLSearchParams(window.location.search).get('festival')
    if (q === 'off') localStorage.removeItem('hrl-dev-festival')
    else if (q !== null) localStorage.setItem('hrl-dev-festival', q)
    const n = Number(localStorage.getItem('hrl-dev-festival') ?? NaN)
    return Number.isInteger(n) && n >= 0 && n <= FESTIVAL_DAYS ? n : undefined
  } catch {
    return undefined
  }
}

/** The stages up so far. */
export const stagesUp = (readDaysSoFar: number): Stage[] => STAGES.slice(0, Math.min(readDaysSoFar, STAGES.length))

/** The line under the festival on the village page. */
export function festivalLine(f: FestivalWeek, n: number, day: string): string {
  const d = festivalDay(f, day)
  const read = `${n} of ${FESTIVAL_DAYS} days read`
  if (n === 0) return `The ${f.info.name.toLowerCase()} starts this week! Read today and the bunting goes up. (day ${d} of ${FESTIVAL_DAYS})`
  if (n >= FULL_FESTIVAL) return `The full ${f.info.name.toLowerCase()}, with ${f.info.centrepiece}! ${read}.`
  const next: Record<Stage, string> = { bunting: 'bunting', stalls: 'the stalls', lanterns: 'lanterns', band: f.info.band, centrepiece: f.info.centrepiece }
  return `${read}. Next reading day brings ${next[STAGES[n]]}.`
}

/** The short line on the dashboard strip: "Winter market this week: 3 of 7 days". */
export const festivalStripLine = (f: FestivalWeek, n: number) => `${f.info.icon} ${f.info.name} this week: ${n} of ${FESTIVAL_DAYS} days`

/** What each villager sells at a festival. */
const GOODS: Readonly<Record<BuildingKind, Readonly<Record<FestivalId, string>>>> = {
  library: { spring: 'second-hand books', summer: 'beach reads', harvest: 'spooky stories', winter: 'wrapped mystery books' },
  bakery: { spring: 'hot cross buns', summer: 'strawberry tarts', harvest: 'apple pie', winter: 'mince pies and mulled cider' },
  windmill: { spring: 'fresh loaves', summer: 'lemonade', harvest: 'pumpkin bread', winter: 'gingerbread' },
  lighthouse: { spring: 'painted shells', summer: 'ice creams', harvest: 'lantern rides', winter: 'hot chocolate' },
  flowershop: { spring: 'tulip posies', summer: 'flower crowns', harvest: 'dried-flower wreaths', winter: 'holly wreaths' },
  postoffice: { spring: 'spring postcards', summer: 'postcards from the seaside', harvest: 'harvest stamps', winter: 'Christmas cards' },
}
/** Stalls a cottage creature runs when there aren't enough villagers. */
const CREATURE_GOODS: Readonly<Record<FestivalId, readonly string[]>> = {
  spring: ['seed packets', 'egg painting', 'kites'],
  summer: ['candyfloss', 'a coconut shy', 'sunhats'],
  harvest: ['toffee apples', 'apple bobbing', 'pumpkin carving'],
  winter: ['roasted chestnuts', 'knitted scarves', 'snow globes'],
}

export interface Stall {
  keeper: string
  goods: string
}

/** The stalls: each villager sells what fits them, and creatures fill up to three stalls. */
export function stallsOf(id: FestivalId, villagers: ReadonlyArray<{ first: string; kind: BuildingKind }>, creatures: readonly string[]): Stall[] {
  const out: Stall[] = villagers.map((v) => ({ keeper: v.first, goods: GOODS[v.kind][id] }))
  const extra = CREATURE_GOODS[id]
  for (let i = 0; out.length < 3 && i < extra.length; i++) out.push({ keeper: creatures[i] ?? 'A visiting hedgehog', goods: extra[i] })
  return out
}

export type KeepsakeTier = 'simple' | 'ribbon' | 'golden' | 'starry'
/** The keepsake grows fancier the more days she read: 1–2, 3–4, 5–6, all 7. */
export const tierOf = (n: number): KeepsakeTier | null => (n <= 0 ? null : n <= 2 ? 'simple' : n <= 4 ? 'ribbon' : n < FESTIVAL_DAYS ? 'golden' : 'starry')

export interface FestivalKeepsake {
  festival: FestivalWeek
  days: number
  tier: KeepsakeTier
}

/** The keepsakes from festivals that are over (with at least one reading day), newest first. */
export function festivalKeepsakes(days: ReadonlySet<string>, today: string): FestivalKeepsake[] {
  const out: FestivalKeepsake[] = []
  const first = Number(FIRST_FESTIVAL.slice(0, 4))
  for (let y = first; y <= Number(today.slice(0, 4)); y++)
    for (const f of festivalsOf(y)) {
      if (f.start < FIRST_FESTIVAL || f.end >= today) continue
      const n = festivalReadDays(f, days, f.end)
      const tier = tierOf(n)
      if (tier) out.push({ festival: f, days: n, tier })
    }
  return out.reverse()
}

/** "Winter market 2026: 6 of 7 days" */
export const keepsakeLine = (k: FestivalKeepsake) => `${k.festival.label}: ${k.days} of ${FESTIVAL_DAYS} days`
