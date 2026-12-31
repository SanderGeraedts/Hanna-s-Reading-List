/**
 * A book's picture without its colours (T-0280, D-0172): four pictures under each other, as plain light. The first
 * holds what has no colour of the book (paper, the pale sheen of felt); the next three hold the light that a white
 * cover, white trim (the ribs, the label's edge and its stitched lines) and white bands add to it. The light grows
 * evenly with a colour, so any book is the first plus each of the others times its colour (as D-0169 has it).
 */

/** The most light a spot can hold; more is white anyway. */
export const GAME_LIGHT = 1.5

export const lightOf = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export const shownAs = (l: number) => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055)

/** For the renderer: from the book with nothing, a cover, trim or bands in white to the four pictures. */
export function sheetOf([none, ...white]: ArrayLike<number>[]): Uint8ClampedArray[] {
  return [
    Uint8ClampedArray.from(none),
    ...white.map((d) =>
      Uint8ClampedArray.from(d, (v, i) => (i % 4 === 3 ? none[i] : shownAs(Math.max(0, lightOf(v / 255) - lightOf(none[i] / 255))) * 255)),
    ),
  ]
}
