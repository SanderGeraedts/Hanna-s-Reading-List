import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { HARBOUR_SIZE, harbour, pastel, sailing } from './paperBoats'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#336699', status: 'want', addedAt: 0, ...extra })

describe('paper boats (T-0181)', () => {
  it('softens a cover colour to pastel, and copes with a strange one', () => {
    expect(pastel('#000000')).toBe('#8c8c8c')
    expect(pastel('#ffffff')).toBe('#ffffff')
    expect(pastel('not a colour')).toBe('#f3ead8')
  })

  it('sails a boat for each book she is reading, as far as she is through it', () => {
    const books = [
      book('a', { status: 'reading', progress: 0.25, started: ['2026-12-01'] }),
      book('b', { status: 'reading', progress: 1.4, started: ['2026-12-05'] }),
      book('pile'),
      book('sleepy', { status: 'reading', progress: 0.5, sleepRead: true }),
      book('wish', { status: 'reading', wish: true }),
    ]
    const boats = sailing(books)
    // newest started first; sleep reads and wishes get no boat
    expect(boats.map((b) => b.id)).toEqual(['b', 'a'])
    expect(boats.map((b) => b.along)).toEqual([1, 0.25])
  })

  it('moors the last ten finished books in the harbour, the newest first', () => {
    const books = Array.from({ length: 12 }, (_, i) => book(`f${i}`, { status: 'read', finished: [`2026-11-${String(i + 1).padStart(2, '0')}`] }))
    books.push(book('night', { status: 'read', finished: ['2026-12-01'], sleepRead: true }))
    const moored = harbour(books)
    expect(moored).toHaveLength(HARBOUR_SIZE)
    expect(moored[0].id).toBe('f11')
    expect(moored.some((b) => b.id === 'night')).toBe(false)
    expect(moored.some((b) => b.id === 'f0' || b.id === 'f1')).toBe(false)
  })
})
