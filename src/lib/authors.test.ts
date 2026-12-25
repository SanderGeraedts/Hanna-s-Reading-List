import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { allAuthors, authorGroups, authorNameKey, authorNumbers, authorSeries, matchesAuthor, rowLabel, rowLine, starsText } from './authors'
import { allSeries } from './seriesPage'

/** Author pages (T-0260): one author one page, most read first, her numbers and book groups. */

let n = 0
const book = (over: Partial<Book> & { title: string }): Book => ({
  id: `b${++n}`,
  authors: ['Mira Holt'],
  color: '#123456',
  status: 'want',
  addedAt: Date.UTC(2026, 11, 20),
  pileFrom: '2026-12-20',
  ...over,
})
const read = (over: Partial<Book> & { title: string }, day = '2026-03-01', rating?: number): Book =>
  book({ status: 'read', readCount: 1, finished: [day], rating, ...over })

describe('authorNameKey', () => {
  it('merges spellings of one name: initials, dots, spaces, case, accents and hyphens', () => {
    for (const s of ['J. K. Wren', 'J.K. Wren', 'JK Wren', 'jk wren', ' J .K.  Wren ']) expect(authorNameKey(s)).toBe('jk wren')
    expect(authorNameKey('Jean-Luc Holt')).toBe(authorNameKey('Jean Luc Holt'))
    expect(authorNameKey('Zoë Brontë')).toBe(authorNameKey('zoe bronte'))
    expect(authorNameKey("Liam O'Neill")).toBe(authorNameKey('Liam ONeill'))
  })

  it('keeps an initial apart from a full first name, and a different order apart', () => {
    expect(authorNameKey('M. Holt')).not.toBe(authorNameKey('Mira Holt'))
    expect(authorNameKey('Holt, Mira')).not.toBe(authorNameKey('Mira Holt'))
  })
})

describe('allAuthors', () => {
  it('makes one author of the variants, shown with the spelling on most books, and leaves wishes and empty names out', () => {
    const books = [
      book({ title: 'A', authors: ['J. K. Wren'] }),
      book({ title: 'B', authors: ['J. K. Wren'] }),
      book({ title: 'C', authors: ['J.K. Wren'] }),
      read({ title: 'D', authors: ['jk wren'] }),
      book({ title: 'W', authors: ['Wish Only'], wish: true }),
      book({ title: 'U', authors: [] }),
    ]
    const list = allAuthors(books)
    expect(list.map((a) => a.name)).toEqual(['J. K. Wren'])
    expect(list[0].books).toHaveLength(4)
    expect(list[0].read).toBe(1)
  })

  it('at a tie shows the fuller written spelling', () => {
    const list = allAuthors([book({ title: 'A', authors: ['jk wren'] }), book({ title: 'B', authors: ['J.K. Wren'] })])
    expect(list[0].name).toBe('J.K. Wren')
  })

  it('puts a co-written book on both authors, and sorts by read, then books, then surname', () => {
    const books = [
      read({ title: 'Duo', authors: ['Mira Holt', 'Ada Brennan'] }),
      read({ title: 'Solo', authors: ['Ada Brennan'] }),
      book({ title: 'Pile', authors: ['Mira Holt'] }),
      book({ title: 'Z1', authors: ['Zed Abbot'] }),
      book({ title: 'Y1', authors: ['Yara Zane'] }),
      book({ title: 'C1', authors: ['Cleo Abbot'] }),
    ]
    expect(allAuthors(books).map((a) => a.name)).toEqual(['Ada Brennan', 'Mira Holt', 'Cleo Abbot', 'Zed Abbot', 'Yara Zane'])
  })

  it('counts a re-read once', () => {
    const [a] = allAuthors([book({ title: 'Again', status: 'read', readCount: 3, finished: ['2025-01-01', '2026-01-01'] })])
    expect(a.read).toBe(1)
  })
})

describe('matchesAuthor', () => {
  it('matches the start of any word, ignoring accents and case', () => {
    expect(matchesAuthor('Ada Brennan', 'bren')).toBe(true)
    expect(matchesAuthor('Mira Holt', 'e')).toBe(false)
    expect(matchesAuthor('Mira Holt', 'ira')).toBe(false)
    expect(matchesAuthor('Zoë Brontë', 'ZOE')).toBe(true)
    expect(matchesAuthor('Ada Brennan', 'ada br')).toBe(true)
    expect(matchesAuthor('Ada Brennan', '  ')).toBe(true)
  })
})

describe('authorNumbers', () => {
  it('sums pages of read books once, averages rated ones and finds the first and latest finish', () => {
    const books = [
      read({ title: 'A', pages: 1000 }, '2021-03-05', 4.5),
      book({ title: 'B', status: 'read', readCount: 2, finished: ['2024-01-01', '2026-12-12'], pages: 842, rating: 4 }),
      read({ title: 'C' }, '2025-05-05'),
      book({ title: 'D', pages: 300 }),
    ]
    expect(authorNumbers({ books })).toEqual({ read: 3, pages: 1842, average: 4.3, rated: 2, first: '2021-03-05', latest: '2026-12-12' })
    expect(authorNumbers({ books: [books[3]] })).toEqual({ read: 0, pages: 0, average: undefined, rated: 0, first: undefined, latest: undefined })
  })

  it('rounds an average ending in .x5 the same way in the list and on the page (3.55 → 3.6)', () => {
    const books = [3, 3.5, 4, 3.5, 3.5, 4, 3.5, 3.5, 3.5, 3.5].map((r, i) => read({ title: `R${i}`, authors: ['Noor Bakker'] }, '2026-01-01', r))
    const [author] = allAuthors(books)
    expect(authorNumbers(author).average).toBe(3.6)
    expect(author.rating).toBe(3.6)
    expect(author.rating!.toFixed(1)).toBe(authorNumbers(author).average!.toFixed(1))
  })
})

describe('authorGroups', () => {
  it('puts each book in the first group that fits, in the page order, and leaves empty groups out', () => {
    const reading = book({ title: 'Now', status: 'reading', progress: 0.4 })
    const old = read({ title: 'Old' }, '2024-01-01', 4.5)
    const fresh = read({ title: 'Fresh' }, '2026-12-12')
    const dnf = book({ title: 'Stopped', status: 'dnf' })
    const sleep = book({ title: 'Night', sleepRead: true })
    const someday = book({ title: 'Later', someday: { since: '2026-12-01' } })
    const pileB = book({ title: 'B pile' })
    const pileSeries = book({ title: 'Zeta', series: 'Alpha', seriesIndex: 2 })
    const duo = book({ title: 'A pile', authors: ['Mira Holt', 'Ada Brennan'] })
    const books = [reading, old, fresh, dnf, sleep, someday, pileB, pileSeries, duo]
    const [mira] = allAuthors(books).filter((a) => a.name === 'Mira Holt')
    const groups = authorGroups(mira, books, new Set([sleep.id]))
    expect(groups.map((g) => [g.title, g.rows.map((r) => r.book.title)])).toEqual([
      ['Reading now', ['Now']],
      ['Read', ['Fresh', 'Old']],
      ["Didn't finish", ['Stopped']],
      ['Sleep reads', ['Night']],
      ['Someday', ['Later']],
      ['On your pile', ['Zeta', 'A pile', 'B pile']],
    ])
    const pile = groups.at(-1)!.rows
    expect(rowLine(pile[0])).toBe('Alpha #2')
    expect(rowLine(pile[1])).toBe('with Ada Brennan')
    expect(rowLine(groups[1].rows[1])).toBe('★ 4½ · finished 1 Jan 2024')
    expect(rowLine(groups[0].rows[0])).toBe('40%')
    expect(rowLine(groups[3].rows[0])).toBe('🌙')
    expect(rowLabel(groups[1].rows[1], 'read')).toBe('Old, read, 4½ stars')
    expect(rowLabel(groups[0].rows[0], 'reading')).toBe('Now, reading, 40%')
    expect(rowLabel(pile[2], 'pile')).toBe('B pile, on your pile')
  })

  it('says "read 3 times" for a book read more than once', () => {
    const b = book({ title: 'Again', status: 'read', readCount: 3, finished: ['2026-01-01'] })
    const [a] = allAuthors([b])
    expect(rowLine(authorGroups(a, [b], new Set())[0].rows[0])).toBe('read 3 times')
  })
})

describe('authorSeries', () => {
  it('gives the series with one of their books, open first, then completed, A–Z', () => {
    const books = [
      read({ title: 'D1', series: 'Done', seriesIndex: 1 }),
      read({ title: 'D2', series: 'Done', seriesIndex: 2 }),
      read({ title: 'B1', series: 'Busy', seriesIndex: 1 }),
      book({ title: 'B2', series: 'Busy', seriesIndex: 2 }),
      book({ title: 'O1', series: 'Other', seriesIndex: 1, authors: ['Ada Brennan'] }),
      book({ title: 'O2', series: 'Other', seriesIndex: 2, authors: ['Ada Brennan'] }),
      book({ title: 'L1', series: 'Lonely', seriesIndex: 1 }),
    ]
    const mira = allAuthors(books).find((a) => a.name === 'Mira Holt')!
    expect(authorSeries(mira, allSeries(books)).map((r) => r.name)).toEqual(['Busy', 'Done'])
  })
})

describe('starsText', () => {
  it('writes halves as stored', () => {
    expect(starsText(4.5)).toBe('4½')
    expect(starsText(5)).toBe('5')
    expect(starsText(0.5)).toBe('½')
  })
})
