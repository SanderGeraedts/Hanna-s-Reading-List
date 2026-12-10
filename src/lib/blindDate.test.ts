import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  acceptPatch,
  blindDateCount,
  cleanSentBack,
  finishedBlindDate,
  finishedBlindDates,
  isBlindDate,
  lengthClue,
  pickParcel,
  readSentBack,
  sendBackPatch,
  writeSentBack,
} from './blindDate'
import { mergeBooks } from './merge'
import { mergeIntoServer } from './shelfMerge'
import { readNextChoices } from './readNext'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#ccc', status: 'want', addedAt: 1, ...extra })

describe('the parcel', () => {
  const pile = [book('a'), book('b'), book('c')]

  it('is one book from her choices, drawn at random', () => {
    expect(pickParcel(pile, { random: () => 0 })?.id).toBe('a')
    expect(pickParcel(pile, { random: () => 0.99 })?.id).toBe('c')
  })

  it('is never a book in Up next already, nor a blind date she said yes to', () => {
    const books = [book('a', { upNext: 1 }), book('b', { blindDate: '2026-12-01' }), book('c')]
    for (const r of [0, 0.5, 0.99]) expect(pickParcel(books, { random: () => r })?.id).toBe('c')
  })

  it('brings back a bowed book that never reached Up next only when nothing else is left', () => {
    expect(pickParcel([book('b', { blindDate: '2026-12-01' })])?.id).toBe('b')
  })

  it('never brings back the one she just sent back, nor one sent back lately', () => {
    const sent = { a: '2026-12-01' }
    for (const r of [0, 0.5, 0.99]) {
      const got = pickParcel(pile, { sent, not: 'b', today: '2026-12-09', random: () => r })
      expect(got?.id).toBe('c')
    }
  })

  it('lets a sent-back book come again after a while (30 days)', () => {
    const sent = { a: '2026-11-01', b: '2026-12-08', c: '2026-12-08' }
    expect(pickParcel(pile, { sent, today: '2026-12-09', random: () => 0 })?.id).toBe('a')
  })

  it('with everything sent back lately, brings the one sent back longest ago rather than nothing', () => {
    const sent = { a: '2026-12-05', b: '2026-12-01', c: '2026-12-08' }
    expect(pickParcel(pile, { sent, today: '2026-12-09' })?.id).toBe('b')
  })

  it('is null when there is nothing to wrap', () => {
    expect(pickParcel([])).toBeNull()
    expect(pickParcel([book('a')], { not: 'a' })).toBeNull()
  })

  it('comes from readNextChoices: no sleep reads, no Someday, no re-reads, series in order', () => {
    const books = [
      book('sleep', { sleepRead: true }),
      book('someday', { someday: { since: '2026-01-01' } }),
      book('reread', { status: 'read', readCount: 1 }),
      book('s2', { title: 'Saga 2', series: 'Saga', seriesIndex: 2 }),
      book('s1', { title: 'Saga 1', series: 'Saga', seriesIndex: 1 }),
      book('plain'),
    ]
    const offered = new Set<string>()
    const recent = books.map((b) => ({ ...b, addedAt: Date.parse('2026-12-05T12:00:00Z') }))
    const choices = readNextChoices(recent, '2026-12-09')
    for (let i = 0; i < 20; i++) offered.add(pickParcel(choices, { random: () => i / 20 })!.id)
    expect([...offered].sort()).toEqual(['plain', 's1'])
  })
})

describe('the length clue', () => {
  it('says a quick one, a doorstop, or about how many pages', () => {
    expect(lengthClue(book('x', { pages: 180 }))).toBe('A quick one')
    expect(lengthClue(book('x', { pages: 340 }))).toBe('about 350 pages')
    expect(lengthClue(book('x', { pages: 412 }))).toBe('about 400 pages')
    expect(lengthClue(book('x', { pages: 549 }))).toBe('about 550 pages')
    expect(lengthClue(book('x', { pages: 720 }))).toBe('A proper doorstop')
  })

  it('counts hours for a book she only listens to', () => {
    expect(lengthClue(book('x', { formats: ['storytel'], minutes: 6 * 60, pages: 900 }))).toBe('A quick one')
    expect(lengthClue(book('x', { formats: ['storytel'], minutes: 10 * 60 + 20 }))).toBe('about 10 hours of listening')
    expect(lengthClue(book('x', { formats: ['audiobook'], minutes: 20 * 60 }))).toBe('A proper doorstop')
  })

  it('never names the book, and keeps a mystery when no length is known', () => {
    expect(lengthClue(book('Secret title', { authors: ['Secret author'] }))).toBe('A mystery size')
  })
})

describe('the sticker and the count', () => {
  it('a yes puts the bow (the day) on the book', () => {
    expect(acceptPatch('2026-12-09')).toEqual({ blindDate: '2026-12-09' })
    expect(isBlindDate(book('a', acceptPatch('2026-12-09')))).toBe(true)
    expect(isBlindDate(book('a'))).toBe(false)
  })

  it('a finished blind date wears the sticker; a finish before the yes does not count', () => {
    expect(finishedBlindDate(book('a', { blindDate: '2026-12-09', status: 'read', finished: ['2026-12-20'] }))).toBe(true)
    expect(finishedBlindDate(book('a', { blindDate: '2026-12-09', status: 'reading', started: ['2026-12-10'] }))).toBe(false)
    expect(finishedBlindDate(book('a', { blindDate: '2026-12-09', finished: ['2025-03-01'] }))).toBe(false)
    expect(finishedBlindDate(book('a', { status: 'read', finished: ['2026-12-20'] }))).toBe(false)
    // marked Read with no day noted still counts
    expect(finishedBlindDate(book('a', { blindDate: '2026-12-09', status: 'read' }))).toBe(true)
  })

  it('counts finished blind dates per year (by the first finish), and in all', () => {
    const books = [
      book('a', { blindDate: '2026-12-09', status: 'read', finished: ['2026-12-20'] }),
      book('b', { blindDate: '2026-12-28', status: 'read', finished: ['2027-01-03', '2027-06-01'] }),
      book('c', { blindDate: '2026-12-01', status: 'reading' }),
      book('d', { status: 'read', finished: ['2026-05-01'] }),
    ]
    expect(blindDateCount(books, 2026)).toBe(1)
    expect(blindDateCount(books, 2027)).toBe(1)
    expect(blindDateCount(books)).toBe(2)
    expect(finishedBlindDates(books).map((b) => b.id)).toEqual(['b', 'a'])
  })
})

describe('sent back on this device', () => {
  it('remembers the day and drops the old ones', () => {
    expect(sendBackPatch({ old: '2026-10-01', recent: '2026-12-01' }, 'new', '2026-12-09')).toEqual({ recent: '2026-12-01', new: '2026-12-09' })
  })

  it('keeps only day strings, and survives blocked storage', () => {
    expect(cleanSentBack({ a: '2026-12-01', b: 3, c: 'soon' })).toEqual({ a: '2026-12-01' })
    expect(cleanSentBack([1])).toEqual({})
    const m = new Map<string, string>()
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    writeSentBack({ a: '2026-12-01' }, store)
    expect(readSentBack(store)).toEqual({ a: '2026-12-01' })
    const blocked = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } }
    expect(readSentBack(blocked)).toEqual({})
    expect(() => writeSentBack({}, blocked)).not.toThrow()
  })
})

describe('the bow is saved with her shelf', () => {
  it('survives the server merge, stale or not', () => {
    const mine = book('a', { blindDate: '2026-12-09', upNext: 1, editedAt: 20 })
    const server = { books: [book('a', { editedAt: 10 })], updated: 'v1' }
    expect(mergeIntoServer(server, { books: [mine], base: 'v1' }).books[0].blindDate).toBe('2026-12-09')
    expect(mergeIntoServer(server, { books: [mine], base: 'old' }).books[0].blindDate).toBe('2026-12-09')
  })

  it('survives merging two copies of a book', () => {
    const merged = mergeBooks(book('a'), book('b', { blindDate: '2026-12-09' }))
    expect(merged.blindDate).toBe('2026-12-09')
  })
})
