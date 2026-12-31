import type { Season } from '../garden/seasons'
import type { Corner, SpotId } from '../nook'
import { PIECES, SPOTS, pieceSlug, spotOf } from '../nook'
import { BOXES, NOOK_ART, ROOMS } from './nookArt'

/**
 * The nook's room as pictures laid over each other (T-0278, D-0162): the window's view, the room and one
 * picture for every piece, cut out together with its shadow. What goes where and in which order.
 */

export type LayoutId = 'wide' | 'tall'
export type Light = 'day' | 'evening'
/** In % of the room: left, top, width, height. */
export type Place = readonly [x: number, y: number, w: number, h: number]

const at = (file: string, again = false) => `/nook/${file}.webp?v=${NOOK_ART}${again ? '&again' : ''}`
export const pieceSrc = (layout: LayoutId, light: Light, slug: string, again?: boolean) => at(`${layout}-${light}-${slug}`, again)
/** The piece by itself, whole and small: for the pick window, the sheets and the Basket. */
export const smallSrc = (slug: string, again?: boolean) => at(`small-${slug}`, again)
export const SMALL = 240
export const roomSrc = (layout: LayoutId, light: Light, again?: boolean) => at(`${layout}-${light}-room`, again)
export const viewSrc = (season: Season, light: Light) => at(`view-${season}-${light}`)

const share = (layout: LayoutId, [x, y, w, h]: readonly number[]): Place => {
  const [W, H] = ROOMS[layout]
  return [(x / W) * 100, (y / H) * 100, (w / W) * 100, (h / H) * 100]
}
/** Where a picture lies, its shadow included. */
export const placeOf = (layout: LayoutId, light: Light, slug: string) => share(layout, BOXES[`${layout}-${light}`][slug])
/** Where the thing itself is. */
export function ownPlace(layout: LayoutId, slug: string): Place {
  const [x, y, w, h] = share(layout, BOXES[`${layout}-day`][slug].slice(4))
  // the rope of the egg chair is no part of it to tap: it hangs before the shelf and the pictures
  let top = slug === 'hanging-egg-chair' ? y + h - EGG[layout] : y
  // on the phone a chair stands before the side table: its place begins higher, or no finger would fit above the chair
  if (layout === 'tall' && TABLES.has(slug)) top = Math.min(top, HIGHEST_CHAIR - ABOVE)
  return [x, top, w, y + h - top]
}
/** The egg without its rope, in % of the room's height. */
const EGG: Record<LayoutId, number> = { wide: 33, tall: 18.5 }
const spotAt = (id: SpotId) => PIECES.map((_, i) => i).filter((i) => SPOTS[spotOf(i)].id === id).map(pieceSlug)
const TABLES = new Set([...spotAt('table'), 'own-table'])
/** Where the highest chair begins on the phone, and 44 px in the smallest room (288 px wide) with 4 px for the round corners, in %. */
const HIGHEST_CHAIR = 70
const ABOVE = 11.4
export const glassOf = (layout: LayoutId) => share(layout, ROOMS[layout].slice(2))
export const sizeOf = (layout: LayoutId, light: Light, slug: string) => BOXES[`${layout}-${light}`][slug].slice(2, 4)

/** The room's own things: they step aside for hers and come back when she leaves the spot empty. */
export const OWN: Partial<Record<SpotId, { slug: string; name: string; many?: true }>> = {
  lamp: { slug: 'own-lamp', name: 'lamp' },
  rug: { slug: 'own-rug', name: 'rug' },
  table: { slug: 'own-table', name: 'tea and books', many: true },
  floor: { slug: 'own-floor', name: 'books', many: true },
}
export const ownIn = (spot: number) => OWN[SPOTS[spot].id]

/** Her own book and the cat on the daybed (T-0295): no picture of the room's, `NookGuest` draws them. */
export const GUEST = 'guest'
/** Where they lie, in the room's px: the book, the cat, and the cat while her dog lies there too. */
const GUEST_AT: Record<LayoutId, Record<'book' | 'cat' | 'catWithDog', readonly number[]>> = {
  wide: { book: [694, 824, 156, 88], cat: [816, 716, 345, 230], catWithDog: [806, 806, 210, 140] },
  tall: { book: [334, 984, 172, 97], cat: [446, 890, 300, 200], catWithDog: [462, 972, 190, 127] },
}
export const guestPlace = (layout: LayoutId, what: 'book' | 'cat', dog: boolean): Place => share(layout, GUEST_AT[layout][what === 'cat' && dog ? 'catWithDog' : what])
/** What she taps: the book and the cat together. */
export function guestTap(layout: LayoutId, dog: boolean): Place {
  const [b, c] = [guestPlace(layout, 'book', dog), guestPlace(layout, 'cat', dog)]
  const [x, y] = [Math.min(b[0], c[0]), Math.min(b[1], c[1])]
  return [x, y, Math.max(b[0] + b[2], c[0] + c[2]) - x, Math.max(b[1] + b[3], c[1] + c[3]) - y]
}

/** Back to front; blanket, dog and basket lie between them. */
const BEHIND: readonly SpotId[] = ['picture', 'hanging', 'shelf', 'sill', 'ceiling', 'lamp', 'table']
const BEFORE: readonly SpotId[] = ['rug', 'blanket', 'floor']
/** All spots back to front, as they are laid over each other. */
export const ORDER: readonly SpotId[] = [...BEHIND, 'cushion', ...BEFORE, 'chair']
export interface Layer {
  /** The spot it stands in; none for her dog and the open book. */
  spot?: number
  slug: string
}
/** The pictures of a corner in three heaps: behind the blanket, on it and before the bed, and the chair before all. */
export function layersOf(c: Corner, dog: boolean, guest = false): { behind: Layer[]; before: Layer[]; front: Layer[] } {
  const of = (ids: readonly SpotId[]): Layer[] =>
    ids.flatMap((id) => {
      const spot = SPOTS.findIndex((s) => s.id === id)
      const piece = c.spots[spot]
      const slug = piece === null ? OWN[id]?.slug : pieceSlug(piece)
      return slug ? [{ spot, slug }] : []
    })
  return {
    behind: of(BEHIND),
    // the book she just finished takes the place of the room's own (T-0295)
    before: [...of(['cushion']), { slug: guest ? GUEST : 'open-book' }, ...(dog ? [{ slug: 'her-dog' }] : []), ...of(BEFORE)],
    front: of(['chair']),
  }
}

/** Where a free spot is tapped and outlined while she is placing (§9 of docs/task-notes/T-0278.md). */
const FREE: Record<LayoutId, Record<SpotId, readonly [x0: number, x1: number, y0: number, y1: number]>> = {
  wide: {
    chair: [74, 96, 59, 99], cushion: [33, 40, 55, 66], blanket: [10, 22, 77, 91], rug: [45, 59, 86, 99], lamp: [69, 79, 34, 52], table: [59, 71, 63, 72],
    sill: [44, 50, 40, 50], picture: [66, 74, 8, 22], hanging: [77, 87, 5, 20], shelf: [63, 88, 22, 33], floor: [60, 67, 85, 97], ceiling: [13, 22, 2, 31],
  },
  tall: {
    chair: [73, 99, 71, 94], cushion: [28, 41, 55, 64], blanket: [2, 25, 73, 83], rug: [45, 70, 91, 99], lamp: [80, 97, 37, 46], table: [79, 98, 60, 70],
    sill: [47, 60, 40, 49], picture: [78, 93, 17, 28], hanging: [7, 22, 35, 46], shelf: [73, 98, 28, 37], floor: [4, 19, 83, 95], ceiling: [4, 19, 10, 34],
  },
}
export function freePlace(layout: LayoutId, spot: number): Place {
  const [x0, x1, y0, y1] = FREE[layout][SPOTS[spot].id]
  return [x0, y0, x1 - x0, y1 - y0]
}
/** The bed with her blanket, and the wool basket. */
export const BED: Record<LayoutId, Place> = { wide: [16, 57, 43, 31], tall: [0, 55, 81, 23] }

export const pieceLower = (p: number) => PIECES[p].toLowerCase()
