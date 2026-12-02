import { mixedHash } from '../creatures/hash'
import { addDays } from '../creatures/days'
import type { Sky } from '../weather'
import type { Season } from './seasons'
import { isWet, weatherOf } from './weather'
import type { GardenWeather } from './weather'

/**
 * Something new in the garden each day (Garden part 2, Hanna's choices of 29 November 2026):
 * a weather surprise, now and then a visiting animal, and what her dog is up to today. All of it
 * is worked out from the day, the weather and the hour; nothing is saved, so every device shows
 * the same garden and a day can always be looked at again.
 *
 * - **Weather surprises**, at most one a day: a rainbow on a day of showers (by day), a puddle the
 *   birds bathe in on a bright day after rain, mushrooms after rain (not in winter), frost patterns
 *   on a frosty day.
 * - **Visitors**, about one day in three: a hedgehog at night (not in winter, when it sleeps), a
 *   deer at the edge of the lawn, a fox cub in spring and summer. The ducks on the pond were
 *   already part 1's.
 * - **Her dog** (when she has met her): greets a visitor (wags, never chases it away), digs up a
 *   little treasure now and then, walks the stepping-stone path, chases butterflies, rolls in the
 *   grass, naps on the bench in the sun, or simply lies by the bench.
 *
 * The weather is the garden's own (D-0083 §1), or her town's real weather when the room's weather
 * window has a town and fresh weather (D-0135). Yesterday is always the garden's own: the app
 * never kept yesterday's real weather.
 */

export type Surprise = 'rainbow' | 'puddle' | 'mushrooms' | 'frost'
export type Visitor = 'hedgehog' | 'deer' | 'fox'
export type DogDoing = 'greet' | 'dig' | 'walk' | 'butterflies' | 'roll' | 'nap' | 'rest'
export type Treasure = 'bone' | 'ball' | 'key'

export const SURPRISES: readonly Surprise[] = ['rainbow', 'puddle', 'mushrooms', 'frost']
export const VISITORS: readonly Visitor[] = ['hedgehog', 'deer', 'fox']
export const DOG_DOINGS: readonly DogDoing[] = ['greet', 'dig', 'walk', 'butterflies', 'roll', 'nap', 'rest']
export const TREASURES: readonly Treasure[] = ['bone', 'ball', 'key']

export interface GardenDay {
  surprise: Surprise | null
  visitor: Visitor | null
  /** what her dog is doing; null when she has no dog in the garden */
  dog: DogDoing | null
  /** what she dug up, only when she is digging */
  treasure: Treasure | null
}

export const NO_DAY: GardenDay = { surprise: null, visitor: null, dog: null, treasure: null }

/** Her town's sky (the weather window, D-0111) as the garden's weather. */
export const SKY_WEATHER: Record<Sky, GardenWeather> = { clear: 'sun', cloudy: 'cloud', rain: 'rain', snow: 'snow', fog: 'mist' }

/** The garden's weather today: her town's when it is fresh, else the garden's own (D-0135). */
export const todaysWeather = (day: string, live: Sky | null | undefined): GardenWeather => (live ? SKY_WEATHER[live] : weatherOf(day))

/** The day's weather surprise, or none. */
export function surpriseOf(o: { weather: GardenWeather; yesterday: GardenWeather; season: Season; night: boolean }): Surprise | null {
  const { weather, yesterday, season, night } = o
  if (weather === 'frost') return 'frost'
  if (season === 'winter') return null
  if (weather === 'shower' && !night) return 'rainbow'
  if (weather === 'sun' && isWet(yesterday)) return 'puddle'
  if (isWet(yesterday) || (weather === 'rain' && season === 'autumn')) return 'mushrooms'
  return null
}

/** Who visits today, about one day in three: a hedgehog by night, a deer or a fox cub by day. */
export function visitorOf(day: string, season: Season, night: boolean): Visitor | null {
  if (mixedHash(`garden-visitor:${day}`) % 3 !== 0) return null
  if (night) return season === 'winter' ? null : 'hedgehog'
  const warm = season === 'spring' || season === 'summer'
  if (warm && mixedHash(`garden-visitor-kind:${day}`) % 2 === 0) return 'fox'
  return 'deer'
}

/** What her dog finds when she digs: the same on every device for the same day. */
export const treasureOf = (day: string): Treasure => TREASURES[mixedHash(`garden-treasure:${day}`) % TREASURES.length]

/**
 * What her dog does today. A visitor always gets a greeting; otherwise about one day in six she
 * digs (never at night), else one of the things that suit the weather and the hour.
 */
export function dogDoing(o: { day: string; weather: GardenWeather; season: Season; night: boolean; visitor: Visitor | null; path: boolean }): DogDoing {
  const { day, weather, season, night, visitor, path } = o
  if (visitor) return 'greet'
  if (night) return 'rest'
  if (mixedHash(`garden-dig:${day}`) % 6 === 0) return 'dig'
  const wet = isWet(weather)
  const options: DogDoing[] = ['rest']
  if (path) options.push('walk', 'walk', 'walk')
  if (!wet) options.push('roll')
  if (!wet && (season === 'spring' || season === 'summer')) options.push('butterflies', 'butterflies')
  if (weather === 'sun') options.push('nap', 'nap')
  return options[mixedHash(`garden-dog:${day}`) % options.length]
}

/**
 * Today's garden: only for today's own year garden (an earlier year shows its corner as it was,
 * without the day's surprises), and the dog only when she is in the garden.
 */
export function gardenDay(o: { day: string; weather: GardenWeather; season: Season; night: boolean; dog: boolean; path: boolean }): GardenDay {
  const yesterday = weatherOf(addDays(o.day, -1))
  const surprise = surpriseOf({ weather: o.weather, yesterday, season: o.season, night: o.night })
  const visitor = visitorOf(o.day, o.season, o.night)
  const dog = o.dog ? dogDoing({ ...o, visitor }) : null
  return { surprise, visitor, dog, treasure: dog === 'dig' ? treasureOf(o.day) : null }
}

const SURPRISE_LINE: Record<Surprise, string> = {
  rainbow: 'A rainbow over the pond between the showers.',
  puddle: 'A puddle from yesterday’s rain, and the birds are bathing in it.',
  mushrooms: 'Little mushrooms popped up after the rain.',
  frost: 'Frost patterns on the grass this morning.',
}
const VISITOR_LINE: Record<Visitor, string> = {
  hedgehog: 'A hedgehog is snuffling under the reading tree.',
  deer: 'A deer is watching from the edge of the lawn.',
  fox: 'A fox cub is peeking out by the pond.',
}
const TREASURE_NAME: Record<Treasure, string> = { bone: 'a bone', ball: 'an old ball', key: 'an old key' }
const DOG_LINE: Record<Exclude<DogDoing, 'dig' | 'rest'>, string> = {
  greet: 'Your dog is wagging hello.',
  walk: 'Your dog is walking the stepping stones.',
  butterflies: 'Your dog is chasing butterflies.',
  roll: 'Your dog is rolling in the grass.',
  nap: 'Your dog is napping in the sun.',
}

/** The day's one quiet line under the garden ("" on a day with nothing new). */
export function dayLine(d: GardenDay): string {
  const parts: string[] = []
  if (d.surprise) parts.push(SURPRISE_LINE[d.surprise])
  if (d.visitor) parts.push(VISITOR_LINE[d.visitor])
  if (d.dog === 'dig' && d.treasure) parts.push(`Your dog dug up ${TREASURE_NAME[d.treasure]}!`)
  else if (d.dog && d.dog !== 'dig' && d.dog !== 'rest') parts.push(DOG_LINE[d.dog])
  return parts.join(' ')
}
