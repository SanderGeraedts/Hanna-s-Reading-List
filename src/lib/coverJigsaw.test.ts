import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  MAX_FRAMES,
  PIECE_COUNTS,
  cleanGallery,
  cleanProgress,
  coverAspect,
  cutCover,
  cutLine,
  gridFor,
  hangFrame,
  homeOf,
  jigsawBooks,
  pieceOutline,
  piecePath,
  scatter,
  scatterHeight,
  sides,
  snapReach,
  snaps,
} from './coverJigsaw'
import type { Frame } from './coverJigsaw'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#336699', status: 'want', addedAt: 0, ...extra })

describe('cover jigsaw: the grid (T-0183)', () => {
  it('cuts a usual 2:3 cover into 3×4, 4×6 and 6×8', () => {
    expect(gridFor(12, 2 / 3)).toEqual({ cols: 3, rows: 4 })
    expect(gridFor(24, 2 / 3)).toEqual({ cols: 4, rows: 6 })
    expect(gridFor(48, 2 / 3)).toEqual({ cols: 6, rows: 8 })
  })
  it('turns the grid for a wide cover and keeps a square one even', () => {
    expect(gridFor(12, 3 / 2)).toEqual({ cols: 4, rows: 3 })
    expect(gridFor(48, 3 / 2)).toEqual({ cols: 8, rows: 6 })
    const sq = gridFor(24, 1)
    expect(sq.cols * sq.rows).toBe(24)
    expect(Math.abs(sq.cols - sq.rows)).toBeLessThanOrEqual(2)
  })
  it('always gives exactly the pieces asked for', () => {
    for (const n of PIECE_COUNTS) for (const a of [0.5, 0.62, 2 / 3, 0.75, 1, 1.33, 2]) {
      const g = gridFor(n, a)
      expect(g.cols * g.rows).toBe(n)
    }
  })
  it('reads the cover shape, with a paperback for an unknown or odd one', () => {
    expect(coverAspect({})).toBeCloseTo(2 / 3)
    expect(coverAspect({ coverAspect: 0.7 })).toBe(0.7)
    expect(coverAspect({ coverAspect: 40 })).toBe(2)
    expect(coverAspect({ coverAspect: Number.NaN })).toBeCloseTo(2 / 3)
  })
  it('offers only finished books with a cover, the latest finished first', () => {
    const books = [
      book('old', { status: 'read', coverUrl: 'x', finished: ['2025-01-01'] }),
      book('nocover', { status: 'read', finished: ['2026-01-01'] }),
      book('reading', { status: 'reading', coverUrl: 'x' }),
      book('new', { status: 'read', coverUrl: 'x', finished: ['2026-11-30'] }),
      book('again', { status: 'reading', readCount: 1, coverUrl: 'x', finished: ['2026-06-01'] }),
    ]
    expect(jigsawBooks(books).map((b) => b.id)).toEqual(['new', 'again', 'old'])
  })
})

describe('cover jigsaw: the pieces (T-0183)', () => {
  it('neighbours always fit: a knob on one side is a hole on the other', () => {
    for (const n of PIECE_COUNTS) {
      const c = cutCover('book-1', n, 2 / 3)
      for (let i = 0; i < n; i++) {
        const s = sides(c, i)
        const r = Math.floor(i / c.cols)
        const col = i % c.cols
        if (col < c.cols - 1) expect(s.right).toBe(-sides(c, i + 1).left)
        if (r < c.rows - 1) expect(s.bottom).toBe(-sides(c, i + c.cols).top)
        // the cover's own edges are flat, the rest are knobs or holes
        expect(s.top === 0).toBe(r === 0)
        expect(s.left === 0).toBe(col === 0)
        expect(s.bottom === 0).toBe(r === c.rows - 1)
        expect(s.right === 0).toBe(col === c.cols - 1)
      }
    }
  })
  it('two neighbours share exactly the same cut line', () => {
    const c = cutCover('book-2', 24, 2 / 3)
    // piece 5's right side is piece 6's left side walked the other way
    const right = pieceOutline(c, 5)[1]
    const left = pieceOutline(c, 6)[3]
    expect(left).toEqual([...right].reverse())
    // and piece 1's bottom is piece 5's top (4 columns)
    expect(pieceOutline(c, 1)[2]).toEqual([...pieceOutline(c, 5)[0]].reverse())
  })
  it('knobs stick out of the cell on the side they point to', () => {
    const c = cutCover('book-3', 12, 2 / 3)
    const line = cutLine(c, 'across', 0, 0)
    const ys = line.map((p) => p[1])
    const y = c.ch
    if (c.across[0][0].s === 1) expect(Math.max(...ys)).toBeGreaterThan(y + 0.2 * Math.min(c.cw, c.ch))
    else expect(Math.min(...ys)).toBeLessThan(y - 0.2 * Math.min(c.cw, c.ch))
    const dline = cutLine(c, 'down', 0, 0)
    const xs = dline.map((p) => p[0])
    if (c.down[0][0].s === 1) expect(Math.max(...xs)).toBeGreaterThan(c.cw + 1)
    else expect(Math.min(...xs)).toBeLessThan(c.cw - 1)
  })
  it('cuts the same cover the same way every time, and another cover differently', () => {
    expect(cutCover('a', 48, 2 / 3)).toEqual(cutCover('a', 48, 2 / 3))
    expect(JSON.stringify(cutCover('a', 48, 2 / 3).across)).not.toBe(JSON.stringify(cutCover('b', 48, 2 / 3).across))
  })
  it('draws each piece as one closed path of curves', () => {
    const c = cutCover('book-4', 12, 2 / 3)
    for (let i = 0; i < 12; i++) {
      const d = piecePath(c, i)
      expect(d).toMatch(/^M[\d.-]+ [\d.-]+(C[\d. -]+)+Z$/)
    }
    expect(piecePath(c, 0, 10, 20).startsWith('M10 20')).toBe(true)
  })
})

describe('cover jigsaw: snapping and scattering (T-0183)', () => {
  it('snaps in when let go close to its spot, not further away', () => {
    const c = cutCover('book-5', 24, 2 / 3)
    const home = homeOf(c, 7)
    const near = snapReach(c) * 0.9
    expect(snaps(c, 7, home)).toBe(true)
    expect(snaps(c, 7, { x: home.x + near * 0.6, y: home.y - near * 0.6 })).toBe(true)
    expect(snaps(c, 7, { x: home.x + snapReach(c) * 1.2, y: home.y })).toBe(false)
    // another piece's spot is not this one's
    expect(snaps(c, 7, homeOf(c, 8))).toBe(false)
  })
  it('scatters every piece into the table area, away from its own spot', () => {
    for (const n of PIECE_COUNTS) {
      const c = cutCover('book-6', n, 2 / 3)
      const area = { x: 0, y: c.h + 20, w: c.w + 40 }
      const at = scatter(c, area, 'book-6')
      expect(at).toHaveLength(n)
      const bottom = area.y + scatterHeight(c, area.w)
      at.forEach((p, i) => {
        expect(p.y).toBeGreaterThanOrEqual(area.y)
        expect(p.y + c.ch).toBeLessThanOrEqual(bottom)
        expect(p.x + c.cw).toBeLessThanOrEqual(area.x + area.w)
        expect(snaps(c, i, p)).toBe(false)
      })
    }
  })
})

describe('cover jigsaw: what is kept (T-0183)', () => {
  it('cleans a saved puzzle and drops one that makes no sense', () => {
    expect(cleanProgress(null)).toBeNull()
    expect(cleanProgress({ b: 'x', n: 13 })).toBeNull()
    expect(cleanProgress({ b: 'x', n: 12, in: [3, 3, 1, 99, -1, 'a'], at: { 2: [5, 6], 3: [1, 1], 50: [0, 0], 4: ['a', 1] }, l: 'below' })).toEqual({
      b: 'x',
      n: 12,
      in: [1, 3],
      at: { 2: [5, 6] },
      l: 'below',
    })
  })
  it('keeps the newest 30 frames, newest first, without repeats', () => {
    let g: Frame[] = []
    for (let k = 0; k < 40; k++) g = hangFrame(g, { b: `b${k}`, n: 12, d: `2026-${String(1 + Math.floor(k / 28)).padStart(2, '0')}-${String(1 + (k % 28)).padStart(2, '0')}` })
    expect(g).toHaveLength(MAX_FRAMES)
    expect(g[0].b).toBe('b39')
    expect(g.at(-1)!.b).toBe('b10')
    // the same puzzle on the same day hangs once; the same book again another day hangs twice
    g = hangFrame(g, { b: 'b39', n: 12, d: g[0].d })
    expect(g.filter((f) => f.b === 'b39')).toHaveLength(1)
    g = hangFrame(g, { b: 'b39', n: 48, d: '2026-12-09' })
    expect(g[0]).toEqual({ b: 'b39', n: 48, d: '2026-12-09' })
  })
  it('loads an old or odd wall without breaking', () => {
    expect(cleanGallery('nope')).toEqual([])
    expect(cleanGallery([{ b: 'a', n: 24, d: '2026-12-01' }, { b: 'b', n: 7, d: '2026-12-02' }, null, { b: 'c', n: 48, d: 'today' }, { b: 'd', n: 12, d: '2026-12-03', extra: 1 }])).toEqual([
      { b: 'd', n: 12, d: '2026-12-03' },
      { b: 'a', n: 24, d: '2026-12-01' },
    ])
  })
  it('a full wall stays small (about 1 kB per 30 frames of usual ids)', () => {
    const g = cleanGallery(Array.from({ length: 40 }, (_, k) => ({ b: `ol-${'x'.repeat(20)}-${k}`, n: 48, d: '2026-12-09' })))
    expect(g).toHaveLength(MAX_FRAMES)
    expect(JSON.stringify(g).length).toBeLessThan(2500)
  })
})
