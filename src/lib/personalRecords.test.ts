import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { RECORDS_FROM, personalRecords } from './personalRecords'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#335577', status: 'read', addedAt: 1, pages: 100, ...extra })

describe('personal records start on 2 December 2026 (Hanna)', () => {
  it('ignores everything before that day: the backlog she filled in when she started the app', () => {
    const now = new Date(2026, 11, 5, 12)
    const books = [
      // the big start-up day: a whole book logged on one day, finished then
      book('backlog', { pages: 900, readingLog: { '2026-11-20': 1 }, started: ['2026-11-20'], finished: ['2026-11-20'] }),
      book('real', { pages: 300, readingLog: { [RECORDS_FROM]: 0.2, '2026-12-03': 0.3 }, started: [RECORDS_FROM], finished: ['2026-12-03'] }),
    ]
    const r = personalRecords(books, now)
    expect(r.pagesDay).toEqual({ day: '2026-12-03', pages: 90 })
    expect(r.streak).toBe(2)
    expect(r.booksMonth).toEqual({ month: '2026-12', books: 1 })
    expect(r.fastest).toMatchObject({ days: 2 })
    expect(r.longest!.book.id).toBe('real')
  })
  it('has no records yet when nothing happened since', () => {
    const r = personalRecords([book('old', { readingLog: { '2026-11-01': 1 }, finished: ['2026-11-01'] })], new Date(2026, 11, 2, 9))
    expect(r).toEqual({})
  })
})
