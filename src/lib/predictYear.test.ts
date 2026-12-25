import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { demoShelf } from './devDemo'
import { cleanRoom, mergeRoom, roomBytes, ROOM_BUDGET } from './gamesRoom'
import {
  GUESS_BUDGET,
  cleanGuesses,
  demoGuess,
  guessBytes,
  guessCardYear,
  guessStep,
  guessedSoFar,
  hasGuesses,
  mergeGuesses,
  peekDue,
  peekRows,
  revealDue,
  revealLine,
  revealRows,
  verdict,
  yearReal,
} from './predictYear'
import type { YearGuess } from './predictYear'
import { predictDemoShelf } from './predictYearDemo'

const book = (over: Partial<Book> & { id: string }): Book => ({ title: over.id, authors: ['A'], status: 'want', addedAt: Date.UTC(2026, 0, 1), editedAt: 0, ...over }) as Book

describe('verdict (T-0253)', () => {
  it('numbers: equal is spot on, within max(2, 20 %) close, one past it not even close', () => {
    expect(verdict('s', 27, 27)).toBe('spot')
    // small numbers: at least 2 either way
    expect(verdict('s', 5, 3)).toBe('close')
    expect(verdict('s', 6, 3)).toBe('far')
    expect(verdict('f', 0, 2)).toBe('close')
    // 20 % of 30 is 6
    expect(verdict('s', 24, 30)).toBe('close')
    expect(verdict('s', 36, 30)).toBe('close')
    expect(verdict('s', 23, 30)).toBe('far')
    expect(verdict('s', 37, 30)).toBe('far')
    // rounded: 20 % of 27 is 5.4 → 5
    expect(verdict('s', 32, 27)).toBe('close')
    expect(verdict('s', 33, 27)).toBe('far')
    // 20 % of 28 is 5.6 → 6
    expect(verdict('f', 34, 28)).toBe('close')
  })

  it('the pile: max(2, 10 %)', () => {
    expect(verdict('p', 40, 40)).toBe('spot')
    expect(verdict('p', 44, 40)).toBe('close')
    expect(verdict('p', 45, 40)).toBe('far')
    expect(verdict('p', 36, 40)).toBe('close')
    expect(verdict('p', 35, 40)).toBe('far')
    expect(verdict('p', 12, 10)).toBe('close')
    expect(verdict('p', 13, 10)).toBe('far')
    // 10 % of 46 is 4.6 → 5
    expect(verdict('p', 51, 46)).toBe('close')
    expect(verdict('p', 52, 46)).toBe('far')
  })

  it('the month: a best month is spot on, one either side close, December and January not neighbours', () => {
    expect(verdict('m', 5, [5])).toBe('spot')
    expect(verdict('m', 4, [5])).toBe('close')
    expect(verdict('m', 6, [5])).toBe('close')
    expect(verdict('m', 3, [5])).toBe('far')
    expect(verdict('m', 12, [1])).toBe('far')
    expect(verdict('m', 1, [12])).toBe('far')
    expect(verdict('m', 11, [12])).toBe('close')
    // a tie: every tied month counts as the best
    expect(verdict('m', 9, [3, 9])).toBe('spot')
    expect(verdict('m', 8, [3, 9])).toBe('close')
    // no pages at all
    expect(verdict('m', 3, [])).toBe('far')
  })

  it('the line under the rows, by how many were spot on', () => {
    const g: YearGuess = { s: 2, m: 3, at: 1 }
    const real = { s: 2, m: [3], mPages: 100, f: 0, p: 0 }
    expect(revealLine(revealRows(g, real))).toBe('You knew all along!')
    expect(revealLine(revealRows(g, { ...real, s: 9 }))).toBe('Good guessing!')
    expect(revealLine(revealRows(g, { ...real, s: 9, m: [8] }))).toBe("Next year's a new guess!")
  })

  it('reveal rows leave skipped guesses out and read as one sentence', () => {
    const rows = revealRows({ s: 25, m: 3, f: null, p: null, at: 1 }, { s: 27, m: [5], mPages: 1240, f: 2, p: 46 })
    expect(rows.map((r) => r.key)).toEqual(['s', 'm'])
    expect(rows[0].sentence).toBe('Sleep reads: you guessed 25, it was 27. Close.')
    expect(rows[1]).toMatchObject({ guessed: 'March', real: 'May', verdict: 'far' })
    expect(revealRows({ p: 1040, at: 1 }, { s: 0, m: [], mPages: 0, f: 0, p: 1040 })[0].sentence).toBe('Pile on 31 Dec: you guessed 1,040, it was 1,040. Spot on.')
  })
})

describe('saving the guesses', () => {
  it('cleans bad values and keeps the last seven years', () => {
    const raw: Record<string, unknown> = { nope: { at: 1 }, 2030: 'x', 2031: { s: 3 } }
    for (let y = 2027; y <= 2040; y++) if (y !== 2030 && y !== 2031) raw[y] = { s: 1.5, m: 13, f: -1, p: null, sealed: 5, made: '2027-01-03', peek: 'x', at: y }
    const g = cleanGuesses(raw)!
    expect(Object.keys(g)).toEqual(['2034', '2035', '2036', '2037', '2038', '2039', '2040'])
    expect(g['2040']).toEqual({ p: null, sealed: 5, made: '2027-01-03', at: 2040 })
    expect(cleanGuesses({ 2027: { s: 1000, m: 0, at: 1 } })).toEqual({ 2027: { at: 1 } })
    expect(cleanGuesses(null)).toBeUndefined()
  })

  it('per year the newer copy wins, from either side', () => {
    const a = { 2027: { s: 1, at: 5 }, 2028: { s: 1, at: 1 } }
    const b = { 2027: { s: 2, at: 4 }, 2028: { s: 2, at: 9 } }
    expect(mergeGuesses(a, b)).toEqual({ 2027: { s: 1, at: 5 }, 2028: { s: 2, at: 9 } })
    expect(mergeGuesses(b, a)).toEqual({ 2027: { s: 1, at: 5 }, 2028: { s: 2, at: 9 } })
    // and through the games room, as the server merges it
    expect(mergeRoom({ guess: a }, { guess: b }).guess).toEqual({ 2027: { s: 1, at: 5 }, 2028: { s: 2, at: 9 } })
    expect(cleanRoom({ guess: a }).guess).toEqual(a)
  })

  it('seven years at their very most fit the budget, and the fullest room still fits its own', () => {
    const big: YearGuess = { s: 999, m: 12, f: 999, p: 999, sealed: Number.MAX_SAFE_INTEGER, made: '2099-01-14', peek: Number.MAX_SAFE_INTEGER, at: Number.MAX_SAFE_INTEGER }
    const all = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [String(2027 + i), big]))
    const g = cleanGuesses(all)!
    expect(Object.keys(g)).toHaveLength(7)
    expect(guessBytes(g)).toBeLessThan(GUESS_BUDGET)
    expect(roomBytes(cleanRoom({ guess: all }))).toBeLessThan(ROOM_BUDGET)
  })
})

describe('when the card, the peek and the reveal show', () => {
  it('the January card: 1–14 January until sealed', () => {
    expect(guessCardYear(undefined, '2027-01-01')).toBe(2027)
    expect(guessCardYear(undefined, '2027-01-14')).toBe(2027)
    expect(guessCardYear(undefined, '2027-01-15')).toBeNull()
    expect(guessCardYear(undefined, '2027-02-01')).toBeNull()
    expect(guessCardYear({ 2027: { s: 1, at: 1 } }, '2027-01-05')).toBe(2027)
    expect(guessCardYear({ 2027: { s: 1, sealed: 2, at: 2 } }, '2027-01-05')).toBeNull()
  })

  it('the step: the first guess not yet made or skipped', () => {
    expect(guessStep(undefined)).toBe(0)
    expect(guessStep({ s: null, at: 1 })).toBe(1)
    expect(guessStep({ s: 3, m: 4, f: null, at: 1 })).toBe(3)
    expect(guessStep({ s: 3, m: 4, f: null, p: 2, at: 1 })).toBe(4)
    expect(guessedSoFar({ s: 25, m: 3, f: null, at: 1 })).toBe('Guessed so far: Sleep reads 25 · Best month March')
    expect(guessedSoFar({ s: null, at: 1 })).toBeNull()
  })

  it('the peek: in July, once, only for a sealed year with a guess', () => {
    const g = demoGuess(2027)
    expect(peekDue(g, 2027, '2027-06-30')).toBe(false)
    expect(peekDue(g, 2027, '2027-07-01')).toBe(true)
    expect(peekDue(g, 2027, '2027-07-31')).toBe(true)
    expect(peekDue(g, 2027, '2027-08-01')).toBe(false)
    expect(peekDue({ ...g, peek: 5 }, 2027, '2027-07-02')).toBe(false)
    expect(peekDue({ ...g, sealed: undefined }, 2027, '2027-07-02')).toBe(false)
    const none = { s: null, m: null, f: null, p: null, sealed: 1, at: 1 }
    expect(hasGuesses(none)).toBe(false)
    expect(peekDue(none, 2027, '2027-07-02')).toBe(false)
  })

  it('the reveal: from 31 December on, for a sealed year with a guess', () => {
    const g = demoGuess(2027)
    expect(revealDue(g, 2027, '2027-12-30')).toBe(false)
    expect(revealDue(g, 2027, '2027-12-31')).toBe(true)
    expect(revealDue(g, 2027, '2028-03-01')).toBe(true)
    expect(revealDue({ ...g, sealed: undefined }, 2027, '2027-12-31')).toBe(false)
    expect(revealDue({ s: null, sealed: 1, at: 1 }, 2027, '2027-12-31')).toBe(false)
  })
})

describe('what counts', () => {
  it('sleep read finishes, the best month by pages (ties), finished series, the pile', () => {
    const books = [
      book({ id: 'z1', sleepRead: true, status: 'read', finished: ['2026-12-30', '2027-02-01', '2027-08-01'], readCount: 3 }),
      book({ id: 'a', pages: 100, status: 'read', readingLog: { '2027-03-02': 1 }, finished: ['2027-03-02'], readCount: 1 }),
      book({ id: 'b', pages: 100, status: 'read', readingLog: { '2027-05-02': 1 }, finished: ['2027-05-02'], readCount: 1 }),
      book({ id: 's1', series: 'Owls', seriesIndex: 1, status: 'read', finished: ['2026-04-01'], readCount: 1 }),
      book({ id: 's2', series: 'Owls', seriesIndex: 2, status: 'read', finished: ['2027-06-01'], readCount: 1 }),
      book({ id: 'pile1', addedAt: Date.UTC(2027, 10, 20) }),
      book({ id: 'pile2', addedAt: Date.UTC(2027, 10, 21) }),
    ]
    expect(yearReal(books, 2027, '2027-12-31')).toEqual({ s: 2, m: [3, 5], mPages: 100, f: 1, p: 2 })
    // so far, on 1 July
    expect(yearReal(books, 2027, '2027-07-01')).toMatchObject({ s: 1, m: [3, 5], f: 1 })
    expect(peekRows(demoGuess(2027), yearReal(books, 2027, '2027-07-01'))).toEqual([
      'Sleep reads · you guessed 25 · so far 1',
      'Best month · you guessed March · best so far March and May (100 pages)',
      'Series finished · you guessed 5 · so far 1',
      'Pile on 31 Dec · you guessed 40 · pile now 2',
    ])
    expect(yearReal([], 2027, '2027-12-31').m).toEqual([])
  })

  it("the reveal preview's demo shelf shows all three verdicts, and only ever replaces a demo shelf", () => {
    const shelf = predictDemoShelf(demoShelf('2026-12-24'), '2027-12-31', true)!
    const rows = revealRows(demoGuess(2027), yearReal(shelf, 2027, '2027-12-31'))
    expect(new Set(rows.map((r) => r.verdict))).toEqual(new Set(['spot', 'close', 'far']))
    expect(predictDemoShelf([book({ id: 'real-1' })], '2027-12-31', true)).toBeNull()
    expect(predictDemoShelf([], '2027-12-31', true)).toBeNull()
  })
})
