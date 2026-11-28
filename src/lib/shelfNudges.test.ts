import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'
import type { BookDims } from './shelfLayout'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { MATCH_GLOW, STACK_MAX, readingGlow, shelfNudges, stackCameraOffset, stackHeight } = await import('./shelfNudges')

const ALL = { readingGlow: true, seriesGaps: true, readingSpot: true }
const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Rick Riordan'],
  color: '#888888',
  status: 'want',
  addedAt: 1_700_000_000_000,
  editedAt: 1_700_000_000_000,
  ...extra,
})
const inSeries = (id: string, index: number, extra: Partial<Book> = {}) => book(id, { series: 'Percy Jackson', seriesIndex: index, ...extra })

describe('the reading glow (T-0138, D-0106 §4)', () => {
  it('glows more near the end than at the start, and always less than a search match', () => {
    const n = shelfNudges([book('near', { status: 'reading', progress: 0.9 }), book('start', { status: 'reading', progress: 0.1 })], ALL)
    const near = n.glow.get('near')!
    const start = n.glow.get('start')!
    expect(near).toBeGreaterThan(start)
    expect(start).toBeGreaterThan(0)
    expect(near).toBeLessThan(MATCH_GLOW)
    expect(start).toBeLessThan(MATCH_GLOW)
  })

  it('goes from 0.15 to 0.5 of a match, with no progress counting as the start', () => {
    expect(readingGlow(0)).toBeCloseTo(0.15 * MATCH_GLOW)
    expect(readingGlow(1)).toBeCloseTo(0.5 * MATCH_GLOW)
    expect(readingGlow(undefined)).toBeCloseTo(readingGlow(0))
    expect(readingGlow(3)).toBeCloseTo(readingGlow(1))
  })

  it('only books on Reading glow: not paused, want, read or did-not-finish', () => {
    const n = shelfNudges(
      [book('r', { status: 'reading' }), book('p', { status: 'paused' }), book('w'), book('d', { status: 'read' }), book('x', { status: 'dnf' })],
      ALL,
    )
    expect([...n.glow.keys()]).toEqual(['r'])
  })

  it('is gone when its switch is off', () => {
    expect(shelfNudges([book('r', { status: 'reading', progress: 0.5 })], { ...ALL, readingGlow: false }).glow.size).toBe(0)
  })
})

describe('sleep reads never count (D-0106 §3)', () => {
  it('a sleep read on Reading does not glow, is not in the stack and its series shows no gaps', () => {
    const books = [inSeries('1', 1, { status: 'read' }), inSeries('2', 2, { status: 'reading', progress: 0.5, sleepRead: true }), inSeries('3', 3)]
    const n = shelfNudges(books, ALL)
    expect(n.glow.has('2')).toBe(false)
    expect(n.stack).toEqual([])
    expect(n.gaps.size).toBe(0)
  })

  it('a whole series marked as a sleep read shows no gaps and none of it glows', () => {
    const books = [inSeries('1', 1, { status: 'reading', sleepSeries: 'percy jackson' }), inSeries('2', 2, { sleepSeries: 'percy jackson' })]
    const n = shelfNudges(books, ALL)
    expect(n.glow.size).toBe(0)
    expect(n.gaps.size).toBe(0)
    expect(n.stack).toEqual([])
  })
})

describe('series gaps (D-0106 §5)', () => {
  const series = [inSeries('1', 1, { status: 'read' }), inSeries('2', 2, { status: 'reading', progress: 0.3 }), inSeries('3', 3), inSeries('4', 4)]

  it('with book 2 on Reading, books 3 and 4 (never read) are gaps; books 1 and 2 are not', () => {
    const n = shelfNudges(series, ALL)
    expect([...n.gaps].sort()).toEqual(['3', '4'])
  })

  it('a never-read paused book in a series being read is not a gap', () => {
    const n = shelfNudges([...series, inSeries('5', 5, { status: 'paused', progress: 0.2 })], ALL)
    expect(n.gaps.has('5')).toBe(false)
    expect([...n.gaps].sort()).toEqual(['3', '4'])
  })

  it('a standalone is never a gap', () => {
    const n = shelfNudges([...series, book('alone', { authors: ['Someone Else'], title: 'On its own' })], ALL)
    expect(n.gaps.has('alone')).toBe(false)
  })

  it('a series with nothing on Reading has no gaps', () => {
    const n = shelfNudges([inSeries('1', 1, { status: 'read' }), inSeries('2', 2), inSeries('3', 3, { status: 'paused' })], ALL)
    expect(n.gaps.size).toBe(0)
  })

  it('a book read before (a re-read waiting) is not a gap; only the series being read gets gaps', () => {
    const other = [book('a', { series: 'Kane Chronicles', seriesIndex: 1 }), book('b', { series: 'Kane Chronicles', seriesIndex: 2 })]
    const n = shelfNudges([...series, inSeries('5', 5, { readCount: 1, status: 'want' }), ...other], ALL)
    expect([...n.gaps].sort()).toEqual(['3', '4'])
  })

  it('are gone when its switch is off', () => {
    expect(shelfNudges(series, { ...ALL, seriesGaps: false }).gaps.size).toBe(0)
  })
})

describe('the Now-reading stack (D-0106 §6)', () => {
  it('holds at most 4 books, nearest the end first, and no sleep reads', () => {
    const books = [
      book('a', { status: 'reading', progress: 0.2 }),
      book('b', { status: 'reading', progress: 0.95 }),
      book('c', { status: 'reading', progress: 0.5 }),
      book('d', { status: 'reading' }),
      book('e', { status: 'reading', progress: 0.7 }),
      book('s', { status: 'reading', progress: 0.99, sleepRead: true }),
      book('p', { status: 'paused', progress: 0.9 }),
    ]
    const n = shelfNudges(books, ALL)
    expect(STACK_MAX).toBe(4)
    expect(n.stack).toEqual(['b', 'e', 'c', 'a'])
  })

  it('is empty when its switch is off', () => {
    expect(shelfNudges([book('a', { status: 'reading' })], { ...ALL, readingSpot: false }).stack).toEqual([])
  })
})

describe("the stack's camera offset (D-0106 §6)", () => {
  const dims: BookDims[] = [
    { w: 0.2, h: 0.3, t: 0.03 },
    { w: 0.2, h: 0.3, t: 0.04 },
  ]

  it('is 0 when the stack is off or holds no books', () => {
    expect(stackCameraOffset(false, dims)).toBe(0)
    expect(stackCameraOffset(true, [])).toBe(0)
    expect(stackCameraOffset(false, [])).toBe(0)
  })

  it('when the stack shows, is above 0 and at most its height', () => {
    const offset = stackCameraOffset(true, dims)
    expect(offset).toBeGreaterThan(0)
    expect(offset).toBeLessThanOrEqual(stackHeight(dims))
    expect(stackHeight(dims)).toBeCloseTo(0.07)
  })
})
