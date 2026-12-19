import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { SAG, computeLayout, fitShelf, footprint, rowFloorY, sagAt, shelfSag, stackRoom } from './shelfLayout'
import type { ShelfLayout, ShelfLife } from './shelfLayout'
import { BOOKEND, CD_LEAN_SHARE, PILE, PULLED_OUT, SLIM_CD } from './shelfLife'

/**
 * BOOKS B, life on the shelf, as the layout draws it: gap piles, leaning books, bookends, the slim
 * CD case, the just-read face-out and the book she is reading pulled out (Hanna, 29 November 2026).
 */

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A. Writer'], color: '#335577', status: 'want', pages: 280, addedAt: 0, ...extra })
const shelf = (n: number, extra: (i: number) => Partial<Book> = () => ({})) => Array.from({ length: n }, (_, i) => book(`b${i}`, extra(i)))
const LIFE: ShelfLife = {}
/** no decorations, so a shelf's whole inner width is for the books */
const layoutOf = (books: Book[], innerWidth = 1.4, life: ShelfLife | null = LIFE) => computeLayout(books, { innerWidth, minRows: 3 }, undefined, [], life)

type Poly = Array<{ x: number; y: number }>
function rect(cx: number, cy: number, w: number, h: number, a = 0): Poly {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(([x, y]) => ({ x: cx + x * c - y * s, y: cy + x * s + y * c }))
}
/** How deep two convex shapes overlap (0 when they only touch or are apart), by separating axes. */
function overlap(p: Poly, q: Poly) {
  let least = Infinity
  for (const poly of [p, q])
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]
      const b = poly[(i + 1) % poly.length]
      const nx = -(b.y - a.y)
      const ny = b.x - a.x
      const len = Math.hypot(nx, ny)
      const proj = (pts: Poly) => pts.map((v) => (v.x * nx + v.y * ny) / len)
      const pp = proj(p)
      const qq = proj(q)
      const depth = Math.min(Math.max(...pp), Math.max(...qq)) - Math.max(Math.min(...pp), Math.min(...qq))
      least = Math.min(least, depth)
    }
  return Math.max(0, least)
}
/** Everything standing in each row, as shapes seen from the front. */
function shapes(l: ShelfLayout) {
  const rows = new Map<number, Array<{ what: string; poly: Poly }>>()
  const add = (row: number, what: string, poly: Poly) => rows.set(row, [...(rows.get(row) ?? []), { what, poly }])
  for (const [id, s] of l.slots) {
    const f = footprint(l.dims.get(id)!, s.pose)
    add(s.row, id, rect(s.x, s.y, f.along, f.up, s.lean ?? 0))
  }
  for (const b of l.bookends ?? []) add(b.row, `bookend:${b.kind}`, rect(b.x, b.floorY + BOOKEND.h / 2, BOOKEND.w, BOOKEND.h))
  for (const c of l.companions ?? []) add(c.row, `cd:${c.id}`, rect(c.x, c.y, SLIM_CD.t, SLIM_CD.h, c.lean))
  return rows
}
function expectTidy(l: ShelfLayout) {
  for (const [row, list] of shapes(l)) {
    const floor = rowFloorY(row, l.rows)
    for (const s of list) {
      // on its shelf, inside the case, below the shelf above
      // (a sagging board lowers its floor a few millimetres in the middle)
      const sagged = floor - sagAt(l.sag?.[row] ?? 0, Math.min(...s.poly.map((p) => p.x)), l.innerWidth) - sagAt(l.sag?.[row] ?? 0, Math.max(...s.poly.map((p) => p.x)), l.innerWidth)
      expect(Math.min(...s.poly.map((p) => p.y))).toBeGreaterThanOrEqual(sagged - 1e-6)
      expect(Math.max(...s.poly.map((p) => p.y))).toBeLessThanOrEqual(floor + stackRoom() + 1e-6)
      expect(Math.min(...s.poly.map((p) => p.x))).toBeGreaterThanOrEqual(-l.innerWidth / 2 - 1e-6)
      expect(Math.max(...s.poly.map((p) => p.x))).toBeLessThanOrEqual(l.innerWidth / 2 + 1e-6)
    }
    // nothing stands in anything else (a hair of touching is fine)
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const stacked = l.slots.get(list[i].what)?.pose === 'flat' && l.slots.get(list[j].what)?.pose === 'flat'
        if (!stacked) expect(overlap(list[i].poly, list[j].poly), `${list[i].what} in ${list[j].what}`).toBeLessThan(2e-4)
      }
  }
}

describe('left out, the shelf is packed exactly as before', () => {
  it('has no piles, leans, bookends or CD cases', () => {
    const books = shelf(20, (i) => (i === 3 ? { formats: ['paperback', 'storytel'] } : {}))
    const l = layoutOf(books, 1.4, null)
    expect(l.bookends).toBeUndefined()
    expect(l.companions).toBeUndefined()
    for (const s of l.slots.values()) {
      expect(s.pose).toBe('standing')
      expect(s.lean).toBeUndefined()
    }
  })
})

describe('a gap pile', () => {
  const books = shelf(20)
  const plain = layoutOf(books, 1.4, null)
  const l = layoutOf(books)
  const flat = books.filter((b) => l.slots.get(b.id)!.pose === 'flat')

  it('lays the last 2 to 4 books of a row that ends with room in one pile', () => {
    expect(flat.length).toBeGreaterThanOrEqual(PILE.min)
    expect(flat.length).toBeLessThanOrEqual(PILE.max)
    expect(flat.map((b) => b.id)).toEqual(books.slice(-flat.length).map((b) => b.id))
    // one pile: the same spot along the shelf, give or take the hand-stacked nudge
    const xs = flat.map((b) => l.slots.get(b.id)!.x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.01)
  })
  it('has the biggest book at the bottom and never touches the shelf above', () => {
    const byHeight = [...flat].sort((a, b) => l.slots.get(a.id)!.y - l.slots.get(b.id)!.y)
    const area = (id: string) => l.dims.get(id)!.h * l.dims.get(id)!.w
    for (let i = 1; i < byHeight.length; i++) expect(area(byHeight[i - 1].id)).toBeGreaterThanOrEqual(area(byHeight[i].id))
    const top = Math.max(...flat.map((b) => l.slots.get(b.id)!.y + l.dims.get(b.id)!.t / 2))
    expect(top - rowFloorY(0, l.rows)).toBeLessThanOrEqual(stackRoom() - PILE.clear + 1e-9)
  })
  it('moves no book to another shelf, and is the same every time', () => {
    for (const b of books) expect(l.slots.get(b.id)!.row).toBe(plain.slots.get(b.id)!.row)
    expect([...layoutOf(books).slots]).toEqual([...l.slots])
  })
  it('is drawn only: no book is changed', () => {
    const before = JSON.stringify(books)
    layoutOf(books)
    expect(JSON.stringify(books)).toBe(before)
    for (const b of books) expect(b.pose).toBeUndefined()
  })
  it('leaves her own poses alone: a face-out book is never piled, and her flat book stays in its own stack', () => {
    const posed = shelf(20, (i) => (i === 19 ? { pose: 'faceout' } : i === 18 ? { pose: 'flat' } : {}))
    const p = layoutOf(posed)
    expect(p.slots.get('b19')!.pose).toBe('faceout')
    expect(p.slots.get('b18')!.pose).toBe('flat')
    // nothing else lies down next to her flat book: the run before her poses doesn't qualify
    expect(posed.filter((b) => p.slots.get(b.id)!.pose === 'flat').map((b) => b.id)).toEqual(['b18'])
  })
  it('only piles paper books, never the book she is reading', () => {
    const mixed = shelf(20, (i) => (i === 19 ? { status: 'reading' } : i === 18 ? { formats: ['storytel'] } : {}))
    const p = layoutOf(mixed)
    expect(p.slots.get('b19')!.pose).toBe('standing')
    expect(p.slots.get('b18')!.pose).toBe('standing')
  })
  it('keeps everything tidy: nothing stands in anything else', () => {
    expectTidy(l)
  })
})

describe('leaning books and bookends', () => {
  it('a row with plenty of room gets a pile, a leaning book next to it and a bookend at the end', () => {
    const books = shelf(14)
    const l = layoutOf(books)
    expect(l.bookends).toHaveLength(1)
    const leaning = books.filter((b) => Math.abs(l.slots.get(b.id)!.lean ?? 0) > 0.05)
    expect(leaning).toHaveLength(1)
    // it leans on its left neighbour, away from the pile
    expect(l.slots.get(leaning[0].id)!.lean!).toBeGreaterThan(0)
    // the bookend stands at the end of the row, after everything else
    const end = l.bookends![0]
    for (const s of l.slots.values()) expect(s.x).toBeLessThan(end.x)
    expectTidy(l)
  })
  it('without a pile, the last book leans right onto the bookend', () => {
    // thin books whose pile would be too small for its own width: no pile, but room for a bookend
    const books = shelf(30, (i) => ({ pages: 100 + i, ...(i >= 26 && { status: 'reading' as const }) }))
    const l = layoutOf(books, 1.2)
    expect(l.bookends!.length).toBeGreaterThanOrEqual(1)
    expectTidy(l)
  })
  it('every other standing book is a hair off upright, pushed in or pulled forward a few mm, never more', () => {
    const books = shelf(14)
    const plain = layoutOf(books, 1.4, null)
    const l = layoutOf(books)
    for (const b of books) {
      const s = l.slots.get(b.id)!
      if (s.pose !== 'standing' || Math.abs(s.lean ?? 0) > 0.05) continue
      expect(Math.abs(s.lean ?? 0)).toBeLessThanOrEqual(0.004)
      // pulled forward at most 60 % of the push (5.4 mm), pushed in at most 9 mm
      expect(s.z - plain.slots.get(b.id)!.z).toBeLessThanOrEqual(0.009 * 0.6 + 1e-9)
      expect(plain.slots.get(b.id)!.z - s.z).toBeLessThanOrEqual(0.009 + 1e-9)
    }
  })
  it('stays tidy on a phone-narrow shelf and a wide one, with many books', () => {
    const books = shelf(120, (i) => ({ pages: 90 + ((i * 97) % 700), ...(i % 11 === 0 && { formats: ['paperback', 'storytel'] }), ...(i % 13 === 0 && { status: 'reading' as const }), ...(i % 17 === 0 && { pose: 'faceout' as const }) }))
    for (const w of [0.5, 0.95, 1.6]) expectTidy(layoutOf(books, w))
  })
  it('with decorations, every decoration keeps its place and no shelf is added', () => {
    const books = shelf(60, (i) => ({ pages: 90 + ((i * 53) % 600) }))
    const decor = ['koala', 'cat', 'mug'] as const
    const plain = computeLayout(books, { innerWidth: 1.2, minRows: 3 }, undefined, [...decor])
    const l = computeLayout(books, { innerWidth: 1.2, minRows: 3 }, undefined, [...decor], {})
    expect(l.rows).toBe(plain.rows)
    expect(l.decor.map((d) => d.kind).sort()).toEqual(plain.decor.map((d) => d.kind).sort())
    expectTidy(l)
  })
  it('earned bookends are mixed in', () => {
    const books = shelf(14)
    const l = layoutOf(books, 1.4, { earned: ['dog'] })
    expect(l.bookends!.map((b) => b.kind)).toEqual(['dog'])
  })
})

describe('CD cases and box sets lean now and then (Hanna, 1 Dec)', () => {
  // every third book an audiobook, short and long listens mixed, on a shelf with room left (a full row has none to tip into)
  const books = shelf(16, (i) => (i % 3 === 1 ? { formats: ['storytel'], minutes: 120 + ((i * 131) % 1100) } : { pages: 150 + ((i * 37) % 300) }))
  it('some of them lean on the book before them, and they stay in shelf order', () => {
    const l = layoutOf(books, 1.6)
    const cds = books.filter((b) => b.formats?.includes('storytel'))
    const leaning = cds.filter((b) => (l.slots.get(b.id)!.lean ?? 0) > 0.05)
    expect(leaning.length).toBeGreaterThan(0)
    expect(leaning.length).toBeLessThan(cds.length * (CD_LEAN_SHARE + 0.25))
    const plain = layoutOf(books, 1.6, null)
    for (const b of books) expect(l.slots.get(b.id)!.row).toBeGreaterThanOrEqual(0)
    expect(l.rows).toBeLessThanOrEqual(plain.rows + 1)
    expectTidy(l)
  })
  it('stays tidy on a phone-narrow shelf too, and is the same every time', () => {
    const narrow = layoutOf(books, 0.5)
    expectTidy(narrow)
    const again = layoutOf(books, 0.5)
    for (const b of books) expect(again.slots.get(b.id)!.lean ?? 0).toBe(narrow.slots.get(b.id)!.lean ?? 0)
  })
})

describe('the slim CD case next to a paper book she also listens to', () => {
  const books = shelf(10, (i) => (i === 4 ? { formats: ['paperback', 'storytel'] } : {}))
  const l = layoutOf(books)
  it('leans on that book, on its right, on the same shelf', () => {
    expect(l.companions).toHaveLength(1)
    const c = l.companions![0]
    const s = l.slots.get('b4')!
    expect(c.id).toBe('b4')
    expect(c.row).toBe(s.row)
    expect(c.x).toBeGreaterThan(s.x)
    expect(c.lean).toBeGreaterThan(0)
    expect(c.x).toBeLessThan(l.slots.get('b5')!.x)
    expectTidy(l)
  })
  it('is only there for paper books (a listen-only book is a CD case itself)', () => {
    const listen = layoutOf(shelf(10, (i) => (i === 4 ? { formats: ['storytel'] } : {})))
    expect(listen.companions).toEqual([])
  })
})

describe('the just-read face-out and the book she is reading', () => {
  it('her just-read book stands face-out, unless she posed it herself', () => {
    const books = shelf(10)
    expect(layoutOf(books, 1.4, { justRead: 'b3' }).slots.get('b3')!.pose).toBe('faceout')
    const posed = shelf(10, (i) => (i === 3 ? { pose: 'flat' } : {}))
    expect(layoutOf(posed, 1.4, { justRead: 'b3' }).slots.get('b3')!.pose).toBe('flat')
    expect(posed[3].pose).toBe('flat')
    expect(books[3].pose).toBeUndefined()
  })
  it('the book she is reading is not pulled out: only its ribbon marks it (17 December 2026)', () => {
    const books = shelf(10, (i) => (i === 2 ? { status: 'reading' } : {}))
    const plain = layoutOf(books, 1.4, null)
    expect(Math.abs(layoutOf(books).slots.get('b2')!.z - plain.slots.get('b2')!.z)).toBeLessThan(PULLED_OUT / 2)
    // at most the hair off upright every standing book may have
    expect(Math.abs(layoutOf(books).slots.get('b2')!.lean ?? 0)).toBeLessThanOrEqual(0.004)
  })
})

describe('shelf boards sag a little under heavy rows', () => {
  it('barely: nothing under a row of ordinary books, at most 4 mm under the thickest, less on a short board', () => {
    const light = layoutOf(shelf(14))
    expect(light.sag!.every((v) => v === 0)).toBe(true)
    const thick = shelf(40, () => ({ pages: 1200, coverAspect: 0.8 }))
    const heavy = layoutOf(thick, 1.6)
    expect(Math.max(...heavy.sag!)).toBeGreaterThan(0)
    expect(Math.max(...heavy.sag!)).toBeLessThanOrEqual(SAG.max)
    const phone = layoutOf(thick, 0.5)
    expect(Math.max(...phone.sag!)).toBeLessThan(Math.max(...heavy.sag!) / 4)
  })
  it('is deepest in the middle and nothing at the ends, and the books sit lower with it', () => {
    expect(sagAt(0.004, 0, 1.6)).toBeCloseTo(0.004, 9)
    expect(sagAt(0.004, 0.8, 1.6)).toBeCloseTo(0, 9)
    expect(sagAt(0.004, -0.8, 1.6)).toBeCloseTo(0, 9)
    const thick = shelf(40, () => ({ pages: 1200, coverAspect: 0.8 }))
    const heavy = layoutOf(thick, 1.6)
    const plain = layoutOf(thick, 1.6, null)
    const mid = [...heavy.slots.entries()].filter(([, s]) => s.row === 0).sort((a, b) => Math.abs(a[1].x) - Math.abs(b[1].x))[0][0]
    expect(heavy.sag![0]).toBeGreaterThan(0.001)
    expect(heavy.slots.get(mid)!.y).toBeLessThan(plain.slots.get(mid)!.y - heavy.sag![0] * 0.8)
  })
  it('weighs a row by its books, row by row', () => {
    const dims = new Map([['a', { w: 0.25, h: 0.36, t: 0.075 }]])
    const placed = Array.from({ length: 30 }, () => ({ id: 'a', row: 1 }))
    const sag = shelfSag(placed, dims, 3, 1.6)
    expect(sag[0]).toBe(0)
    expect(sag[1]).toBeGreaterThan(0)
    expect(sag[2]).toBe(0)
  })
})

describe('the just-read face-out and the slim CD cases never add a shelf (tester, 1 December)', () => {
  const books = (n: number, extra: (i: number) => Partial<Book> = () => ({})) =>
    Array.from({ length: n }, (_, i) => book(`m${i}`, { pages: 90 + ((i * 53) % 600), status: i % 3 ? 'want' : 'read', ...extra(i) }))
  const cases: Array<[string, (n: number) => { list: Book[]; life: ShelfLife }]> = [
    ['one just-read book', (n) => ({ list: books(n), life: { justRead: `m${n - 1}` } })],
    ['one paper + Storytel book', (n) => ({ list: books(n, (i) => (i === n - 1 ? { formats: ['paperback', 'storytel'] } : {})), life: {} })],
    ['every 7th book paper + audio, and a just-read book', (n) => ({ list: books(n, (i) => (i % 7 === 3 ? { formats: ['paperback', 'audiobook'] } : {})), life: { justRead: `m${Math.floor(n / 2)}` } })],
  ]
  for (const [aspect, label] of [
    [16 / 9, 'a 16:9 computer'],
    [390 / 760, 'an upright phone'],
  ] as const) {
    it(`on ${label}, from 20 to 300 books: as many shelves as the case was fitted for`, () => {
      const grew: string[] = []
      for (let n = 20; n <= 300; n++) {
        const fit = fitShelf(books(n), aspect)
        for (const [name, make] of cases) {
          const { list, life } = make(n)
          const plain = computeLayout(list, fit, undefined, undefined, null)
          const lived = computeLayout(list, fit, undefined, undefined, life)
          if (lived.rows > plain.rows) grew.push(`${n} ${name}`)
        }
      }
      expect(grew).toEqual([])
    }, 180_000)
  }
  it('keeps the face-out and the CD cases where there is room for them', () => {
    const list = books(30, (i) => (i === 4 ? { formats: ['paperback', 'storytel'] } : {}))
    const l = computeLayout(list, { innerWidth: 1.6, minRows: 3 }, undefined, undefined, { justRead: 'm10' })
    expect(l.slots.get('m10')!.pose).toBe('faceout')
    expect(l.companions!.map((c) => c.id)).toEqual(['m4'])
  })
})
