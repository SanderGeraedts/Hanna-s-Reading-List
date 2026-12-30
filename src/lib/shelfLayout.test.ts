import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { bookDims, caseHeightOf, computeLayout, crownHeight, fitShelf, rowFloorY, rowTopY, SHELF, shelfFitFor, topGap } from './shelfLayout'
import { AVG_SPINE, BOOKS_PER_SHELF } from './tallCase'
import { arrangementSeparators } from './separators'

const book = (id: string, title: string, extra: Partial<Book> = {}): Book => ({
  id,
  title,
  authors: ['Rick Riordan'],
  color: '#335577',
  status: 'want',
  addedAt: 0,
  ...extra,
})

describe('books in a series are the same height (#20)', () => {
  const shelf = [
    book('pj1', 'Percy Jackson, Teil 1: Diebe im Olymp'),
    book('pj2', 'Percy Jackson, Teil 2: Im Bann des Zyklopen', { coverAspect: 0.7 }),
    book('pj3', 'Percy Jackson, Teil 3: Der Fluch des Titanen'),
    book('kc1', 'Die Kane-Chroniken 1: Die rote Pyramide'),
    book('kc2', 'Die Kane-Chroniken 2: Der Feuerthron'),
    book('solo', 'Something on its own', { authors: ['Someone'] }),
    book('typed1', 'Erster Band', { authors: ['A. Autor'], series: 'Meine Reihe', seriesIndex: 1 }),
    book('typed2', 'Zweiter Band', { authors: ['A. Autor'], series: 'Meine Reihe', seriesIndex: 2 }),
  ]
  const { dims } = computeLayout(shelf)
  const h = (id: string) => dims.get(id)!.h

  it('gives every book of a series the same height', () => {
    expect(h('pj2')).toBe(h('pj1'))
    expect(h('pj3')).toBe(h('pj1'))
    expect(h('kc2')).toBe(h('kc1'))
    expect(h('typed2')).toBe(h('typed1'))
  })

  it('still varies between series, and keeps the width from the cover', () => {
    expect(new Set([h('pj1'), h('kc1'), h('typed1')]).size).toBe(3)
    expect(dims.get('pj2')!.w).not.toBe(dims.get('pj1')!.w)
  })

  it("leaves a book that isn't in a series as it was", () => {
    expect(h('solo')).toBe(bookDims(shelf[5]).h)
  })
})

describe('a gold sign for a series that is all read (#18)', () => {
  const read = { status: 'read' as const }
  const pj = (n: number, extra: Partial<Book> = {}) => book(`pj${n}`, `Percy Jackson, Teil ${n}: Band ${n}`, extra)
  const kc = (n: number, extra: Partial<Book> = {}) => book(`kc${n}`, `Die Kane-Chroniken ${n}: Band ${n}`, extra)
  const flags = (shelf: Book[]) =>
    Object.fromEntries([...arrangementSeparators(shelf, 'series').values()].map((d) => [d.label, !!d.complete]))

  it('marks a series whose books on the shelf are all read', () => {
    const shelf = [pj(1, read), pj(2, read), kc(1, read), kc(2), book('solo', 'Alone', { ...read, authors: ['X'] })]
    expect(flags(shelf)).toEqual({ 'Percy Jackson': true, 'Die Kane-Chroniken': false, Standalone: false })
  })

  it('only counts the books on the shelf, and needs at least two', () => {
    // a single read book is no series, so no nook of its own
    expect(flags([pj(1, read), kc(1, read), kc(2, read)])).toEqual({ Standalone: false, 'Die Kane-Chroniken': true })
  })
})

describe('the computer bookcase keeps its width and grows taller (D-0134, replacing #39’s widening)', () => {
  const many = (count: number) =>
    Array.from({ length: count }, (_, i) => book(`m${i}`, `Book number ${i}`, { authors: [`Author ${i % 37}`], pages: 280 }))

  it('is the same width for a small shelf and a full library: more books add shelves, never width', () => {
    const small = fitShelf(many(12), 16 / 9, new Map(), true, 1920)
    const full = fitShelf(many(220), 16 / 9, new Map(), true, 1920)
    expect(full).toEqual(small)
    expect(computeLayout(many(220), full).rows).toBeGreaterThan(computeLayout(many(12), small).rows)
    expect(computeLayout(many(220), full).caseWidth).toBe(computeLayout(many(12), small).caseWidth)
  })

  it('takes about 25 to 30 average books a shelf', () => {
    for (const w of [1024, 1280, 1440, 1920, 2560, 3440]) {
      const { innerWidth } = fitShelf(many(1), 16 / 9, new Map(), true, w)
      const perShelf = innerWidth / AVG_SPINE
      expect(perShelf, `${w} px`).toBeGreaterThanOrEqual(BOOKS_PER_SHELF.min - 1)
      expect(perShelf, `${w} px`).toBeLessThanOrEqual(BOOKS_PER_SHELF.max + 1)
    }
  })

  it('a full library of average books fills about 25 to 30 a shelf', () => {
    const fit = fitShelf(many(280), 16 / 9, new Map(), true, 1920)
    const { rows } = computeLayout(many(280), fit)
    // a little less than the width allows: every shelf keeps a little room at its end
    expect(280 / rows).toBeGreaterThan(BOOKS_PER_SHELF.min - 5)
    expect(280 / rows).toBeLessThanOrEqual(BOOKS_PER_SHELF.max + 1)
  })

  it('leaves phones held upright alone', () => {
    expect(fitShelf(many(220), 9 / 19)).toEqual(shelfFitFor(9 / 19))
  })
})

describe("the shelf-pet's spot (T-0033 §8a, §13)", () => {
  it('always lands on the top row at the right-hand end', () => {
    for (const n of [0, 5, 60, 200]) {
      const books = Array.from({ length: n }, (_, i) => book(`b${i}`, `Book ${i}`))
      const { decor, innerWidth } = computeLayout(books, {}, new Map(), ['shelf-pet', 'koala', 'cat'])
      const pet = decor.find((d) => d.kind === 'shelf-pet')
      expect(pet).toBeDefined()
      expect(pet!.row).toBe(0)
      // on the right half of the top row
      expect(pet!.x).toBeGreaterThan(0)
      expect(pet!.x).toBeLessThanOrEqual(innerWidth / 2)
    }
  })

  it('never overlaps a book on an empty, mid-full and nearly full shelf', () => {
    for (const n of [0, 30, 150]) {
      const books = Array.from({ length: n }, (_, i) => book(`b${i}`, `Book ${i}`))
      const layout = computeLayout(books, {}, new Map(), ['shelf-pet', 'koala'])
      const pet = layout.decor.find((d) => d.kind === 'shelf-pet')!
      const petLeft = pet.x - 0.17 / 2
      const petRight = pet.x + 0.17 / 2
      for (const b of books) {
        const slot = layout.slots.get(b.id)!
        if (slot.row !== 0) continue
        const d = layout.dims.get(b.id)!
        const bookRight = slot.x + d.t / 2
        const bookLeft = slot.x - d.t / 2
        expect(bookRight).toBeLessThanOrEqual(petLeft + 1e-6)
        expect(bookLeft).toBeLessThanOrEqual(petRight)
      }
    }
  })
})

describe('decorations: at most one per shelf, the koala always there', () => {
  it('never puts two decorations on the same shelf', () => {
    for (const n of [0, 5, 30]) {
      const books = Array.from({ length: n }, (_, i) => book(`b${i}`, `Book ${i}`))
      const { decor } = computeLayout(books)
      const rows = decor.map((d) => d.row)
      expect(new Set(rows).size).toBe(rows.length)
      expect(decor.some((d) => d.kind === 'koala')).toBe(true)
    }
  })

  it('keeps a spot for a decoration on every shelf, even when the shelves are full', () => {
    const books = Array.from({ length: 200 }, (_, i) => book(`b${i}`, `Book ${i}`))
    const { decor } = computeLayout(books)
    expect(decor.map((d) => d.kind).slice(0, 4)).toEqual(['koala', 'cat', 'mug', 'ivy'])
    expect(decor.map((d) => d.row).slice(0, 4)).toEqual([0, 1, 2, 3])
  })
})

describe('on a phone the header covers no books (#181)', () => {
  // a phone held upright, 390 x 844 CSS px, framed to the case's width
  const heightPx = 844
  const viewH = 2.6
  const worldPerPx = viewH / heightPx

  it('keeps the crown and the top shelf below a tall header (title, buttons and tabs)', () => {
    const headerPx = 170
    const gap = topGap(viewH, worldPerPx, headerPx)
    // what the header covers, plus the crown on top of the case
    expect(gap).toBeGreaterThanOrEqual(headerPx * worldPerPx + crownHeight(false))
    // the old fixed 14 % left the top of the case under such a header
    expect(viewH * 0.14).toBeLessThan(headerPx * worldPerPx + crownHeight(false))
  })

  it('leaves desktops (no header height given) as before', () => {
    expect(topGap(viewH, worldPerPx, 0)).toBeCloseTo(viewH * 0.14)
  })

  it('never comes closer to the top than before', () => {
    expect(topGap(viewH, worldPerPx, 10)).toBeCloseTo(viewH * 0.14)
  })
})

describe('the plinth and the crown (T-0285)', () => {
  it('every shelf stands on the plinth, one shelf height apart, and the case ends a board above the top one', () => {
    for (const rows of [1, 3, 9]) {
      expect(rowFloorY(rows - 1, rows)).toBeCloseTo(SHELF.base + SHELF.board, 9)
      for (let r = 1; r < rows; r++) expect(rowFloorY(r - 1, rows) - rowFloorY(r, rows)).toBeCloseTo(SHELF.rowHeight, 9)
      expect(rowTopY(0, rows)).toBeCloseTo(caseHeightOf(rows) - SHELF.board, 9)
    }
    expect(computeLayout([], { innerWidth: 0.95, minRows: 4 }).caseHeight).toBeCloseTo(caseHeightOf(4), 9)
  })

  it('the computer’s cornice is higher than the phone’s crown', () => {
    expect(crownHeight(true)).toBe(0.17)
    expect(crownHeight(false)).toBe(0.08)
  })
})
