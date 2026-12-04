import type { Book } from '../library'
import { localDay } from '../library'
import { addDays, daysBetween } from '../creatures/days'
import { sleepNightDays } from '../sleepNights'
import { sleepReadIds } from '../sleepSeries'

/**
 * Counting sheep (Hanna, 3 December 2026, TODO LIST part 11): in the garden a flock grazes on a
 * small hill, ONE sheep for every night of that year with a sleep read (`sleepNightDays`). The
 * newest sheep jumps the fence when she opens the garden the next day, once on each device. Some
 * sheep are rare, fixed by their night so every device shows the same ones:
 *
 * - **pyjamas**: the night that makes a whole week of sleep-read nights in a row (the 7th, 14th…);
 * - **starry**: a night she finished a sleep read;
 * - **black**: now and then, rarely (about 1 night in 25);
 * - **lilac**: now and then (about 1 night in 8).
 *
 * Just collecting: a counter and an album of the rare ones; no rewards. Worked out from her books,
 * nothing is saved (only the jump's "seen" mark, on the device).
 */

export type SheepKind = 'white' | 'lilac' | 'starry' | 'black' | 'pyjamas'

/** The rare kinds, in the album's order. */
export const RARE_SHEEP: readonly Exclude<SheepKind, 'white'>[] = ['lilac', 'starry', 'black', 'pyjamas']

export const SHEEP_NAME: Record<SheepKind, string> = {
  white: 'Woolly sheep',
  lilac: 'Lilac sheep',
  starry: 'Starry sheep',
  black: 'Black sheep',
  pyjamas: 'Sheep in pyjamas',
}

export const SHEEP_HOW: Record<Exclude<SheepKind, 'white'>, string> = {
  lilac: 'now and then',
  starry: 'on a night you finish a sleep read',
  black: 'rarely, just for fun',
  pyjamas: 'after a whole week of sleep reads in a row',
}

/** Each kind's fleece and face. */
export const SHEEP_LOOK: Record<SheepKind, { wool: string; face: string; extra?: string }> = {
  white: { wool: '#f4f0e6', face: '#3d3631' },
  lilac: { wool: '#c9b3e6', face: '#4a3d55' },
  starry: { wool: '#36407a', face: '#20243f', extra: '#f7d774' },
  black: { wool: '#2c2a2b', face: '#151415' },
  pyjamas: { wool: '#a9c8ec', face: '#3d3631', extra: '#e98fa8' },
}

/** The share of nights with a black sheep, and with a lilac one. */
export const BLACK_CHANCE = 0.04
export const LILAC_CHANCE = 0.12

export interface Sheep {
  /** the night it stands for */
  day: string
  kind: SheepKind
}

export interface Flock {
  year: number
  /** one per sleep-read night that year, oldest first */
  sheep: Sheep[]
  /** the rare ones, oldest first */
  rare: Sheep[]
}

/** A number from 0 to 1 that only depends on the text (FNV-1a, then mixed), the same on every device. */
export function nightLuck(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 16
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  h = Math.imul(h, 3266489909)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

/** The days a sleep read was finished. */
function sleepFinishDays(books: readonly Book[]): Set<string> {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  const out = new Set<string>()
  for (const b of shelf) if (sleep.has(b.id)) for (const d of b.finished ?? []) out.add(d)
  return out
}

/** The kind of the sheep for `day`, given how many sleep-read nights in a row end on it. */
export function sheepKind(day: string, inARow: number, finishedASleepRead: boolean): SheepKind {
  if (inARow > 0 && inARow % 7 === 0) return 'pyjamas'
  if (finishedASleepRead) return 'starry'
  const luck = nightLuck(`sheep|${day}`)
  if (luck < BLACK_CHANCE) return 'black'
  if (luck < BLACK_CHANCE + LILAC_CHANCE) return 'lilac'
  return 'white'
}

/** Every sheep she has, all years, oldest first (nights after `today` don't count yet). */
export function allSheep(books: readonly Book[], today = localDay()): Sheep[] {
  const nights = sleepNightDays(books).filter((d) => d <= today)
  const finished = sleepFinishDays(books)
  const out: Sheep[] = []
  let run = 0
  let last = ''
  for (const day of nights) {
    run = last && addDays(last, 1) === day ? run + 1 : 1
    last = day
    out.push({ day, kind: sheepKind(day, run, finished.has(day)) })
  }
  return out
}

/** The year's flock. */
export function yearFlock(books: readonly Book[], year: number, today = localDay()): Flock {
  const sheep = allSheep(books, today).filter((s) => s.day.startsWith(`${year}-`))
  return { year, sheep, rare: sheep.filter((s) => s.kind !== 'white') }
}

/** How many sheep of each rare kind, and the night of the first one. */
export function rareAlbum(flock: Flock): Array<{ kind: Exclude<SheepKind, 'white'>; count: number; first?: string }> {
  return RARE_SHEEP.map((kind) => {
    const of = flock.rare.filter((s) => s.kind === kind)
    return { kind, count: of.length, ...(of[0] && { first: of[0].day }) }
  })
}

/** At most this many sheep are drawn on the hill; the rest are a "+M". */
export const SHEEP_SHOWN = 8

/**
 * The sheep drawn on the hill: the newest one always (it is the one that jumps), the rare ones
 * next (newest first), then the newest plain ones; at most `SHEEP_SHOWN`, oldest first again.
 */
export function shownSheep(flock: Flock, max = SHEEP_SHOWN): { shown: Sheep[]; more: number } {
  const all = flock.sheep
  if (all.length <= max) return { shown: [...all], more: 0 }
  const newest = all[all.length - 1]
  const rest = all.slice(0, -1).reverse()
  const picked = [newest, ...rest.filter((s) => s.kind !== 'white'), ...rest.filter((s) => s.kind === 'white')].slice(0, max)
  const order = new Map(all.map((s, i) => [s.day, i]))
  return { shown: picked.sort((a, b) => order.get(a.day)! - order.get(b.day)!), more: all.length - max }
}

/** How many days after its night the newest sheep may still jump on a device that hadn't seen it. */
export const JUMP_WITHIN = 7

/**
 * Whether the newest sheep jumps the fence now: from the day after its night, once per device
 * (`seen` is the night this device last saw jump), and not for a night long ago.
 */
export function sheepJumps(flock: Flock, today: string, seen: string | null): boolean {
  const newest = flock.sheep.at(-1)
  if (!newest || newest.day >= today || seen === newest.day) return false
  return daysBetween(newest.day, today) <= JUMP_WITHIN
}

/** "14 sheep in the 2026 flock" and what the counter says. */
export function flockLine(flock: Flock): string {
  const n = flock.sheep.length
  if (!n) return `No sheep on the hill yet this year: each night with a sleep read brings one.`
  return `${n} sheep in the ${flock.year} flock: one for every night with a sleep read.`
}

/** The jump, in words, for the garden's quiet lines. */
export function jumpLine(sheep: Sheep, today: string): string {
  const what = sheep.kind === 'white' ? 'A new sheep' : `A new ${SHEEP_NAME[sheep.kind].toLowerCase()}`
  const when =
    daysBetween(sheep.day, today) === 1
      ? "last night's sleep read"
      : `your sleep read on ${new Date(`${sheep.day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
  return `${what} jumped the fence for ${when}.`
}

/** The made-up names a rare sheep can get (Night page, 4 Dec 2026); white sheep stay "Sheep of <date>". */
export const RARE_SHEEP_NAMES: readonly string[] = [
  'Lavender',
  'Twinkle',
  'Midnight',
  'Moonbeam',
  'Snuggles',
  'Stardust',
  'Dreamy',
  'Pillow',
  'Velvet',
  'Hush',
  'Nightingale',
  'Cocoa',
  'Marshmallow',
  'Lullaby',
  'Willow',
  'Blossom',
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2 Dec", from a `yyyy-mm-dd` day, the same on every device. */
export const shortDay = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1] ?? ''}`.trim()

/**
 * A sheep's name (Night page, 4 Dec 2026): a rare one gets a fixed made-up name, picked from its
 * night so every device shows the same one (Lavender, Twinkle, Midnight…); a white one is
 * "Sheep of 2 Dec".
 */
export function sheepName(s: Sheep): string {
  if (s.kind === 'white') return `Sheep of ${shortDay(s.day)}`
  return RARE_SHEEP_NAMES[Math.floor(nightLuck(`name|${s.day}`) * RARE_SHEEP_NAMES.length)]
}

/** "4 Dec 2026", from a `yyyy-mm-dd` day (the Night page's dates). */
export const fullDay = (day: string) => `${shortDay(day)} ${day.slice(0, 4)}`

/**
 * The sheep on the Night page's hill (4 Dec 2026): simply the newest ones, as they came, so the
 * flock looks like it really is (mostly white, a rare one now and then); the rest are a "+M".
 */
export function newestSheep(flock: Flock, max = SHEEP_SHOWN): { shown: Sheep[]; more: number } {
  return { shown: flock.sheep.slice(-max), more: Math.max(0, flock.sheep.length - max) }
}
