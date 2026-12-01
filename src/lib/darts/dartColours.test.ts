import { describe, expect, it } from 'vitest'
import { DART_EDGE, DART_INK, strongFlight } from './dartColours'
import { RAINBOW_FLIGHTS } from './boardDarts'
import { BOARD_COLOURS } from '#/components/darts/Board'
import { PASTEL_RAINBOW_FLIGHTS } from '#/components/darts/Flights'

/** Darts that stand out on the pastel board (T-0153, Hanna's local test, 29 November). */

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
const lum = (c: string) => {
  const [r, g, b] = rgb(c).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const board = [...BOARD_COLOURS.face, ...BOARD_COLOURS.ring, BOARD_COLOURS.outerBull, BOARD_COLOURS.bull]

describe('a dart on the normal board (black, cream, red, green; Hanna, 29 November)', () => {
  it('its plum shaft with the cream edge stands out on every segment (one of the two at least 3:1)', () => {
    for (const seg of board) expect(Math.max(contrast(DART_INK, seg), contrast(DART_EDGE, seg))).toBeGreaterThanOrEqual(3)
  })
  it('its flight is a strong pastel, never grey, apart from every segment, and with its outline and edge at least 3:1', () => {
    for (const f of [...RAINBOW_FLIGHTS, ...PASTEL_RAINBOW_FLIGHTS]) {
      const s = strongFlight(f)
      const [r, g, b] = rgb(s)
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeGreaterThan(0.3)
      for (const seg of board) {
        expect(contrast(s, seg)).toBeGreaterThanOrEqual(1.4)
        // the flight, its plum outline or the cream edge round it: one of them at least 3:1
        expect(Math.max(contrast(s, seg), contrast(DART_INK, seg), contrast(DART_EDGE, seg))).toBeGreaterThanOrEqual(3)
      }
      expect(contrast(DART_INK, s)).toBeGreaterThanOrEqual(3)
    }
  })
})
