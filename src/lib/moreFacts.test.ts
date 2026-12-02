import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  authorFacts,
  authorOfTheDay,
  daySeed,
  moreFacts,
  onThisDayFacts,
  readingFacts,
  sameAuthor,
  shelfBookFacts,
  toAuthorInfo,
  triviaForTaps,
} from './moreFacts'

const book = (extra: Partial<Book>): Book => ({ id: 'b', title: 'B', authors: [], color: '#888', status: 'read', addedAt: 0, ...extra })
const TODAY = '2026-12-02'

describe('facts about her reading', () => {
  it('"A year ago today you finished …", and further back', () => {
    const books = [
      book({ id: 'a', title: 'The Hobbit', finished: ['2025-12-02'] }),
      book({ id: 'b', title: 'Emma', finished: ['2023-12-02'], started: ['2024-12-02'] }),
      book({ id: 'c', title: 'Not today', finished: ['2025-12-03'] }),
      book({ id: 'w', title: 'A wish', wish: true, finished: ['2025-12-02'] }),
    ]
    expect(onThisDayFacts(books, TODAY)).toEqual([
      'A year ago today you finished The Hobbit.',
      '3 years ago today you finished Emma.',
      '2 years ago today you started Emma.',
    ])
    expect(onThisDayFacts([book({ finished: [TODAY] })], TODAY)).toEqual([])
  })

  it('this year, this month, the longest book, her favourite author, a reread, reading days', () => {
    const books = [
      book({ id: 'a', title: 'Long', authors: ['Ann Author'], pages: 900, finished: ['2026-03-01'] }),
      book({ id: 'b', title: 'Short', authors: ['Ann Author'], pages: 120, finished: ['2026-12-01', '2025-01-01'], readingLog: { '2026-12-01': 0.5 } }),
      book({ id: 'c', title: 'Other', authors: ['Bo Writer'], finished: ['2025-05-05'] }),
    ]
    expect(readingFacts(books, TODAY)).toEqual([
      'So far in 2026 you have finished 2 books.',
      'This December you have finished 1 book already.',
      'The longest book you have finished is Long, at 900 pages.',
      'You have finished 2 books by Ann Author, more than by any other author.',
      'You have finished books by 2 different authors.',
      'You have read Short twice.',
      'You have read on 1 day so far, and every one of them counts.',
    ])
  })

  it('an empty shelf says nothing', () => {
    expect(readingFacts([], TODAY)).toEqual([])
    expect(readingFacts(null, TODAY)).toEqual([])
    expect(shelfBookFacts(undefined, TODAY)).toEqual([])
  })
})

describe('facts about her books and authors', () => {
  it('how old her books are, and where they are set', () => {
    const books = [
      book({ id: 'a', title: 'The Hobbit', year: 1937, places: ['Middle Earth'] }),
      book({ id: 'b', title: 'Emma', year: 1815 }),
      book({ id: 'c', title: 'New', year: 2026 }),
    ]
    expect(shelfBookFacts(books, TODAY)).toEqual([
      'The oldest book on your shelf is Emma, first published in 1815: 211 years ago.',
      'The Hobbit first came out in 1937, 89 years ago.',
      'The Hobbit is set in Middle Earth.',
    ])
  })

  it('Open Library: only the same author, only the fields it gives', () => {
    expect(sameAuthor('J. R. R. Tolkien', 'J.R.R. Tolkien')).toBe(true)
    expect(sameAuthor('Jane Austen', 'Jane Austin')).toBe(false)
    expect(toAuthorInfo('Jane Austen', { docs: [{ name: 'Someone Else' }] })).toBeNull()
    expect(toAuthorInfo('Jane Austen', null)).toBeNull()
    expect(toAuthorInfo('Jane Austen', { docs: [] })).toBeNull()
    const info = toAuthorInfo('Jane Austen', { docs: [{ name: 'Jane Austen', birth_date: '16 December 1775', death_date: '18 July 1817', top_work: 'Pride and Prejudice', work_count: 1500 }] })
    expect(info).toEqual({ name: 'Jane Austen', birthDate: '16 December 1775', deathDate: '18 July 1817', topWork: 'Pride and Prejudice', workCount: 1500 })
    expect(authorFacts(info, [book({ title: 'Pride and Prejudice' })])).toEqual([
      'Jane Austen was born on 16 December 1775 and died on 18 July 1817.',
      'Open Library knows 1500 works by Jane Austen.',
      'Pride and Prejudice, on your shelf, is Jane Austen’s best-known book on Open Library.',
    ])
    expect(authorFacts({ name: 'Ann Author', birthDate: '1970', workCount: 1 }, [])).toEqual(['Ann Author was born in 1970.'])
    expect(authorFacts(null, [])).toEqual([])
  })

  it('the author to ask about changes with the day; wishes and want-to-reads are not asked about', () => {
    const books = [
      book({ id: 'a', authors: ['Ann'] }),
      book({ id: 'b', authors: ['Ann'] }),
      book({ id: 'c', authors: ['Bo'], status: 'reading' }),
      book({ id: 'd', authors: ['Cy'], status: 'want' }),
      book({ id: 'e', authors: ['Di'], wish: true }),
    ]
    expect(authorOfTheDay(books, 0)).toBe('Ann')
    expect(authorOfTheDay(books, 1)).toBe('Bo')
    expect(authorOfTheDay(books, 2)).toBe('Ann')
    expect(authorOfTheDay([], 0)).toBeNull()
  })
})

describe('tap it to see another', () => {
  it('the kinds take turns; what happened today comes first; the day’s fact is never repeated', () => {
    const out = moreFacts(
      { today: ['A year ago today you finished X.'], reading: ['r1', 'r2'], books: ['b1'], trivia: ['t1', 't2', 'DAILY'], darts: ['d1'] },
      0,
      ['DAILY'],
    )
    expect(out.map((f) => f.text)).toEqual(['A year ago today you finished X.', 'b1', 't1', 'd1', 'r1', 't2', 'r2'])
    expect(out[3].kind).toBe('darts')
  })

  it('starts somewhere else the next day', () => {
    const lists = { trivia: ['t1', 't2', 't3'] }
    expect(moreFacts(lists, daySeed('2026-12-02'))[0].text).not.toBe(moreFacts(lists, daySeed('2026-12-03'))[0].text)
    expect(daySeed('2026-12-03') - daySeed('2026-12-02')).toBe(1)
  })

  it('no darts facts unless the card passes them (darts days only), and nothing at all is fine', () => {
    expect(moreFacts({ reading: ['r1'] }, 5).every((f) => f.kind !== 'darts')).toBe(true)
    expect(moreFacts({}, 3)).toEqual([])
  })

  it('trivia for taps: not yet unlocked, from the far end of the list', () => {
    expect(triviaForTaps(['a', 'b', 'c', 'd'], ['d', 'a'], 5)).toEqual(['c', 'b'])
  })
})
