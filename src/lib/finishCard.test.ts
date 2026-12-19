import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { finishAnswered, finishCards, laterPatch, letterAsk, missingParts, notLater } from './finishCard'

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: [],
  color: '#335',
  status: 'read',
  readCount: 1,
  finished: ['2026-12-01'],
  addedAt: 0,
  ...over,
})

describe('one finish card per finished book (3 December 2026)', () => {
  it('asks only what is missing on the book', () => {
    expect(missingParts(book('a'))).toEqual({ stars: true, stickers: true, spice: true })
    expect(missingParts(book('a', { rating: 4.5 }))).toEqual({ stars: false, stickers: true, spice: true })
    // No spice (0) is an answer
    expect(missingParts(book('a', { spice: 0, reactions: ['cried'] }))).toEqual({ stars: true, stickers: false, spice: false })
    // unknown stickers don't count
    expect(missingParts(book('a', { reactions: ['nope'] })).stickers).toBe(true)
  })

  it('a book with stars, stickers and spice all answered gets no card', () => {
    const full = book('full', { rating: 3, reactions: ['funny'], spice: 2 })
    expect(finishCards([full])).toEqual([])
    expect(finishAnswered(full)).toBe(true)
  })

  it('several finished books: one card each, newest finish first', () => {
    const old = book('old', { finished: ['2026-11-20'] })
    const mid = book('mid', { finished: ['2026-11-28'], rating: 4 })
    const newest = book('new', { finished: ['2026-12-02'] })
    expect(finishCards([old, newest, mid]).map((b) => b.id)).toEqual(['new', 'mid', 'old'])
  })

  it('Save or Skip (ratingAsked) takes the card away; a new finish brings it back', () => {
    const asked = book('a', { ratingAsked: '2026-12-01' })
    expect(finishCards([asked])).toEqual([])
    expect(finishAnswered(asked)).toBe(true)
    const again = { ...asked, readCount: 2, finished: ['2026-12-01', '2026-12-03'] }
    expect(finishCards([again]).map((b) => b.id)).toEqual(['a'])
    expect(finishAnswered(again)).toBe(false)
  })

  it('finishes from before the rating question began are not asked', () => {
    expect(finishCards([book('a', { finished: ['2026-10-01'] })])).toEqual([])
  })

  it('Later puts a card away for the rest of the day only', () => {
    const cards = [book('a'), book('b')]
    const later = laterPatch({ x: '2026-12-02' }, 'a', '2026-12-03')
    expect(later).toEqual({ a: '2026-12-03' })
    expect(notLater(cards, later, '2026-12-03').map((b) => b.id)).toEqual(['b'])
    expect(notLater(cards, later, '2026-12-04').map((b) => b.id)).toEqual(['a', 'b'])
  })
})

describe('Count for T or N? (T-0248)', () => {
  it('a titleLetter that is not a string (a bad sync) asks again instead of throwing', () => {
    const nc = book('nc', { title: 'The Night Circus', finished: ['2026-12-19'], titleLetter: 7 as unknown as string })
    expect(letterAsk(nc)).toEqual({ article: 'T', next: 'N' })
    expect(letterAsk({ ...nc, titleLetter: 'n' })).toBeUndefined()
  })
})
