import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { BOOK_SHAPES, RIBBONS, hasBoards, paperOf, ribbonOf, roughOf, shapeOf } from './bookLooks'
import type { BookShape } from './bookLooks'
import { MAX_COVER_W, SHAPE_SIZE, SHELF, bookBodies, bookDims, computeLayout, footprint, rowFloorY } from './shelfLayout'
import type { ShelfLayout } from './shelfLayout'

/** The four shapes of a paper book (T-0283, D-0158). Made-up books only. */
const book = (over: Partial<Book> = {}): Book => ({ id: 'b1', title: 'A Book', authors: ['Ann'], color: '#336699', status: 'want', addedAt: 0, ...over })

const GENRES = [['Fantasy'], ['Crime'], ['Romance'], ['Classics'], ['Non-fiction'], ['Thriller'], [], ['Historical fiction'], ['Science fiction'], ['Young adult'], ['Poetry'], ["Children's"]]
const FORMATS: Array<Book['formats']> = [['paperback'], ['storytel'], ['hardcover'], undefined, ['storytel'], ['ebook'], ['paperback'], ['storytel'], ['library'], undefined, ['storytel']]
const COLOURS = ['#7b2d26', '#1f4e5f', '#2f5d3a', '#c9a227', '#5b3a6e', '#d9c7a3', '#283044', '#a4462f']

/** A shelf like hers: mostly Storytel, some with a format, a few without pages, from new to read six times. */
const mixed = (n: number, over: (i: number) => Partial<Book> = () => ({}), ids = 'demo-'): Book[] =>
  Array.from({ length: n }, (_, i) => {
    const formats = FORMATS[i % FORMATS.length]
    const reads = [0, 1, 1, 0, 3, 1, 0, 6, 2, 0, 1, 5, 0][i % 13]
    const pages = i % 9 === 4 ? undefined : 110 + ((i * 97) % 640)
    return book({
      id: `${ids}${i}`,
      title: `Title number ${i}`,
      authors: [`Author ${i}`],
      color: COLOURS[i % COLOURS.length],
      genres: GENRES[(i * 7) % 12],
      status: reads ? 'read' : 'want',
      ...(reads && { readCount: reads }),
      addedAt: 1000 + i,
      year: [2024, 2019, 1987, 2011, 1934, 2022, 1968, 2005][i % 8],
      ...(formats && { formats }),
      ...(pages && (formats?.[0] === 'storytel' ? { minutes: Math.round(pages * 1.75) } : { pages })),
      ...over(i),
    })
  })

describe('which shape a book gets', () => {
  it('a filled-in hardcover never becomes a soft book, a filled-in paperback never a stiff one', () => {
    for (const b of mixed(400)) {
      expect(['hardcover', 'tall']).toContain(shapeOf({ ...b, formats: ['hardcover'] }))
      expect(['hardcover', 'tall']).toContain(shapeOf({ ...b, formats: ['hardcover', 'library', 'storytel'] }))
      expect(['pocket', 'paperback']).toContain(shapeOf({ ...b, formats: ['paperback'] }))
    }
  })

  it('stands in a natural mix: each shape within its share on 400 mixed books', () => {
    const n = 400
    const wanted: Record<BookShape, [number, number]> = { pocket: [20, 30], paperback: [30, 45], hardcover: [18, 30], tall: [8, 20] }
    for (const ids of ['demo-', 'x', 'bk_']) {
      const shapes = mixed(n, undefined, ids).map(shapeOf)
      for (const s of BOOK_SHAPES) {
        const share = (shapes.filter((x) => x === s).length / n) * 100
        expect(share, `${ids} ${s}`).toBeGreaterThanOrEqual(wanted[s][0])
        expect(share, `${ids} ${s}`).toBeLessThanOrEqual(wanted[s][1])
      }
    }
  })

  it('a short book is never a tall one, a very long one never a pocket book', () => {
    for (const b of mixed(200)) {
      expect(shapeOf({ ...b, formats: undefined, pages: 150 })).not.toBe('tall')
      expect(shapeOf({ ...b, formats: undefined, pages: 700 })).not.toBe('pocket')
    }
  })

  it('bad data counts as unknown', () => {
    const plain = book({ id: 'odd' })
    expect(shapeOf({ ...plain, pages: 0, year: 0 })).toBe(shapeOf(plain))
    expect(shapeOf({ ...plain, pages: Number.NaN, year: -4 })).toBe(shapeOf(plain))
    const d = bookDims({ ...plain, pages: Number.NaN, year: 0, coverAspect: Number.NaN })
    expect([d.w, d.h, d.t].every((v) => Number.isFinite(v) && v > 0)).toBe(true)
  })

  it('neighbouring ids are not all alike', () => {
    const shapes = new Set(Array.from({ length: 26 }, (_, i) => shapeOf(book({ id: `book-${String.fromCharCode(97 + i)}` }))))
    expect(shapes.size).toBeGreaterThanOrEqual(3)
  })
})

describe('the sizes', () => {
  it('every shape stands in its own height band, and none in between', () => {
    const bodies = [...bookBodies(mixed(400)).values()]
    for (const { shape, dims } of bodies) {
      const [min, max] = SHAPE_SIZE[shape].h
      expect(dims.h).toBeGreaterThanOrEqual(min - 1e-9)
      expect(dims.h).toBeLessThanOrEqual(max + 1e-9)
    }
    const bands = BOOK_SHAPES.map((s) => SHAPE_SIZE[s].h)
    for (let i = 1; i < bands.length; i++) expect(bands[i][0] - bands[i - 1][1]).toBeGreaterThan(0.015)
  })

  it('a known cover is never stretched, and no cover sticks out of the back of the case', () => {
    for (const coverAspect of [0.6, 0.7, 0.82, 1.2])
      for (const b of mixed(120)) {
        const d = bookDims({ ...b, coverAspect }, false)
        expect(d.w / d.h).toBeCloseTo(Math.min(0.82, coverAspect), 6)
        expect(d.w).toBeLessThanOrEqual(MAX_COVER_W + 1e-9)
        // a wide, tall book gets lower, but is still the tallest kind
        if (shapeOf(b) === 'tall') expect(d.h).toBeGreaterThanOrEqual(0.335)
      }
  })

  it('average thickness stays within 5 % of before', () => {
    // mostly paperbacks, as scripts/measure-shelf.mjs --formats=mixed draws them
    const soft = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        book({ id: `demo-${i}`, pages: 120 + ((i * 53) % 600), ...(i % 4 === 0 ? { formats: ['storytel'], minutes: 200 + ((i * 37) % 900) } : { formats: [i % 7 === 0 ? 'ebook' : i % 5 === 0 ? 'hardcover' : 'paperback'] }) }),
      )
    for (const books of [mixed(150), mixed(400), soft(150), soft(400)]) {
      // the sums of before D-0158, kept here as the measure
      const before = (b: Book) => {
        const pages = b.minutes ? Math.round(b.minutes / 1.75) : (b.pages ?? 280)
        const leather = b.genres?.includes('Classics') || (b.year ?? 2000) < 1950
        const boards = leather || b.formats?.includes('hardcover') ? 0.005 : 0
        return Math.min(0.085, Math.max(0.015, 0.033 + (pages - 280) * 0.00009) + boards)
      }
      const mean = (ts: number[]) => ts.reduce((a, b) => a + b, 0) / ts.length
      const ratio = mean([...bookBodies(books).values()].map((b) => b.dims.t)) / mean(books.map(before))
      expect(ratio).toBeGreaterThan(0.95)
      expect(ratio).toBeLessThan(1.05)
    }
  })
})

describe('the same book looks the same everywhere', () => {
  const saga = (i: number, over: Partial<Book> = {}) => book({ id: `saga-${i}`, title: `Dragon Saga ${i}`, series: 'Dragon Saga', seriesIndex: i, addedAt: 5000 - i, pages: 200 + i * 90, genres: ['Fantasy'], ...over })
  const library = [...mixed(60), saga(1), saga(2, { status: 'read' }), saga(3), saga(4, { status: 'read', readCount: 3 })]
  const bodies = bookBodies(library)

  it('on All, To read and Read, with the rest of its series there or not', () => {
    const shelves = [library, library.filter((b) => b.status === 'want'), library.filter((b) => b.status === 'read'), [library.at(-1)!]]
    for (const shelf of shelves) {
      const l = computeLayout(shelf, { innerWidth: 1.1, bodies, digital: false })
      for (const b of shelf) {
        expect(l.bodies.get(b.id)).toBe(bodies.get(b.id))
        expect(l.dims.get(b.id)).toBe(bodies.get(b.id)!.dims)
      }
    }
  })

  it('a series stands at one height and shape, and a new part changes none of the books already there', () => {
    const parts = [1, 2, 3, 4].map((i) => bodies.get(`saga-${i}`)!)
    expect(new Set(parts.map((p) => p.dims.h)).size).toBe(1)
    expect(new Set(parts.map((p) => p.shape)).size).toBe(1)
    const after = bookBodies([...library, saga(5, { addedAt: 9000, pages: 900 })])
    for (const b of library) expect(after.get(b.id)).toEqual(bodies.get(b.id))
    expect(after.get('saga-5')!.dims.h).toBe(parts[0].dims.h)
  })

  it('a part with its own filled-in format keeps its binding, at the series height', () => {
    for (const lead of ['hardcover', 'paperback'] as const) {
      const other = lead === 'hardcover' ? 'paperback' : 'hardcover'
      const both = bookBodies([saga(1, { addedAt: 1, formats: [lead] }), saga(2, { addedAt: 2, formats: [other] })])
      expect(hasBoards(both.get('saga-1')!.shape)).toBe(lead === 'hardcover')
      expect(hasBoards(both.get('saga-2')!.shape)).toBe(other === 'hardcover')
      expect(both.get('saga-2')!.dims.h).toBe(both.get('saga-1')!.dims.h)
    }
  })

  it('drawing the shelf leaves every book as it was (D-0044)', () => {
    const shelf = mixed(80, (i) => (i % 10 === 0 ? { pose: 'flat' } : i % 7 === 0 ? { pose: 'faceout' } : {}))
    const before = structuredClone(shelf)
    computeLayout(shelf, { innerWidth: 0.55, bodies: bookBodies(shelf), digital: false }, undefined, undefined, { justRead: 'demo-1' })
    expect(shelf).toEqual(before)
  })
})

describe('paper, rough edges and ribbons', () => {
  it('yellowed, white or cream by the first rule that fits; a wish is always white', () => {
    expect(paperOf(book({ year: 1960 }), 'paperback')).toBe('yellowed')
    expect(paperOf(book({ year: 2000 }), 'pocket')).toBe('yellowed')
    expect(paperOf(book({ year: 2000 }), 'paperback')).toBe('cream')
    expect(paperOf(book({ status: 'read', readCount: 5 }), 'paperback')).toBe('yellowed')
    expect(paperOf(book({ genres: ['Non-fiction'] }), 'paperback')).toBe('white')
    expect(paperOf(book({ year: 1930, wish: true }), 'pocket')).toBe('white')
  })
  it('rough edges and ribbons only between boards, and only on some; never the ribbon nearest the spine colour', () => {
    const many = mixed(300)
    for (const b of many) {
      expect(roughOf(b, 'paperback') || roughOf(b, 'pocket')).toBe(false)
      expect(ribbonOf(b, 'paperback') ?? ribbonOf(b, 'pocket')).toBeUndefined()
    }
    const share = (shape: BookShape) => many.filter((b) => ribbonOf(b, shape)!.ribbon).length / many.length
    expect(share('tall')).toBeGreaterThan(share('hardcover'))
    expect(share('hardcover')).toBeGreaterThan(0.25)
    for (const [i, color] of RIBBONS.entries()) for (const b of many) expect(ribbonOf({ ...b, color }, 'tall')!.colour).not.toBe(i)
  })
})

/** Every body as a box in the shelf's plane (a leaning one by its turned outline), to find any two in one place. */
function outlines(l: ShelfLayout) {
  return [...l.slots].map(([id, s]) => {
    const f = footprint(l.dims.get(id)!, s.pose)
    const a = s.lean ?? 0
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      const x = (i * f.along) / 2
      const y = (j * f.up) / 2
      return [s.x + x * Math.cos(a) - y * Math.sin(a), s.y + x * Math.sin(a) + y * Math.cos(a)]
    })
    return { id, row: s.row, corners }
  })
}
/** Two convex outlines are apart when some side of one has the other wholly outside it. */
function apart(a: number[][], b: number[][], slack: number) {
  const outside = (p: number[][], q: number[][]) =>
    p.some((c, i) => {
      const n = p[(i + 1) % 4]
      const len = Math.hypot(n[0] - c[0], n[1] - c[1])
      const nx = (n[1] - c[1]) / len
      const ny = -(n[0] - c[0]) / len
      return q.every((v) => (v[0] - c[0]) * nx + (v[1] - c[1]) * ny >= -slack)
    })
  return outside(a, b) || outside(b, a)
}

describe('every book fits, whatever its shape', () => {
  for (const n of [150, 400])
    for (const innerWidth of [0.55, 1.1])
      it(`${n} books in a case ${innerWidth} wide: none in one place, none outside the case or through the shelf above`, () => {
        const books = mixed(n, (i) => (i % 17 === 3 || i % 17 === 4 ? { pose: 'flat' } : i % 23 === 5 ? { pose: 'faceout' } : {}))
        const l = computeLayout(books, { innerWidth, minRows: 3, digital: false }, undefined, undefined, { justRead: 'demo-2' })
        expect(l.slots.size).toBe(n)
        const all = outlines(l)
        for (const o of all) {
          for (const [x, y] of o.corners) {
            expect(Math.abs(x)).toBeLessThanOrEqual(innerWidth / 2 + 1e-6)
            const up = y - rowFloorY(o.row, l.rows)
            expect(up).toBeLessThanOrEqual(SHELF.rowHeight - SHELF.board)
            // a sagging board dips a few millimetres
            expect(up).toBeGreaterThanOrEqual(-0.0045)
          }
        }
        for (let i = 0; i < all.length; i++)
          for (let j = i + 1; j < all.length; j++) if (all[i].row === all[j].row) expect(apart(all[i].corners, all[j].corners, 0.0016), `${all[i].id} and ${all[j].id}`).toBe(true)
        // the front of the case holds every cover, and none sticks out of its back
        for (const [id, s] of l.slots) expect(s.z - footprint(l.dims.get(id)!, s.pose).deep / 2).toBeGreaterThanOrEqual(-SHELF.depth / 2 - 0.0035)
      })
})
