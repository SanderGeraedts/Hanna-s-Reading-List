import type { Book } from '#/lib/library'

/**
 * The shelf's small sums that pages outside the 3D scene need too (T-0271): kept apart from
 * three.js, so the page around the shelf can load before the 3D drawing does.
 */

export const ZOOM_MAX = 3
export const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(1, z))

const TAU = Math.PI * 2

/** `angle` plus the whole turns that bring it nearest to `ref`, so a book turns the short way round. */
export function nearestTurn(angle: number, ref: number) {
  return angle + Math.round((ref - angle) / TAU) * TAU
}

/** Text printed on the back cover: the blurb, or a short placeholder when there is none. */
export function backText(book: Book) {
  return (
    book.description?.trim() ||
    `A book on Hanna's reading list${book.year ? `, first published in ${book.year}` : ''}.`
  )
}
