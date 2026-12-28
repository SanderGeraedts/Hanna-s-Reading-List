import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { feltOf } from './nookQuilt'
import { DAY_SHAPES, PASTELS, SLEEP_FILLS, SLEEP_LID, finishIn, finishedLabel, jarOf, jarSize, jarsIn, shelvesOf, shopYearList, shopYears, starRow, sweetColour, sweetsOf } from './sweetShop'

/** 🍭 The Sweet shop (T-0265): years, jar sizes and the sweet mix, all from her books. */

const b = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, ...extra })

describe('year grouping', () => {
  const books = [
    b('a', { finished: ['2026-03-01'] }),
    b('b', { finished: ['2024-07-01', '2026-01-15'] }),
    b('c', { finished: ['2026-03-01'] }),
    b('d', { status: 'reading' }),
    b('e', { finished: ['2025-12-31'] }),
  ]

  it('a jar for every book finished in the year, in finish order (then by title)', () => {
    expect(jarsIn(books, 2026).map((j) => j.book.id)).toEqual(['b', 'a', 'c'])
    expect(jarsIn(books, 2026)[0].day).toBe('2026-01-15')
    expect(jarsIn(books, 2025).map((j) => j.book.id)).toEqual(['e'])
    expect(jarsIn(books, 2023)).toEqual([])
  })

  it('a book finished twice in a year is one jar, on its first finish', () => {
    expect(finishIn(b('x', { finished: ['2026-09-01', '2026-02-02'] }), 2026)).toBe('2026-02-02')
    expect(jarsIn([b('x', { finished: ['2026-09-01', '2026-02-02'] })], 2026)).toHaveLength(1)
  })

  it('the arrows go through the years with a finish, plus the year it opens on', () => {
    expect(shopYears(books)).toEqual([2024, 2025, 2026])
    expect(shopYearList(books, 2027)).toEqual([2024, 2025, 2026, 2027])
    expect(shopYearList([], 2026)).toEqual([2026])
  })
})

describe('jar size', () => {
  it('4 sizes by pages', () => {
    expect(jarSize(b('s', { pages: 150 }))).toBe('S')
    expect(jarSize(b('m', { pages: 200 }))).toBe('M')
    expect(jarSize(b('l', { pages: 350 }))).toBe('L')
    expect(jarSize(b('xl', { pages: 500 }))).toBe('XL')
  })

  it('an audiobook by its length', () => {
    // 1.75 minutes a page: 140 minutes is 80 pages, 1,000 minutes about 571
    expect(jarSize(b('a1', { formats: ['audiobook'], minutes: 140, pages: 900 }))).toBe('S')
    expect(jarSize(b('a2', { formats: ['audiobook'], minutes: 1000 }))).toBe('XL')
  })

  it('no pages or length: the second size', () => {
    expect(jarSize(b('none'))).toBe('M')
    expect(jarSize(b('audio', { formats: ['audiobook'] }))).toBe('M')
  })
})

describe('sweet mix', () => {
  it('the same book id gives the same mix', () => {
    expect(sweetsOf(b('same', { pages: 300 }))).toEqual(sweetsOf(b('same', { pages: 300 })))
    expect(sweetsOf(b('one'))).not.toEqual(sweetsOf(b('two')))
  })

  it('day reads mix the five shapes, in shades of the softened cover colour', () => {
    const sweets = sweetsOf(b('mix', { pages: 600 }))
    expect(sweets.length).toBeGreaterThan(8)
    for (const s of sweets) expect(DAY_SHAPES).toContain(s.shape)
    expect(new Set(sweets.map((s) => s.shape)).size).toBeGreaterThan(2)
    expect(sweetColour(b('c', { color: '#4f7cac' }))).toBe(feltOf('#4f7cac'))
    expect(jarOf(b('c', { color: '#4f7cac' }), '2026-01-01').lid).toBe(feltOf('#4f7cac'))
  })

  it('a pastel without a cover colour', () => {
    expect(PASTELS).toContain(sweetColour(b('p', { color: '' })))
    expect(PASTELS).toContain(sweetColour(b('p', { color: 'not a colour' })))
  })

  it('sweets fill the lower part of the jar, inside its walls', () => {
    for (const s of sweetsOf(b('fill', { pages: 400 }))) {
      expect(s.x).toBeGreaterThanOrEqual(0)
      expect(s.x).toBeLessThanOrEqual(1)
      expect(s.y).toBeLessThanOrEqual(0.9)
    }
  })

  it('a book in a series marked as a sleep read gets a sleep jar too (Hanna, 28 Dec)', () => {
    const fin = (id: string, extra: Partial<Book>) => b(id, { pages: 300, finished: ['2026-03-01'], ...extra })
    const books = [fin('s1', { series: 'Moon', seriesIndex: 1, sleepSeries: 'moon' }), fin('s2', { series: 'Moon', seriesIndex: 2 }), fin('d', {})]
    const jars = jarsIn(books, 2026)
    expect(Object.fromEntries(jars.map((j) => [j.book.id, j.sleep]))).toEqual({ s1: true, s2: true, d: false })
    expect(jars.find((j) => j.book.id === 's2')).toMatchObject({ lid: SLEEP_LID })
    expect(jars.find((j) => j.book.id === 's2')!.sweets.every((s) => SLEEP_FILLS.includes(s.fill))).toBe(true)
  })

  it('a sleep read gets only stars and moons in gold and lavender, a few twinkling, and a midnight lid', () => {
    const sleep = b('sleepy', { sleepRead: true, pages: 300 })
    const sweets = sweetsOf(sleep)
    for (const s of sweets) {
      expect(['star', 'moon']).toContain(s.shape)
      expect(SLEEP_FILLS).toContain(s.fill)
    }
    expect(sweets.some((s) => s.twinkle)).toBe(true)
    expect(sweets.filter((s) => s.twinkle).length).toBeLessThan(sweets.length / 2)
    expect(jarOf(sleep, '2026-01-01')).toMatchObject({ sleep: true, lid: SLEEP_LID })
    expect(sweetsOf(b('day', { pages: 300 })).some((s) => s.twinkle)).toBe(false)
  })
})

describe('shelves and labels', () => {
  it('a new shelf when one is full, at least three shelves', () => {
    expect(shelvesOf([1, 2, 3, 4, 5, 6, 7], 5)).toEqual([[1, 2, 3, 4, 5], [6, 7], []])
    expect(shelvesOf([], 5)).toEqual([[], [], []])
    expect(shelvesOf(Array.from({ length: 16 }, (_, i) => i), 5)).toHaveLength(4)
  })

  it('"Finished 12 March 2026" and stars in halves', () => {
    expect(finishedLabel('2026-03-12')).toBe('Finished 12 March 2026')
    expect(starRow(4.5)).toBe('★★★★½')
    expect(starRow(3)).toBe('★★★')
    expect(starRow(undefined)).toBe('')
  })
})
