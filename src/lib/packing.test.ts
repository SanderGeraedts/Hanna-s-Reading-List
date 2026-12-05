import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { allIn, booksOfMonth, cleanPack, fits, hintFor, makeBox, mergePack, monthLabel, monthsToPack, packMonth, packToSaveBack, readyMonths, sizeOf, thickness } from './packing'
import type { Spot } from './packing'
import { cleanExtras, extrasEntry } from './extras'

const book = (id: string, finished: string[], pages?: number): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished, ...(pages && { pages }) })

/** Every cell of the box covered exactly once by the solution. */
function coverage(box: ReturnType<typeof makeBox>) {
  const cells = new Array(box.w * box.h).fill(0)
  for (const p of box.pieces) {
    const s = box.solution[p.id]
    const { w, h } = sizeOf(p, s.r)
    for (let y = s.y; y < s.y + h; y++) for (let x = s.x; x < s.x + w; x++) cells[y * box.w + x]++
  }
  return cells
}

describe('which months (Hanna, 5 Dec 2026)', () => {
  const books = [book('a', ['2026-10-03', '2026-11-20']), book('b', ['2026-11-02']), book('c', ['2026-12-01'])]
  it('a month is ready from the 1st of the next; earlier months too', () => {
    expect(readyMonths(books, '2026-12-05')).toEqual(['2026-10', '2026-11'])
    expect(readyMonths(books, '2026-11-30')).toEqual(['2026-10'])
    expect(monthsToPack(books, '2026-12-05', ['2026-10'])).toEqual(['2026-11'])
  })
  it("a month's books, each once, oldest finish first", () => {
    expect(booksOfMonth(books, '2026-11').map((b) => b.id)).toEqual(['b', 'a'])
  })
  it('labels the box', () => {
    expect(monthLabel('2026-11')).toBe('November 2026')
  })
  it('a thicker book for more pages', () => {
    expect([thickness(undefined), thickness(200), thickness(500), thickness(900)]).toEqual([1, 1, 2, 3])
  })
})

describe('the box always fits, snugly', () => {
  for (const n of [1, 2, 3, 5, 8, 12, 20]) {
    it(`${n} books: every cell covered exactly once`, () => {
      const books = Array.from({ length: n }, (_, i) => book(`k${i}`, ['2026-11-10'], [120, 380, 520, 800][i % 4]))
      const box = makeBox(books, '2026-11')
      expect(coverage(box).every((c) => c === 1)).toBe(true)
      expect(box.pieces.filter((p) => p.kind === 'book')).toHaveLength(n)
      // about square: no box more than three times as wide as high or the other way round
      expect(Math.max(box.w / box.h, box.h / box.w)).toBeLessThanOrEqual(3)
      // the solution places every piece legally, one by one
      const placed: Record<string, Spot> = {}
      for (const p of box.pieces) {
        expect(fits(box, placed, p.id, box.solution[p.id])).toBe(true)
        placed[p.id] = box.solution[p.id]
      }
      expect(allIn(box, placed)).toBe(true)
    })
  }
  it('the same month and books give the same box', () => {
    const books = [book('a', ['2026-11-01'], 300), book('b', ['2026-11-02'], 600)]
    expect(makeBox(books, '2026-11')).toEqual(makeBox(books, '2026-11'))
  })
  it('a book piece carries its colour and title', () => {
    const box = makeBox([book('a', ['2026-11-01'], 300)], '2026-11')
    const p = box.pieces.find((x) => x.kind === 'book')!
    expect(p).toMatchObject({ label: 'Book a', colour: '#88aacc', bookId: 'a' })
  })
})

describe('placing', () => {
  const box = makeBox([book('a', ['2026-11-01'], 300), book('b', ['2026-11-02'], 600), book('c', ['2026-11-03'])], '2026-11')
  it('not outside the box, not over another piece', () => {
    const p = box.pieces[0]
    expect(fits(box, {}, p.id, { x: box.w, y: 0, r: false })).toBe(false)
    expect(fits(box, {}, p.id, { x: -1, y: 0, r: false })).toBe(false)
    const other = box.pieces[1]
    const placed = { [other.id]: { x: 0, y: 0, r: false } }
    expect(fits(box, placed, p.id, { x: 0, y: 0, r: false })).toBe(false)
  })
  it('the hint names a piece and a spot where it fits', () => {
    const h = hintFor(box, {})!
    expect(fits(box, {}, h.id, h.spot)).toBe(true)
  })
})

describe('saved with her shelf', () => {
  it('packed months: cleaned, a union of both devices', () => {
    expect(cleanPack(['2026-11', 'x', '2026-13', '2026-10', '2026-11'])).toEqual(['2026-10', '2026-11'])
    expect(cleanPack([])).toBeUndefined()
    expect(mergePack(['2026-10'], ['2026-11'])).toEqual(['2026-10', '2026-11'])
    expect(packToSaveBack(['2026-10'], ['2026-10', '2026-11'])).toEqual(['2026-10', '2026-11'])
    expect(packToSaveBack(['2026-10', '2026-11'], ['2026-10'])).toBeUndefined()
    expect(packMonth(undefined, '2026-11')).toEqual(['2026-11'])
  })
  it('rides in the extras entry', () => {
    const back = cleanExtras(extrasEntry({ pack: ['2026-11'] }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(back.pack).toEqual(['2026-11'])
  })
})
