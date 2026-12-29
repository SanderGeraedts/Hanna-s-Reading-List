import { GARDEN_ART, GARDEN_PICTURES } from './gardenArt'
import { SEASONS } from './seasons'
import type { Season } from './seasons'

/**
 * The garden's pictures (T-0288, D-0154): every plant kind and thing as one picture per season, rendered
 * beforehand by `pnpm run render:garden`. This is the only place that knows their addresses.
 */

/** px in a picture per unit of the garden's own measure (an oak is 2.2 units high) */
export const PICTURE_UNIT = 112

export interface GardenPicture {
  src: string
  w: number
  h: number
  /** the point in the picture that stands on the ground */
  ax: number
  ay: number
}

/** The picture of a kind or thing in a season; undefined when there is none (a snowman in July). */
export function gardenPicture(name: string, season: Season): GardenPicture | undefined {
  const pic = Object.hasOwn(GARDEN_PICTURES, name) ? GARDEN_PICTURES[name][SEASONS.indexOf(season)] : undefined
  if (!pic) return undefined
  const [file, w, h, ax, ay] = pic
  return { src: `/garden/${name}-${SEASONS[file]}.webp?v=${GARDEN_ART}`, w, h, ax, ay }
}
