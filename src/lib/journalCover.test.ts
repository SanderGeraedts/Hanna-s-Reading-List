import { describe, expect, it } from 'vitest'
import { coverFelt, rowStride, tileBook, tileGrid, tilesInMask, toHsl } from './journalCover'

const hue = (hex: string) => toHsl(hex)![0]
const angle = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

describe("the journal cover's felt colour (T-0238)", () => {
  const blues = ['#2f6fd6', '#4a90e2', '#1e4fa0', '#6aa8f0']

  it('is the same every time for the same books', () => {
    expect(coverFelt(blues, 2026)).toBe(coverFelt(blues, 2026))
    expect(coverFelt([...blues].reverse(), 2026)).toBe(coverFelt(blues, 2026))
  })

  it('is calm: muted and mid-dark, however bright the books are', () => {
    for (const colors of [blues, ['#ff0000', '#ff2200'], ['#ffee00', '#f5d000'], ['#00ff66'], ['#ffffff', '#000000'], []]) {
      const [, s, l] = toHsl(coverFelt(colors, 2026))!
      expect(s).toBeLessThanOrEqual(0.3)
      expect(l).toBeGreaterThanOrEqual(0.3)
      expect(l).toBeLessThanOrEqual(0.45)
    }
  })

  it('takes its hue from the books, the colourful ones counting most', () => {
    expect(angle(hue(coverFelt(blues, 2026)), hue('#3a7bd5'))).toBeLessThan(15)
    expect(angle(hue(coverFelt(['#d63a3a', '#e04848', '#cccccc', '#999999'], 2026)), 0)).toBeLessThan(15)
    // around the wheel: reds either side of 0° average to red, not to cyan
    expect(angle(hue(coverFelt(['#ff0033', '#ff3300'], 2026)), 0)).toBeLessThan(15)
  })

  it('without any colour, a calm colour from the year', () => {
    expect(coverFelt([undefined, 'not a colour'], 2026)).toBe(coverFelt([], 2026))
    expect(coverFelt([], 2026)).not.toBe(coverFelt([], 2027))
  })
})

describe("the journal cover's mosaic (T-0238)", () => {
  it('lays book-shaped tiles with gaps over the box, centred', () => {
    const tiles = tileGrid({ x: 0, y: 0, w: 100, h: 100 }, 20, 30, 5)
    // 4 across (4·20 + 3·5 = 95), 3 down (3·30 + 2·5 = 100)
    expect(tiles).toHaveLength(12)
    expect(tiles[0]).toMatchObject({ x: 2.5, y: 0, row: 0, col: 0 })
    expect(tiles[1].x - tiles[0].x).toBe(25)
    expect(tiles[4].y - tiles[0].y).toBe(35)
  })

  it('keeps only the tiles that touch the digits', () => {
    const tiles = tileGrid({ x: 0, y: 0, w: 100, h: 100 }, 10, 10, 0)
    // a "digit": the left half of the box
    const left = tilesInMask(tiles, (x) => x < 50)
    expect(left.every((t) => t.x < 50)).toBe(true)
    expect(left).toHaveLength(50)
    expect(tilesInMask(tiles, () => false)).toEqual([])
    // a tile only its corner touches still belongs to the mosaic (it is cut to shape after)
    expect(tilesInMask(tiles, (x, y) => x >= 9.5 && x <= 10.5 && y >= 9.5 && y <= 10.5).length).toBeGreaterThan(0)
  })

  it('repeats the covers when there are few, every book shown', () => {
    const tiles = tileGrid({ x: 0, y: 0, w: 300, h: 300 }, 20, 30, 4)
    const used = new Set(tiles.map((t) => tileBook(t, 3)))
    expect([...used].sort()).toEqual([0, 1, 2])
    expect(tiles.every((t) => tileBook(t, 1) === 0)).toBe(true)
    expect(tileBook(tiles[0], 0)).toBe(-1)
  })

  it('never puts the same cover next to itself, also diagonally, from four books', () => {
    for (let n = 4; n <= 60; n++) {
      const s = rowStride(n)
      for (let row = 0; row < 6; row++)
        for (let col = 0; col < 12; col++)
          for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
            if (col + dc < 0) continue
            expect(tileBook({ row, col }, n), `n=${n} stride=${s}`).not.toBe(tileBook({ row: row + dr, col: col + dc }, n))
          }
    }
  })
})
