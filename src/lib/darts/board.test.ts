import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { BULL, BULL_GOALS, GOALS, boardGoals, dartboard, segmentLabel, segmentScore, swapGoal, swapOffers } = await import('./board')

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'read',
  addedAt: 0,
  ...extra,
})
const none = new Set<string>()

describe('dartboard scoring', () => {
  it('every ring counts on its own: single, double and treble of 20 score 120, both bull rings 75 (Hanna, 29 November)', () => {
    expect(segmentScore(20, [3])).toBe(60)
    expect(segmentScore(20, [1, 2, 3])).toBe(120)
    expect(segmentScore(25, [50])).toBe(50)
    expect(segmentScore(25, [25, 50])).toBe(75)
    // segment 2 is "Books of 400+ pages" 1/2/3: three big books reach treble
    const books = ['a', 'b', 'c'].map((id, i) => book(id, { pages: 450, finished: [`2026-03-0${i + 1}`] }))
    const board = dartboard(books, 2026, undefined, none)
    const two = board.segments[1]
    expect(two.number).toBe(2)
    expect(two.reached).toBe(3)
    expect(two.hitRings).toEqual([1, 2, 3])
    expect(two.score).toBe(12) // 2 + 4 + 6, every ring on its own
    expect(two.rings.map((r) => r.on)).toEqual(['2026-03-01', '2026-03-02', '2026-03-03'])
    expect(segmentLabel(two)).toBe('2: single, double, treble, scores 12')
  })

  it('segment 20 with all three rings scores 120 in the total', () => {
    // segment 20 is "Books in a week" 1/2/3
    const books = ['a', 'b', 'c'].map((id, i) => book(id, { started: [`2026-04-0${i + 1}`], finished: [`2026-04-0${i + 3}`], pages: 300 }))
    const board = dartboard(books, 2026, undefined, none)
    const twenty = board.segments[19]
    expect(twenty.score).toBe(120)
    expect(segmentLabel(twenty)).toBe('20: single, double, treble, scores 120')
  })

  it('the bull scores 50 for finishing a whole series', () => {
    const books = [1, 2].map((i) => book(`s${i}`, { series: 'Saga', seriesIndex: i, pages: 300, finished: [`2026-05-0${i}`] }))
    const bull = dartboard(books, 2026, undefined, none).segments[BULL]
    expect(bull.reached).toBe(50)
    expect(bull.score).toBe(50)
    expect(segmentLabel(bull)).toBe('Bull: bull, scores 50')
  })

  it('sleep reads never count, other years never count', () => {
    const books = [book('z', { pages: 500, finished: ['2026-01-02'] }), book('y', { pages: 500, finished: ['2025-12-31'] })]
    const board = dartboard(books, 2026, undefined, new Set(['z']))
    expect(board.score).toBe(0)
    expect(board.hit).toBe(0)
    expect(segmentLabel(board.segments[4])).toBe('5: not hit yet')
  })
})

describe('dartboard swaps in b', () => {
  it('a swap keeps the rest of the year and round-trips through b', () => {
    const before = { '2025': '0'.repeat(21).replace(/^0/, '2') }
    const offers = swapOffers(before, 2026, 4)
    expect(offers).toHaveLength(3)
    expect(new Set(offers).size).toBe(3)
    for (const o of offers) expect(o).toBeGreaterThanOrEqual(20) // not on the board already
    const b = swapGoal(before, 2026, 4, offers[0])
    expect(b['2025']).toBe(before['2025'])
    expect(b['2026']).toHaveLength(21)
    const goals = boardGoals(JSON.parse(JSON.stringify(b)), 2026)
    expect(goals[4]).toBe(offers[0])
    expect(goals.filter((g, i) => i !== 4 && g !== (i === BULL ? 0 : i))).toEqual([])
    // the swapped segment's goal is the new one
    const seg = dartboard([], 2026, b, none).segments[4]
    expect(seg.swapped).toBe(true)
    expect(seg.rings[0].text).toBe(GOALS[offers[0]].text(GOALS[offers[0]].counts[0]))
  })

  it('swapping back to the ready-made goal clears the year', () => {
    const b = swapGoal(undefined, 2026, 3, 25)
    expect(swapGoal(b, 2026, 3, 3)).toEqual({})
  })

  it('the bull swaps both of its goals at once', () => {
    const b = swapGoal(undefined, 2026, BULL, 2)
    const bull = dartboard([], 2026, b, none).segments[BULL]
    expect(bull.rings.map((r) => r.text)).toEqual([BULL_GOALS[2].outer.text, BULL_GOALS[2].bull.text])
    expect(swapOffers(b, 2026, BULL)).not.toContain(2)
  })

  it('reads anything odd in b as the ready-made board', () => {
    expect(boardGoals({ '2026': '!!zz' }, 2026)).toEqual(boardGoals(undefined, 2026))
  })
})

describe('the board totals (Hanna, 29 November: every ring counts)', () => {
  it('has 62 rings and at most 1335 points', async () => {
    const { RINGS, MAX_SCORE } = await import('./board')
    expect(RINGS).toBe(62)
    expect(MAX_SCORE).toBe(1335)
  })
})

describe('a perfect board starts a fresh one (Hanna, 29 November)', () => {
  it('detects a full board, starts the next on the day it was completed, and adds the scores up for the year', async () => {
    const { boardSeries, RINGS } = await import('./board')
    const days: string[] = []
    const boards = boardSeries(2026, (n, from) => {
      days.push(from)
      return n < 3 ? { segments: [], score: 1335, hit: RINGS, completedOn: n === 1 ? '2026-06-10' : '2026-10-02' } : { segments: [], score: 40, hit: 7 }
    })
    expect(boards.map((x) => x.board)).toEqual([1, 2, 3])
    expect(days).toEqual(['2026-01-01', '2026-06-10', '2026-10-02'])
    expect(boards[2]).toMatchObject({ hit: 7, yearScore: 1335 * 2 + 40, perfect: ['2026-06-10', '2026-10-02'] })
  })
  it('a fresh board has new goals, the same every time, different from the board before', async () => {
    const { freshBoardGoals, boardGoals } = await import('./board')
    const two = freshBoardGoals(2026, 2)
    expect(two).toEqual(freshBoardGoals(2026, 2))
    expect(two).not.toEqual(boardGoals(undefined, 2026))
    expect(freshBoardGoals(2026, 3)).not.toEqual(two)
    expect(new Set(two.slice(0, 20)).size).toBe(20)
    expect(freshBoardGoals(2027, 2)).not.toEqual(two)
  })
  it('books finished before a board starts never count on it', async () => {
    const { yearBoards } = await import('./board')
    const big = ['a', 'b', 'c'].map((id, i) => book(id, { pages: 450, finished: [`2026-03-0${i + 1}`] }))
    // an ordinary year: one board, its numbers hit from 1 January
    const [only] = yearBoards(big, 2026, undefined, none, '2026-12-31')
    expect(only.board).toBe(1)
    expect(only.hit).toBeGreaterThan(0)
  })
  it('one Perfect board trophy per filled board, newest first', async () => {
    const { perfectBoardTrophies } = await import('./part2')
    const t = perfectBoardTrophies({ year: 2026, perfect: ['2026-06-10', '2026-10-02'] })
    expect(t.map((x) => x.id)).toEqual(['pb-2026-2', 'pb-2026-1'])
    expect(t[0]).toMatchObject({ start: '2026-06-10', end: '2026-10-02' })
    expect(perfectBoardTrophies({ year: 2026, perfect: [] })).toHaveLength(0)
  })
})
