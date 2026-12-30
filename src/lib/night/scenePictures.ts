import type { Season } from '../garden/seasons'
import { coated } from '../coated'
import type { NightHill } from './flockSpots'
import { SYNODIC_MONTH } from './moon'
import type { MoonPhase } from './moon'
import { NIGHT_ART, SCENE_ART } from './sceneArt'

/**
 * The pictures of the 🌙 Night scene and of its shelf (T-0304, D-0167): 3D toys rendered beforehand by
 * `scripts/render-night.mjs`. The hill has one picture per season and layout, with its trees, fence and
 * orchestra shell in it; everything else is a picture by itself. The offline worker (public/sw.js) keeps the
 * folder for good, so the address carries the version.
 */

const at = (file: string) => `/night/${file}.webp?v=${NIGHT_ART}`

export type HillLayout = 'wide' | 'phone' | 'square' | 'tall'
const LAYOUTS = ['wide', 'phone', 'square', 'tall'] as const

/** Which hill pictures fit this drawing; null for a size nothing was rendered for (then the plain hill stays). */
export const layoutOf = ({ W, H }: Pick<NightHill, 'W' | 'H'>): HillLayout | null =>
  LAYOUTS.find((l) => {
    const [w, h] = SCENE_ART.hills[l].at.size
    return w === W && h === H
  }) ?? null

export const hillSrc = (layout: HillLayout, season: Season) => at(`hill-${layout}-${season}`)
/** Where the hill's picture begins, in the drawing's units; it reaches down to the drawing's bottom. */
export const hillFrom = (layout: HillLayout) => SCENE_ART.hills[layout].at.from
/** The ground's own colour in a season, for the plain hill. */
export const groundColour = (season: Season) => SCENE_ART.hills.wide.tones[season][0]

/** One per day of the moon's round. */
export const MOONS = 30
export const moonSrc = ({ age }: Pick<MoonPhase, 'age'>) => at(`moon-${Math.round((age / SYNODIC_MONTH) * MOONS) % MOONS}`)
/** The moon fills this much of its picture's width. */
export const MOON_FILL = 56 / 62
export const starSrc = at('star')
export const cloudSrc = (i: number) => at(`cloud-${i % 3}`)
export const tuftSrc = (season: Season) => at(`tuft-${season}`)
/** The "+N" board: the whole picture in units, and the board in the middle of it. */
export const signSrc = at('sign')
export const SIGN = { w: 30, h: 24, board: { w: 27, h: 14.5, middle: 14 } }
export const dogSrc = at('dog')
export const DOG_SIZE = SCENE_ART.sizes.dog[1]

/** The shelf "Sleep reads of the month": a knitted blanket per month (1–12), a toy moon asleep, a wooden plank. */
export const blanketSrc = (month: number) => at(`blanket-${month - 1}`)
export const sleepMoonSrc = at('sleepmoon')
export const plankSrc = at('plank')

// ---- which pictures are there: a drawing shows a broken-picture sign for one that doesn't come, so each is
// asked for once, unpacked, and only then drawn
const there = new Set<string>()
const asked = new Set<string>()
const waiting = new Set<() => void>()

export const isThere = (src: string) => there.has(src)

/** Asks for a picture, and tells everybody once it is there. One that fails is asked for again the next time. */
export function fetchPicture(src: string, tell: () => void): () => void {
  waiting.add(tell)
  if (!there.has(src) && !asked.has(src)) {
    asked.add(src)
    const img = new Image()
    const done = () => {
      there.add(src)
      for (const w of [...waiting]) w()
    }
    img.onload = () => {
      if (img.decode) img.decode().then(done, done)
      else done()
    }
    img.onerror = () => asked.delete(src)
    img.src = src
  }
  return () => waiting.delete(tell)
}

const dogs = new Map<string, Promise<string>>()
/** Her toy dog in her own dog's colours, as an address a drawing can hold (also inside the share picture). */
export function dogPicture(colours: readonly string[]): Promise<string> {
  const key = colours.join()
  const had = dogs.get(key)
  if (had) return had
  const made = new Promise<string>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const art = coated(dogSrc, img, { w: DOG_SIZE, h: DOG_SIZE }, colours)
        resolve((art as HTMLCanvasElement).toDataURL())
      } catch (e) {
        reject(e as Error)
      }
    }
    img.onerror = () => reject(new Error('no picture of her dog'))
    img.src = dogSrc
  })
  dogs.set(key, made)
  // another try the next time
  made.catch(() => dogs.delete(key))
  return made
}
