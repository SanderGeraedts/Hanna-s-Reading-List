import type { Mood } from '../sounds'
import type { Season } from './seasons'
import type { GardenWeather } from './weather'
import { isWet } from './weather'

/**
 * Garden sounds (Garden part 2, D-0128): while her calm sounds are on (off by default) and the
 * garden is open, the mood loop follows the garden instead of the room: rain when it rains, crickets
 * at night, the soft wind in snow and frost, and birds by day. The same engine and the same bundled
 * CC0 recordings as the room's (T-0156); the room's own mood comes back when she leaves the garden.
 * Ducks at the pond: no CC0 duck recording is bundled, so the garden has none (yet).
 */
export function gardenMood(o: { weather: GardenWeather; night: boolean; season: Season }): Mood {
  if (isWet(o.weather)) return 'autumn-rain'
  if (o.night) return o.season === 'winter' ? 'winter-wind' : 'summer-evening'
  if (o.weather === 'snow' || o.weather === 'frost') return 'winter-wind'
  return 'spring-birds'
}
