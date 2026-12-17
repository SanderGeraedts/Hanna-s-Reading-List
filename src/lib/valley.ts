import type { LaneStop } from './villagePage'

/**
 * The 🏞️ Valley (Hanna, 15 and 17 Dec 2026, T-0231): the Village, the Aquarium (the pond), the
 * Creatures (the den and the creatures wandering), the reading Garden and the Choice tree on one
 * felt page. Only how those pages are reached is new: everything here is worked out from what
 * is already saved, and nothing new is kept (the year switch lives in memory until the app closes).
 */

/** The pages the valley opens; an old `?view=` link to one opens it directly, with "← Valley" as back. */
export const VALLEY_PARTS = ['village', 'aquarium', 'creatures', 'garden', 'tree'] as const
export type ValleyPart = (typeof VALLEY_PARTS)[number]
export const isValleyPart = (x: unknown): x is ValleyPart => typeof x === 'string' && (VALLEY_PARTS as readonly string[]).includes(x)

/** At most this many creatures wander at a time; the rest stay in the den. */
export const MAX_WANDERERS = 6

/** How many buildings the valley's village street shows. */
export const MAX_HOUSES = 7

/** Her reading years, oldest first, always with this year. */
export function valleyYears(years: readonly number[], thisYear: number): number[] {
  return [...new Set([...years.filter((y) => Number.isInteger(y)), thisYear])].sort((a, b) => a - b)
}

/** The year after a ‹ or › tap: the same one at either end, or when it isn't one of hers. */
export function stepYear(years: readonly number[], year: number, by: -1 | 1): number {
  const i = years.indexOf(year)
  if (i < 0) return year
  return years[Math.min(years.length - 1, Math.max(0, i + by))]
}

/** One reading year's street of the village lane: its signpost and the stops under it. Nothing when the year has none. */
export function laneOfYear(stops: readonly LaneStop[], year: number): LaneStop[] {
  const at = stops.findIndex((s) => s.kind === 'signpost' && s.year === year)
  if (at < 0) return []
  let end = stops.findIndex((s, i) => i > at && s.kind === 'signpost')
  if (end < 0) end = stops.length
  return stops.slice(at, end)
}

/** The buildings the valley draws for a year (no signpost), newest first, at most MAX_HOUSES. */
export function valleyHouses(stops: readonly LaneStop[], year: number): LaneStop[] {
  return laneOfYear(stops, year)
    .filter((s) => s.kind !== 'signpost')
    .slice(0, MAX_HOUSES)
}

/** The creatures out and about: the current one first, then the newest hatched; at most MAX_WANDERERS. */
export function wanderers<T extends { id: string; hatchedAt: number }>(pets: readonly T[], currentId?: string | null, cap = MAX_WANDERERS): T[] {
  const sorted = [...pets].sort((a, b) => (a.id === currentId ? -1 : b.id === currentId ? 1 : b.hatchedAt - a.hatchedAt))
  return sorted.slice(0, cap)
}

/**
 * Where creature `i` of `n` stands when it is still (reduced motion, a hidden tab), and the two
 * other stops of its walk, in the scene's 900 × 600 box. All on the grass and the lane, below the
 * houses, spread out so none stands on another.
 */
export function wanderSpots(i: number, n: number): { x: number; y: number; dx1: number; dy1: number; dx2: number; dy2: number } {
  const count = Math.max(1, n)
  const x = 300 + (i + 0.5) * (360 / count)
  const y = 500 + (i % 2) * 38
  // short legs sideways and a little up or down, kept on the lane's grass
  const dir = i % 2 === 0 ? 1 : -1
  return { x, y, dx1: dir * 46, dy1: -8, dx2: dir * 16, dy2: 14 }
}

/** The label of the pond, the garden and so on, read aloud. */
export const pondLabel = (year: number, fish: number) => `Pond, ${year}, ${fish} fish`
export const creatureLabel = (name: string) => `Creature: ${name}, tap to visit`
export const valleyLabel = (year: number) => `Valley of ${year}`

/* ---- the year switch, kept while she moves between the valley and its parts ------------------- */

let kept: { year: number | null; scroll: number } = { year: null, scroll: -1 }

/** The year she switched to, or null when she hasn't (the valley then shows this year, a part its own start). */
export const keptYear = (): number | null => kept.year
export const keepYear = (year: number | null) => {
  kept = { ...kept, year }
}
export const keptScroll = () => kept.scroll
export const keepScroll = (scroll: number) => {
  kept = { ...kept, scroll }
}
export const forgetValley = () => {
  kept = { year: null, scroll: -1 }
}
