import { FILLER } from '../packing'
import type { FillerKind } from '../packing'
import type { GardenView } from './lawn'

/**
 * The pictures of the games' things (T-0280, D-0172): which there are, by name. Read by the page and by
 * `scripts/render-games.mjs`, which renders them.
 */

export type BookShape = `${number}x${number}`
/** A book is always four cells long and one to three thick; lying and standing are pictures of their own. */
export const BOOK_SHAPES: readonly [w: number, h: number][] = [1, 2, 3].flatMap((t): [number, number][] => [[4, t], [t, 4]])

/** The other things to pack, in every way they can lie. */
export const PACK_SHAPES: Record<FillerKind, readonly [w: number, h: number][]> = {
  mug: [[2, 2]],
  teacup: [[2, 2]],
  hat: [[2, 2]],
  globe: [[1, 2]],
  candle: [[1, 2], [2, 1]],
  passport: [[1, 2], [2, 1]],
  bookmark: [[4, 1], [1, 4]],
  sunglasses: [[4, 1], [1, 4]],
}

/** The colour of the box, and of the holiday suitcase. */
export const CARDBOARD = '#d9a873'
export const SUITCASE = '#6fa8a0'

export const bookFile = (w: number, h: number) => `pack-book-${w}x${h}`
export const packFile = (kind: FillerKind, w: number, h: number) => `pack-${kind}-${w}x${h}`

/** The garden behind its wall, for a computer and for a phone. */
export const gardenFile = (view: GardenView) => `walled-garden-${view}`
/** The ground of each area (T-0301), by its letter in walledAreas.ts. */
export const GROUNDS = { w: 'walled', o: 'orchard', p: 'pond', m: 'meadow' } as const
export const groundFile = (area: keyof typeof GROUNDS, view: GardenView) => (area === 'w' ? gardenFile(view) : `${GROUNDS[area]}-${view}`)

type Job = [name: string, job: 'book' | 'part' | 'thing' | 'garden', ...args: unknown[]]
/** Every picture there is, with what renders it (`scripts/games-art/render.js`); `codes`: the walled garden's things. */
export function gameJobs(codes: readonly string[]): Job[] {
  return [
    ...(['w', 'o', 'p', 'm'] as const).flatMap((a) => (['wide', 'tall'] as const).map((v): Job => [groundFile(a, v), 'garden', v, GROUNDS[a]])),
    ...codes.map((c): Job => [`walled-${c}`, 'thing', c]),
    ...BOOK_SHAPES.map(([w, h]): Job => [bookFile(w, h), 'book', w, h]),
    ...(Object.keys(PACK_SHAPES) as FillerKind[]).flatMap((k) => PACK_SHAPES[k].map(([w, h]): Job => [packFile(k, w, h), 'part', k, w, h, FILLER[k].colour])),
    ['pack-lamp', 'part', 'lamp', 2, 2, ''],
    ['pack-divider', 'part', 'divider', 1, 1, '#c9a582'],
    ['pack-divider-case', 'part', 'divider', 1, 1, SUITCASE],
  ]
}
