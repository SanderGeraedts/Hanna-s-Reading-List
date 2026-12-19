import type { Book } from './library'
import { upNextList } from './upNext'

/**
 * The cosy room's gallery wall and floor (T-0239 Design §3 to §5): which covers hang, what each
 * frame shows, and which books lie in the Up next pile. Only her shelf decides; nothing is saved.
 */

/** The last day a book was finished (yyyy-mm-dd), or '' when none is noted. */
const lastFinished = (b: Book) => (b.finished && b.finished.length > 0 ? b.finished[b.finished.length - 1] : '')

/**
 * The covers on the gallery wall: her shelf's books (not wishes) with a rating and a cover, the
 * highest rating first, then the most recently finished; `max` of them (3 on a computer, 1 on a
 * phone). It changes only when she rates or finishes a book, never by the day.
 */
export function galleryCovers(books: readonly Book[], max: number): Book[] {
  return books
    .filter((b) => !b.wish && typeof b.rating === 'number' && Number.isFinite(b.rating) && !!b.coverUrl)
    .sort((a, b) => b.rating! - a.rating! || lastFinished(b).localeCompare(lastFinished(a)) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, max))
}

/** The felt portraits of her dog, in the order the frames show them. */
export const DOG_POSES = ['sit', 'asleep', 'ball', 'book'] as const
export type DogPose = (typeof DOG_POSES)[number]

export type GalleryPicture = { kind: 'cover'; book: Book } | { kind: 'dog'; pose: DogPose } | { kind: 'empty' }

/** One frame on the wall: its centre from the gallery's centre, its size (m), tilt and moulding. */
export interface GalleryFrame {
  x: number
  y: number
  w: number
  h: number
  tilt: number
  /** a cover's slot, or a dog's */
  slot: 'cover' | 'dog'
  /** the dog's oval mat */
  oval?: boolean
}

/** Five frames, salon style, on a computer (Design §4). */
export const GALLERY_DESK: readonly GalleryFrame[] = [
  { x: -0.13, y: 0.03, w: 0.15, h: 0.21, tilt: -0.02, slot: 'cover' },
  { x: 0.04, y: 0.13, w: 0.11, h: 0.15, tilt: 0.015, slot: 'cover' },
  { x: 0.04, y: -0.07, w: 0.11, h: 0.11, tilt: 0, slot: 'dog' },
  { x: 0.18, y: 0.05, w: 0.11, h: 0.15, tilt: -0.01, slot: 'cover' },
  { x: 0.17, y: -0.15, w: 0.09, h: 0.12, tilt: 0.02, slot: 'dog', oval: true },
]

/** Two frames side by side above the case on an upright phone: a cover and a dog. */
export const GALLERY_PHONE: readonly GalleryFrame[] = [
  { x: -0.06, y: 0, w: 0.1, h: 0.13, tilt: -0.02, slot: 'cover' },
  { x: 0.06, y: -0.015, w: 0.1, h: 0.1, tilt: 0.015, slot: 'dog' },
]

/**
 * What each frame shows: the covers in the cover slots (best first); a missing cover becomes a
 * portrait of her dog, every portrait a different pose where it can; with no dog met yet, an
 * empty felt frame instead.
 */
export function galleryPictures(frames: readonly GalleryFrame[], covers: readonly Book[], dogMet: boolean): GalleryPicture[] {
  let c = 0
  let d = 0
  return frames.map((f) => {
    if (f.slot === 'cover' && c < covers.length) return { kind: 'cover', book: covers[c++] }
    if (!dogMet) return { kind: 'empty' }
    return { kind: 'dog', pose: DOG_POSES[d++ % DOG_POSES.length] }
  })
}

/** The Up next pile: her first Up next books, number 1 first (it lies on top); 4 on a computer, 3 on a phone. */
export const upNextPile = (books: readonly Book[], max: number, sleep?: ReadonlySet<string>): Book[] =>
  (sleep ? upNextList(books, sleep) : upNextList(books)).slice(0, Math.max(0, max))
