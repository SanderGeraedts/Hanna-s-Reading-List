import type { ChoiceEvent } from '../creatures/choices'
import { mixedHash } from '../creatures/hash'
import type { Season } from './seasons'
import { SEASONS } from './seasons'
import { placesByKey } from './logEvents'

/**
 * A little something hidden in the garden each day (handover TODO LIST part 2, item 10b): a
 * feather, a shell, an acorn, a pine cone… by the season. She taps it to find it and it goes in
 * her collection box on the Garden page. A season's whole set brings a garden decoration that
 * stays for good.
 *
 * Which find hides today is worked out from the day, and prefers one she hasn't got yet, so a
 * set fills in a week or so of looking. Saved as one `place` event per find, key `g:h:<id>`, with
 * the day it was last found: at most 24 events for ever.
 */

export interface TreasureSpec {
  id: string
  name: string
  icon: string
  season: Season
}

export const TREASURES: readonly TreasureSpec[] = [
  { id: 'feather', name: 'Feather', icon: '🪶', season: 'spring' },
  { id: 'snail', name: 'Snail shell', icon: '🐌', season: 'spring' },
  { id: 'eggshell', name: 'Robin’s eggshell', icon: '🥚', season: 'spring' },
  { id: 'clover', name: 'Four-leaf clover', icon: '🍀', season: 'spring' },
  { id: 'blossom', name: 'Pressed blossom', icon: '🌸', season: 'spring' },
  { id: 'button', name: 'Lost button', icon: '🔘', season: 'spring' },
  { id: 'shell', name: 'Seashell', icon: '🐚', season: 'summer' },
  { id: 'pebble', name: 'Smooth pebble', icon: '🪨', season: 'summer' },
  { id: 'cherry', name: 'Cherry', icon: '🍒', season: 'summer' },
  { id: 'daisy', name: 'Daisy chain', icon: '🌼', season: 'summer' },
  { id: 'strawberry', name: 'Wild strawberry', icon: '🍓', season: 'summer' },
  { id: 'marble', name: 'Glass marble', icon: '🔮', season: 'summer' },
  { id: 'acorn', name: 'Acorn', icon: '🌰', season: 'autumn' },
  { id: 'maple', name: 'Red maple leaf', icon: '🍁', season: 'autumn' },
  { id: 'mushroom', name: 'Tiny toadstool', icon: '🍄', season: 'autumn' },
  { id: 'apple', name: 'Windfall apple', icon: '🍎', season: 'autumn' },
  { id: 'leaf', name: 'Golden leaf', icon: '🍂', season: 'autumn' },
  { id: 'wheat', name: 'Ear of wheat', icon: '🌾', season: 'autumn' },
  { id: 'pinecone', name: 'Pine cone', icon: '🌲', season: 'winter' },
  { id: 'robin', name: 'Wooden robin', icon: '🐦', season: 'winter' },
  { id: 'snowflake', name: 'Paper snowflake', icon: '❄️', season: 'winter' },
  { id: 'bell', name: 'Little bell', icon: '🔔', season: 'winter' },
  { id: 'mitten', name: 'Lost mitten', icon: '🧤', season: 'winter' },
  { id: 'star', name: 'Straw star', icon: '⭐', season: 'winter' },
]

export const TREASURE_KEY_PREFIX = 'g:h:'

export const treasureById = (id: string) => TREASURES.find((t) => t.id === id) ?? null

export const seasonSet = (season: Season) => TREASURES.filter((t) => t.season === season)

/** The decoration a whole season's set brings. */
export const DECORATIONS: Record<Season, { name: string; icon: string; colour: string }> = {
  spring: { name: 'Feather wind chime', icon: '🎐', colour: '#e8a0b4' },
  summer: { name: 'Shell garland', icon: '🐚', colour: '#9fc9e6' },
  autumn: { name: 'Acorn lantern', icon: '🏮', colour: '#e0954a' },
  winter: { name: 'Pine cone wreath', icon: '🎄', colour: '#5f8f5a' },
}

/** Every find in the log, as id → the day it was last found. */
export function foundTreasures(log: readonly ChoiceEvent[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const [key, read] of placesByKey(log, TREASURE_KEY_PREFIX)) {
    const id = key.slice(TREASURE_KEY_PREFIX.length)
    if (treasureById(id)) out.set(id, read.day)
  }
  return out
}

/** Today's hidden find: one of the season's, preferring one not found before today. */
export function treasureOfDay(day: string, season: Season, found: ReadonlyMap<string, string>): TreasureSpec {
  const set = seasonSet(season)
  const missing = set.filter((t) => {
    const d = found.get(t.id)
    return d === undefined || d >= day
  })
  const pool = missing.length ? missing : set
  return pool[mixedHash(`garden-hide:${day}`) % pool.length]
}

export interface TreasureState {
  today: TreasureSpec
  /** found today already: nothing more is hidden until tomorrow */
  foundToday: boolean
  found: Map<string, string>
  /** seasons whose whole set she has, so their decoration stands in the garden */
  complete: Season[]
}

export function treasureState(log: readonly ChoiceEvent[], day: string, season: Season): TreasureState {
  const found = foundTreasures(log)
  const today = treasureOfDay(day, season, found)
  const foundToday = [...found.values()].some((d) => d === day)
  const complete = SEASONS.filter((s) => seasonSet(s).every((t) => found.has(t.id)))
  return { today, foundToday, found, complete }
}

/** The event body for finding today's treasure, or null when today's is found already. */
export function findTreasure(log: readonly ChoiceEvent[], day: string, season: Season) {
  const st = treasureState(log, day, season)
  if (st.foundToday) return null
  return { kind: 'place', key: `${TREASURE_KEY_PREFIX}${st.today.id}`, day } as const
}

/** Where today's find hides: one of a few places, 0..n-1, from the day. */
export const hidingPlace = (day: string, places: number) => (places > 0 ? mixedHash(`garden-hide-at:${day}`) % places : 0)
