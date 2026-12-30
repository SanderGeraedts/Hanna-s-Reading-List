import { describe, expect, it } from 'vitest'
import { blanketDemoBooks } from '../blanketDemo'
import type { BlanketPreview } from '../blanketDemo'
import type { Book } from '../library'
import { allFinishes, blanketOnBed, finishYears, inYear, onTheHook, opensOn, pastBlanket, shownSquares } from './finishes'
import type { Finish } from './finishes'
import { lookOf, versionOf } from './paintBook'
import { lookAt, seenKey } from './seen'
import { basketName, bedCaption, bedName, countLine, nthText, readLong, readShort, squareName } from './words'

/** Which squares the granny blanket has, which one lies on the bed and what is new to her (T-0293, D-0157, D-0159). */

const book = (id: string, more: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#d8433f', status: 'read', addedAt: 1, editedAt: 1, ...more }) as Book
const names = (l: readonly Finish[]) => l.map((f) => `${f.id}${f.day ? ` ${f.day}` : ''}`)
/** `n` books finished on days in January and on in a year */
const many = (n: number, year: number) => Array.from({ length: n }, (_, i) => book(`y${year}-${i}`, { finished: [`${year}-0${1 + (i % 9)}-1${i % 10}`] }))

describe('one square per finish', () => {
  it('two finishes give two squares, also within one year; the same day twice is one', () => {
    const all = allFinishes([book('A', { finished: ['2027-01-05', '2027-03-08', '2027-03-08'], readCount: 5 })])
    expect(names(all)).toEqual(['A 2027-01-05', 'A 2027-03-08'])
    expect(all.map((f) => f.nth)).toEqual([1, 2])
    expect(new Set(all.map((f) => f.key)).size).toBe(2)
  })

  it('oldest first, equal days by title', () => {
    const all = allFinishes([book('Zoo', { finished: ['2027-02-01'] }), book('Bee', { finished: ['2027-02-01'] }), book('Old', { finished: ['2026-12-31', '2027-06-01'] })])
    expect(names(all)).toEqual(['Old 2026-12-31', 'Bee 2027-02-01', 'Zoo 2027-02-01', 'Old 2027-06-01'])
  })

  it('a did-not-finish book only has one for an earlier finish date', () => {
    expect(allFinishes([book('A', { status: 'dnf' }), book('B', { status: 'dnf', readCount: 2 })])).toEqual([])
    expect(names(allFinishes([book('A', { status: 'dnf', finished: ['2026-05-01'] })]))).toEqual(['A 2026-05-01'])
  })

  it('undated books come first, by title, and only in All years', () => {
    const all = allFinishes([book('Z'), book('D', { finished: ['2027-01-01'] }), book('A'), book('again', { status: 'reading', readCount: 1 })])
    expect(names(all)).toEqual(['A', 'again', 'Z', 'D 2027-01-01'])
    expect(all[0].season).toBeUndefined()
    expect(names(inYear(all, 2027))).toEqual(['D 2027-01-01'])
    expect(finishYears(all)).toEqual([2027])
    expect(shownSquares(all, 'all')).toHaveLength(4)
  })

  it('no square for a wish, a book on the pile, one she is reading, or a day that does not exist', () => {
    expect(allFinishes([book('W', { wish: true, finished: ['2027-01-01'] }), book('P', { status: 'want' }), book('R', { status: 'reading' })])).toEqual([])
    expect(names(allFinishes([book('X', { finished: ['2027-02-29', '2027-02-28'] })]))).toEqual(['X 2027-02-28'])
  })

  it('the season on the first and last day of each', () => {
    const days: [string, string][] = [['03-01', 'spring'], ['05-31', 'spring'], ['06-01', 'summer'], ['08-31', 'summer'], ['09-01', 'autumn'], ['11-30', 'autumn'], ['12-01', 'winter'], ['02-28', 'winter']]
    for (const [d, season] of days) expect(allFinishes([book('A', { finished: [`2027-${d}`] })])[0].season, d).toBe(season)
  })

  it('the same version on every call and on every finish in that season', () => {
    const all = allFinishes([book('A', { finished: ['2026-03-05', '2027-04-08'] })])
    expect(versionOf(all[0])).toBe(versionOf(all[1]))
    expect(lookOf(all[0]).key).toBe(lookOf(allFinishes([all[1].book])[1]).key)
    const versions = new Set(Array.from({ length: 40 }, (_, i) => versionOf({ id: `b${i}`, season: 'spring' })))
    expect([...versions].sort()).toEqual([0, 1, 2])
  })

  it('a sleep read, also through its series', () => {
    const all = allFinishes([
      book('One', { series: 'Night', seriesIndex: 1, sleepSeries: 'night', finished: ['2027-01-01'] }),
      book('Two', { series: 'Night', seriesIndex: 2, finished: ['2027-01-02'] }),
      book('Own', { sleepRead: true, finished: ['2027-01-03'] }),
      book('No', { finished: ['2027-01-04'] }),
    ])
    expect(all.map((f) => !!f.sleepRead)).toEqual([true, true, true, false])
  })
})

describe('which blanket lies on the daybed', () => {
  it('eleven squares keep last year there, twelve swap it', () => {
    const last = many(5, 2026)
    const eleven = blanketOnBed(allFinishes([...last, ...many(11, 2027)]), 2027)
    expect([eleven.year, eleven.squares.length, eleven.waiting.length]).toEqual([2026, 5, 11])
    const twelve = blanketOnBed(allFinishes([...last, ...many(12, 2027)]), 2027)
    expect([twelve.year, twelve.squares.length, twelve.waiting.length]).toEqual([2027, 12, 0])
  })

  it('the latest earlier year with finishes, never a later one; undated books are no blanket', () => {
    expect(blanketOnBed(allFinishes([...many(3, 2023), ...many(1, 2024), ...many(20, 2028)]), 2027).year).toBe(2024)
    expect(blanketOnBed(allFinishes([book('A')]), 2027)).toEqual({ year: null, squares: [], waiting: [] })
  })

  it('without an earlier year the plain cream one', () => {
    const bed = blanketOnBed(allFinishes(many(3, 2027)), 2027)
    expect([bed.year, bed.squares.length, bed.waiting.length]).toEqual([null, 0, 3])
  })

  it('a past corner shows its own year', () => {
    expect(pastBlanket(allFinishes(many(3, 2027)), 2027).squares).toHaveLength(3)
    expect(pastBlanket([], 2027).year).toBeNull()
  })

  it('opens on this year when it has a finish, else on the year on the bed', () => {
    expect(opensOn(allFinishes([...many(3, 2026), ...many(1, 2027)]), 2027)).toBe(2027)
    expect(opensOn(allFinishes(many(3, 2026)), 2027)).toBe(2026)
    expect(opensOn(allFinishes([book('A')]), 2027)).toBe('all')
  })
})

describe('the books in the basket', () => {
  it('only what she is reading now, the one she read last first', () => {
    const l = onTheHook([
      book('added', { status: 'reading', addedAt: Date.UTC(2027, 0, 3, 12) }),
      book('read', { status: 'reading', readingLog: { '2027-01-02': 0.1, '2027-01-09': 0.1, '2027-02-01': 0 } }),
      book('started', { status: 'reading', started: ['2026-01-01', '2027-01-05'] }),
      book('paused', { status: 'paused' }),
      book('dnf', { status: 'dnf' }),
      book('done'),
    ])
    expect(l.map((b) => b.id)).toEqual(['read', 'started', 'added'])
  })

  it('16 parts by progress, whatever it is counted in: at least 1, never the last', () => {
    const parts = (progress?: number, more: Partial<Book> = {}) => onTheHook([book('A', { status: 'reading', progress, ...more })])[0].parts
    expect([undefined, 0, 0.01, 0.5, 0.62, 0.99, 1].map((p) => parts(p))).toEqual([1, 1, 1, 8, 10, 15, 15])
    expect(parts(0.5, { pages: 400 })).toBe(parts(0.5, { minutes: 700, formats: ['storytel'] }))
  })
})

describe('what is new to her on this device', () => {
  const store = () => {
    const kept = new Map<string, string>()
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }
  }
  const first = [...many(3, 2026), ...many(2, 2027)]
  const all = allFinishes(first)

  it('the first opening marks everything as seen, a later finish is new once', () => {
    const s = store()
    expect(lookAt(all, inYear(all, 2027), 'k', s)).toEqual([])
    const more = allFinishes([...first, book('New', { finished: ['2027-05-01'] })])
    expect(lookAt(more, inYear(more, 2026), 'k', s)).toEqual([])
    expect(names(lookAt(more, inYear(more, 2027), 'k', s))).toEqual(['New 2027-05-01'])
    expect(lookAt(more, inYear(more, 2027), 'k', s)).toEqual([])
  })

  it('correcting a date sews nothing again, reading it again does', () => {
    const s = store()
    const at = (...finished: string[]) => allFinishes([book('A', { finished })])
    lookAt(at('2027-01-01'), at('2027-01-01'), 'k', s)
    expect(lookAt(at('2027-01-03'), at('2027-01-03'), 'k', s)).toEqual([])
    const twice = at('2027-01-03', '2027-02-01')
    expect(lookAt(twice, twice, 'k', s).map((f) => f.nth)).toEqual([2])
  })

  it('also when there was nothing at first', () => {
    const s = store()
    lookAt([], [], 'k', s)
    expect(lookAt(all, all, 'k', s)).toHaveLength(5)
  })

  it('blocked or broken storage breaks nothing', () => {
    const no = () => {
      throw new Error('blocked')
    }
    expect(lookAt(all, all, 'k', { getItem: no, setItem: no })).toEqual([])
    expect(lookAt(all, all, 'k', { getItem: () => '{}', setItem: no })).toEqual([])
    expect(lookAt(all, all, 'k', { getItem: () => 'no json', setItem: () => {} })).toEqual([])
  })

  it('per account, and a preview keeps its own', () => {
    expect(new Set([seenKey(null), seenKey('a'), seenKey('a', 'nook-blanket-year')]).size).toBe(3)
  })
})

describe('what it says', () => {
  const all = allFinishes([book('Undated'), ...many(3, 2026), ...many(2, 2027)])
  it('the captions', () => {
    expect(bedCaption(blanketOnBed(allFinishes(many(43, 2027)), 2027), 2027)).toEqual({ line: '🛏️ 2027 blanket · 43 squares' })
    expect(bedCaption(blanketOnBed(all, 2027), 2027)).toEqual({ line: '🛏️ 2026 blanket · 3 squares', small: '2027 has 2 of its first 12 squares. They wait in the basket.' })
    expect(bedCaption(blanketOnBed(allFinishes([...many(1, 2026), ...many(1, 2027)]), 2027), 2027)).toEqual({ line: '🛏️ 2026 blanket · 1 square', small: '2027 has 1 of its first 12 squares. It waits in the basket.' })
    expect(bedCaption(blanketOnBed(all, 2028), 2028).small).toBe('The first book you finish in 2028 gets the first square.')
    expect(bedCaption(blanketOnBed([], 2027), 2027)).toEqual({ line: '🛏️ A plain cream blanket', small: 'Finish a book and its square waits in the basket.' })
    expect(bedCaption(blanketOnBed(allFinishes(many(1, 2027)), 2027), 2027).small).toBe('1 of the first 12 squares is waiting in the basket.')
    expect(bedCaption(pastBlanket([], 2027), 2027, true).line).toBe('🛏️ No books finished in 2027')
  })
  it('the names', () => {
    const bed = blanketOnBed(allFinishes(many(43, 2027)), 2027)
    expect(bedName(bed)).toBe('Your 2027 blanket, 43 squares. Open it big')
    expect(bedName(bed, 'Luna')).toBe('Your 2027 blanket, 43 squares. Luna lies on it. Open it big')
    expect(bedName(blanketOnBed([], 2027), '')).toBe('A plain cream blanket. Your dog lies on it. Open it big')
    const [f] = allFinishes([book('Circe', { finished: ['2027-03-12'], sleepRead: true })])
    expect(squareName(f)).toBe('Circe, finished 12 March 2027, sleep read')
    expect(squareName(all[0])).toBe('Undated, finished, no date')
    expect([basketName(3, 0), basketName(1, 1), basketName(0, 3)]).toEqual([
      'Your wool basket, 3 books in progress. Open it',
      'Your wool basket, 1 book in progress, 1 finished square waiting. Open it',
      'Your wool basket, no books in progress, 3 finished squares waiting. Open it',
    ])
  })
  it('the count, the times read and how far', () => {
    expect(countLine(all, 'all')).toBe('6 squares, the first one without a date')
    expect(countLine(all.slice(1), 'all')).toBe('5 squares, from 2026 to 2027')
    expect(countLine(all, 2027)).toBe('2 squares, one for every book you finished')
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(nthText)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd'])
    const reading = (more: Partial<Book>) => book('A', { status: 'reading', ...more })
    expect(readLong(reading({ progress: 0.62, pages: 400 }))).toBe('62% · page 248 of 400')
    expect(readLong(reading({ progress: 0.62, minutes: 710 }))).toBe('62% · 7 h 20 of 11 h 50')
    expect(readLong(reading({ progress: 0.62 }))).toBe('62% read')
    expect([readLong(reading({ pages: 300 })), readShort(reading({ progress: 0 }))]).toEqual(['Just started', 'Just started'])
    // a share that can't be: shown as none or all of the book, and not changed
    const odd = reading({ progress: 1.7, pages: 400 })
    expect([readShort(odd), readLong(odd), odd.progress]).toEqual(['100% read', '100% · page 400 of 400', 1.7])
    expect([readShort(reading({ progress: -0.2 })), readLong(reading({ progress: -0.2, pages: 400 }))]).toEqual(['Just started', 'Just started'])
  })
})

describe('the made-up books of the previews', () => {
  const of = (p: BlanketPreview, year = 2027) => {
    const all = allFinishes(blanketDemoBooks(p))
    return [blanketOnBed(all, year).year, inYear(all, year).length, all.length, onTheHook(blanketDemoBooks(p)).length]
  }
  it('have the numbers of the design', () => {
    expect(of('nook-blanket-first')).toEqual([null, 0, 0, 0])
    expect(of('nook-blanket-one')).toEqual([null, 1, 1, 1])
    expect(of('nook-blanket-year')).toEqual([2027, 43, 43, 3])
    expect(of('nook-blanket-full')).toEqual([2027, 130, 130, 6])
    expect(of('nook-blanket-january')).toEqual([2026, 3, 102, 1])
    expect(of('nook-blanket-all')).toEqual([2027, 43, 412, 2])
    expect(allFinishes(blanketDemoBooks('nook-blanket-year')).some((f) => f.book.title === 'The Drowsy Quay' && f.sleepRead)).toBe(true)
  })
})
