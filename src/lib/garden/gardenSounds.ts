import type { Mood } from '../sounds'
import type { Season } from './seasons'
import type { GardenWeather } from './weather'
import { isWet } from './weather'

/**
 * Garden sounds (Garden part 2, D-0128): while her calm sounds are on (off by default) and the
 * garden is open, the mood loop follows the garden instead of the room: rain when it rains, crickets
 * at night, the soft wind in snow and frost, and birds by day. The same engine and the same bundled
 * CC0 recordings as the room's (T-0156); the room's own mood comes back when she leaves the garden.
 * Ducks at the pond: no recording; the app makes a soft quack itself (ducksQuack below).
 */
export function gardenMood(o: { weather: GardenWeather; night: boolean; season: Season }): Mood {
  if (isWet(o.weather)) return 'autumn-rain'
  if (o.night) return o.season === 'winter' ? 'winter-wind' : 'summer-evening'
  if (o.weather === 'snow' || o.weather === 'frost') return 'winter-wind'
  return 'spring-birds'
}

/**
 * The ducks at the pond (Hanna, 3 Dec: a made, soft quack, no recording): while the calm sounds'
 * nature loop plays in the garden, a duck now and then gives a soft little quack, made by the app
 * itself. Only on a day the ducks visit this year's pond (never on a frozen pond) and never at night.
 */
export function ducksQuack(o: { ducks: number; night: boolean }): boolean {
  return o.ducks > 0 && !o.night
}

/** Seconds until the next quack: now and then, 14 to 40 s, so it stays calm. */
export const quackGap = (roll: number) => 14 + roll * 26

/** How many quacks in a row: mostly one or two, now and then three. */
export const quackCount = (roll: number) => (roll < 0.45 ? 1 : roll < 0.85 ? 2 : 3)
