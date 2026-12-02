import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { CELEBRATIONS } from './celebrations'
import { occurrence } from './celebrations'
import {
  birthdayBook,
  birthdayYear,
  celebrationBadges,
  celebrationCollection,
  cosiestBooks,
  giftIdea,
  keepsakeAskLine,
  keepsakeCount,
  keepsakeFound,
  sinterklaasPoem,
  yearInOneLine,
} from './celebrationExtras'
import { KEEPSAKES } from './celebrationKeepsakes'
import { cleanCelebrations, setCelebrationOn } from './celebrationSettings'

let n = 0
const book = (over: Partial<Book> = {}): Book =>
  ({ id: `b${n++}`, title: `Book ${n}`, authors: ['A'], color: '#c9b1ea', addedAt: Date.UTC(2020, 0, 1), pileFrom: '2026-12-01', status: 'want', ...over }) as Book

describe('keepsakes', () => {
  it('are found by reading on one of the days, never before they start', () => {
    const o = occurrence('halloween', 2027)!
    expect(keepsakeFound(o, new Set(['2027-10-28']), '2027-11-02')).toBe(true)
    expect(keepsakeFound(o, new Set(['2027-10-20']), '2027-11-02')).toBe(false)
    expect(keepsakeFound(o, new Set(['2027-10-28']), '2027-10-27')).toBe(false)
  })
  it('give her birthday present with the day itself', () => {
    const o = occurrence('birthday', 2027, { birthday: '05-14' })!
    expect(keepsakeFound(o, new Set(), '2027-05-14')).toBe(true)
  })
  it('never repeat for the same celebration', () => {
    for (const { id } of CELEBRATIONS) {
      const names = Object.values(KEEPSAKES[id]).map((k) => k.name)
      expect(new Set(names).size, id).toBe(names.length)
    }
  })
  it('are collected by year, newest first, with found, to find and not found', () => {
    const days = new Set(['2026-12-05', '2026-12-21'])
    const c = celebrationCollection(days, '2027-01-01', {})
    expect(c.map((g) => g.year)).toEqual([2026])
    const byId = Object.fromEntries(c[0].entries.map((e) => [e.id, e.state]))
    expect(byId.sinterklaas).toBe('found')
    expect(byId['winter-start']).toBe('found')
    expect(byId['new-year']).toBe('to-find')
    expect(keepsakeCount(c)).toBe(2)
  })
  it('leave a switched-off celebration out unless she found it before', () => {
    const c = celebrationCollection(new Set(['2026-12-05']), '2027-01-01', { off: ['sinterklaas', 'winter-start'] })
    const got = c[0].entries.map((e) => e.id)
    expect(got).toContain('sinterklaas')
    expect(got).not.toContain('winter-start')
  })
})

describe('keepsakeAskLine', () => {
  it('asks a month before a celebration with no keepsake for that year', () => {
    const line = keepsakeAskLine('2028-10-05', {}, KEEPSAKES)
    expect(line?.line).toBe('Time to ask for new Halloween keepsakes!')
  })
  it('stays quiet while every coming celebration has its keepsake', () => {
    expect(keepsakeAskLine('2027-10-05', {}, KEEPSAKES)).toBeNull()
  })
  it('stays quiet for a switched-off celebration', () => {
    expect(keepsakeAskLine('2028-10-05', { off: ['kinderboekenweek', 'autumn-cosy', 'halloween'] }, KEEPSAKES)).toBeNull()
  })
})

describe('her birthday', () => {
  const books = [
    book({ status: 'read', finished: ['2026-06-01'], pages: 300, rating: 4, title: 'Earlier' }),
    book({ status: 'read', finished: ['2027-01-10'], pages: 200, rating: 5, title: 'Loved' }),
    book({ status: 'read', finished: ['2026-04-01'], pages: 999, rating: 5, title: 'Before last birthday' }),
    book({ status: 'want', title: 'On the pile' }),
  ]
  it('counts her reading year since her last birthday', () => {
    const y = birthdayYear(books, '2027-05-14', '05-14')!
    expect(y.books).toBe(2)
    expect(y.pages).toBe(500)
    expect(y.favourite?.title).toBe('Loved')
    expect(birthdayYear(books, '2027-05-14', undefined)).toBeNull()
  })
  it('suggests a birthday book from her pile in the week before', () => {
    expect(birthdayBook(books, '2027-05-10', '05-14')).toEqual({ book: books[3], inDays: 4 })
    expect(birthdayBook(books, '2027-05-01', '05-14')).toBeUndefined()
    expect(birthdayBook(books, '2027-05-10', undefined)).toBeUndefined()
  })
})

describe('the Sinterklaas poem', () => {
  it('rhymes about her year: the number of books, her favourite and her pages', () => {
    const books = [book({ status: 'read', finished: ['2026-03-01'], pages: 1200, rating: 5, title: 'The Night Circus' }), book({ status: 'read', finished: ['2026-07-01'], pages: 300 })]
    const poem = sinterklaasPoem(books, '2026-12-05').join('\n')
    expect(poem).toContain('2 books')
    expect(poem).toContain('The Night Circus')
    expect(poem).toContain('1,500 pages')
    expect(sinterklaasPoem(books, '2027-12-05').join('\n')).not.toBe(poem)
    // the middle couplet rhymes (UX review)
    expect(sinterklaasPoem(books, '2026-12-05')[3]).toBe('and "The Night Circus" was the best of the year,')
    expect(sinterklaasPoem([book({ status: 'read', finished: ['2027-03-01'], rating: 5, title: 'The Night Circus' })], '2027-12-05')[3]).toBe('and "The Night Circus" was your favourite one,')
    // nothing read yet: a kind rhyme, never "0 books" (tester)
    for (const day of ['2026-12-05', '2027-12-05']) {
      const kind = sinterklaasPoem([], day).join(' ')
      expect(kind).not.toMatch(/0 books|0 pages/)
      expect(sinterklaasPoem([], day)).toHaveLength(6)
    }
  })
})

describe('small suggestions', () => {
  it("picks a five-star book to give on Mother's Day", () => {
    const books = [book({ status: 'read', rating: 3 }), book({ status: 'read', rating: 5, title: 'Give me' })]
    expect(giftIdea(books, occurrence('mothers-day', 2027)!)?.title).toBe('Give me')
    expect(giftIdea([], occurrence('mothers-day', 2027)!)).toBeUndefined()
  })
  it('lists the cosiest books on her pile first', () => {
    const books = [book({ pages: 100 }), book({ pages: 500, tropes: ['Cosy mystery'], title: 'Cosy' }), book({ pages: 50, status: 'read' })]
    expect(cosiestBooks(books).map((b) => b.title)[0]).toBe('Cosy')
    expect(cosiestBooks(books)).toHaveLength(2)
  })
  it('sums up a year in one line', () => {
    expect(yearInOneLine([book({ status: 'read', finished: ['2026-02-02'], pages: 1234 })], 2026)).toBe('2026: 1 book and 1,234 pages.')
  })
})

describe('celebration badges', () => {
  const earned = (books: Book[]) => celebrationBadges(books).filter((b) => b.earned).map((b) => b.id)
  it('are secret with a riddle', () => {
    for (const b of celebrationBadges([])) {
      expect(b.secret).toBe(true)
      expect(b.riddle).toBeTruthy()
      expect(b.earned).toBe(false)
    }
  })
  it('come from the right book in the right week', () => {
    expect(earned([book({ status: 'read', finished: ['2027-10-27'], genres: ['Horror'] })])).toEqual(['halloween-week'])
    expect(earned([book({ status: 'read', finished: ['2027-10-10'], genres: ['Horror'] })])).toEqual([])
    expect(earned([book({ status: 'read', finished: ['2027-03-15'], language: 'nl' })])).toEqual(['dutch-book-week'])
    expect(earned([book({ status: 'read', finished: ['2027-06-10'], tropes: ['Queer romance'] })])).toEqual(['diverse-reads'])
    expect(earned([book({ status: 'read', finished: ['2015-05-01', '2027-10-08'], readCount: 2 })])).toEqual(['childhood-favourite'])
    expect(earned([book({ status: 'read', finished: ['2027-10-08'] })])).toEqual([])
  })
})

describe('celebration settings on the device', () => {
  it('drop unknown ids and a bad dog birthday', () => {
    expect(cleanCelebrations({ off: ['halloween', 'nope', 'halloween'], dog: '13-40' })).toEqual({ off: ['halloween'] })
    expect(cleanCelebrations({ off: [], dog: '09-03' })).toEqual({ off: [], dog: '09-03' })
    expect(cleanCelebrations('junk')).toEqual({ off: [] })
  })
  it('switch one celebration on and off', () => {
    const off = setCelebrationOn({ off: [] }, 'pride', false)
    expect(off.off).toEqual(['pride'])
    expect(setCelebrationOn(off, 'pride', true).off).toEqual([])
  })
})
