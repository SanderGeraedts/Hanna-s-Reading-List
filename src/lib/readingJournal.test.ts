import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { journalEntries, journalNumbers, journalPages, journalSeries, journalYears, ordinal, readWording, WALL_PER_PAGE } = await import('./readingJournal')
const { jpegPagesToPdf } = await import('./journalPdf')

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Author'],
  color: '#8899aa',
  status: 'read',
  addedAt: 1,
  ...extra,
})

describe('reading journal: which books and in what order', () => {
  const shelf = [
    book('c', { finished: ['2026-05-01'] }),
    book('a', { finished: ['2026-02-10'] }),
    book('old', { finished: ['2025-12-31'] }),
    book('b', { finished: ['2026-02-10'] }),
    book('want', { status: 'want' }),
    book('nodate', { readCount: 1 }),
  ]

  it('takes the books finished in the year, in finishing order, same day by id', () => {
    expect(journalEntries(shelf, 2026).map((e) => e.book.id)).toEqual(['a', 'b', 'c'])
    expect(journalEntries(shelf, 2025).map((e) => e.book.id)).toEqual(['old'])
    expect(journalEntries(shelf, 2024)).toEqual([])
  })

  it('counts a re-read finished in the year, with which read it was', () => {
    const reread = book('r', { readCount: 2, finished: ['2025-03-01', '2026-06-06'], started: ['2025-02-01', '2026-06-01'] })
    const e = journalEntries([reread], 2026)
    expect(e).toHaveLength(1)
    expect(e[0]).toMatchObject({ day: '2026-06-06', read: 2, started: '2026-06-01' })
    expect(journalEntries([reread], 2025)[0].read).toBe(1)
  })

  it('counts earlier undated reads before the first dated one', () => {
    const e = journalEntries([book('u', { readCount: 3, finished: ['2026-01-01'] })], 2026)
    expect(e[0].read).toBe(3)
  })

  it('a book finished twice in one year gets two pages', () => {
    const twice = book('t', { readCount: 2, finished: ['2026-01-05', '2026-09-09'] })
    expect(journalEntries([twice], 2026).map((e) => e.read)).toEqual([1, 2])
  })

  it('lists the years with finishes, newest first, and this year always', () => {
    expect(journalYears(shelf, new Date(2026, 11, 17))).toEqual([2026, 2025])
    expect(journalYears([], new Date(2026, 11, 17))).toEqual([2026])
  })
})

describe('reading journal: wording', () => {
  it('says the ordinal right', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 112].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '112th'])
  })
  it('only a re-read says it', () => {
    expect(readWording(1)).toBe('')
    expect(readWording(2)).toBe('read for the 2nd time')
    expect(readWording(3)).toBe('read for the 3rd time')
  })
})

describe('reading journal: the year in numbers', () => {
  it('sums books, pages, listened hours, average stars and picks the favourite', () => {
    const entries = journalEntries(
      [
        book('p', { finished: ['2026-01-01'], pages: 300, rating: 4 }),
        book('q', { finished: ['2026-02-01'], pages: 200, rating: 5 }),
        book('l', { finished: ['2026-03-01'], format: 'audiobook', minutes: 600, rating: 3 }),
        book('x', { finished: ['2026-04-01'], pages: 100 }),
      ],
      2026,
    )
    const n = journalNumbers(entries)
    expect(n.books).toBe(4)
    expect(n.hours).toBe(10)
    expect(n.stars).toBe(4)
    expect(n.favourite?.book.id).toBe('q')
    expect(n.pages).toBeGreaterThanOrEqual(600)
  })

  it('has no average or favourite without stars', () => {
    const n = journalNumbers(journalEntries([book('x', { finished: ['2026-04-01'], pages: 100 })], 2026))
    expect(n.stars).toBeUndefined()
    expect(n.favourite).toBeUndefined()
    expect(n.pages).toBe(100)
  })
})

describe('reading journal: pages', () => {
  const shelf = [
    book('s1', { title: 'Saga 1', series: 'Saga', seriesIndex: 1, finished: ['2026-01-10'] }),
    book('s2', { title: 'Saga 2', series: 'Saga', seriesIndex: 2, finished: ['2026-02-10'] }),
    book('s3', { title: 'Saga 3', series: 'Saga', seriesIndex: 3, status: 'want' }),
    book('zz', { finished: ['2026-03-10'], sleepRead: true }),
    book('one', { finished: ['2026-04-10'] }),
  ]

  it('is the cover, numbers, a page per book, series, then the cover wall', () => {
    const pages = journalPages(shelf, 2026)
    expect(pages.map((p) => p.kind)).toEqual(['cover', 'numbers', 'book', 'book', 'book', 'book', 'series', 'wall'])
    const books = pages.filter((p) => p.kind === 'book')
    expect(books.map((p) => (p.kind === 'book' ? p.entry.book.id : ''))).toEqual(['s1', 's2', 'zz', 'one'])
    expect(books.map((p) => (p.kind === 'book' ? `${p.n}/${p.of}` : ''))).toEqual(['1/4', '2/4', '3/4', '4/4'])
  })

  it('marks sleep reads for the night page', () => {
    const entries = journalEntries(shelf, 2026)
    expect(entries.map((e) => e.sleep)).toEqual([false, false, true, false])
  })

  it('also marks a sleep read through its series', () => {
    const s = [book('a', { series: 'Cosy', seriesIndex: 1, finished: ['2026-01-01'] }), book('b', { series: 'Cosy', seriesIndex: 2, finished: ['2026-01-02'], sleepSeries: 'cosy' })]
    expect(journalEntries(s, 2026).map((e) => e.sleep)).toEqual([true, true])
  })

  it('the series page tells how far she is', () => {
    const entries = journalEntries(shelf, 2026)
    const series = journalSeries(shelf, entries)
    expect(series).toHaveLength(1)
    expect(series[0]).toMatchObject({ name: 'Saga', total: 3, read: 2, finished: false })
    expect(series[0].thisYear.map((b) => b.id)).toEqual(['s1', 's2'])
  })

  it('has no series page without a series, and an empty year has no wall', () => {
    expect(journalPages([book('one', { finished: ['2026-04-10'] })], 2026).map((p) => p.kind)).toEqual(['cover', 'numbers', 'book', 'wall'])
    expect(journalPages(shelf, 2020).map((p) => p.kind)).toEqual(['cover', 'numbers'])
  })

  it('puts a big year on two wall pages, each book once', () => {
    const many = Array.from({ length: WALL_PER_PAGE + 4 }, (_, i) => book(`m${String(i).padStart(3, '0')}`, { finished: ['2026-06-01'] }))
    const walls = journalPages(many, 2026).filter((p) => p.kind === 'wall')
    expect(walls).toHaveLength(2)
    expect(walls.flatMap((w) => (w.kind === 'wall' ? w.books.map((b) => b.id) : []))).toHaveLength(many.length)
  })
})

describe('journal PDF writer', () => {
  it('writes an A4 page per picture with the pictures inside', () => {
    const jpeg = Uint8Array.from([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9])
    const pdf = jpegPagesToPdf([{ bytes: jpeg, w: 10, h: 20 }, { bytes: jpeg, w: 10, h: 20 }], 'My journal (2026)')
    const text = Buffer.from(pdf).toString('latin1')
    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('/Count 2')
    expect(text.match(/\/DCTDecode/g)).toHaveLength(2)
    expect(text).toContain('/MediaBox [0 0 595 842]')
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true)
    // the cross-reference points at real objects
    const xref = Number(/startxref\n(\d+)/.exec(text)![1])
    expect(text.slice(xref, xref + 4)).toBe('xref')
    const first = Number(/0000000000 65535 f \n(\d{10})/.exec(text)![1])
    expect(text.slice(first, first + 7)).toBe('1 0 obj')
  })
})
