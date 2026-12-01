import { describe, expect, it } from 'vitest'
import { PUZZLE_BADGES, bookwormOn, headToHead, hintsFor, marked, puzzleStats } from './puzzleStats'
import type { PuzzleLog } from './puzzleStats'
import { FLIGHTS, flightHint, isEarned } from './rewards'

describe('the checkout puzzle record', () => {
  it('a solve is never undone, and a no-hint solve stays no-hint', () => {
    let log: PuzzleLog = {}
    log = marked(log, '2026-12-01', 'x')
    log = marked(log, '2026-12-01', 'h')
    expect(log['2026-12-01']).toBe('h')
    log = marked(log, '2026-12-01', 'x')
    expect(log['2026-12-01']).toBe('h')
    log = marked(log, '2026-12-02', 'n')
    log = marked(log, '2026-12-02', 'h')
    expect(log['2026-12-02']).toBe('n')
  })
  it('counts solves, no-hint solves and runs; a missed day just restarts the run', () => {
    const log: PuzzleLog = { '2026-12-01': 'n', '2026-12-02': 'h', '2026-12-03': 'n', '2026-12-05': 'x', '2026-12-06': 'n' }
    expect(puzzleStats(log, '2026-12-06')).toEqual({ solved: 4, noHint: 3, run: 1, bestRun: 3 })
    // today still open: yesterday's run is still alive
    expect(puzzleStats(log, '2026-12-07').run).toBe(1)
    expect(puzzleStats(log, '2026-12-08').run).toBe(0)
  })

  it('a repaired day (skip days) keeps the run going, but only solved days count in it', () => {
    const log: PuzzleLog = { '2026-12-01': 'n', '2026-12-02': 'h', '2026-12-04': 'n', '2026-12-05': 'n' }
    expect(puzzleStats(log, '2026-12-05')).toMatchObject({ run: 2, bestRun: 2 })
    expect(puzzleStats(log, '2026-12-05', new Set(['2026-12-03']))).toMatchObject({ solved: 4, run: 4, bestRun: 4 })
    // a repaired day on its own is no run
    expect(puzzleStats({}, '2026-12-05', new Set(['2026-12-04'])).run).toBe(0)
    // yesterday repaired, today still open: the run is still alive
    expect(puzzleStats({ '2026-12-03': 'n' }, '2026-12-05', new Set(['2026-12-04'])).run).toBe(1)
  })
  it('the Bookworm is the same all day and wins some, loses some', () => {
    expect(bookwormOn('2026-12-01')).toEqual(bookwormOn('2026-12-01'))
    const days = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))
    const wins = days.filter((d) => bookwormOn(d).solved).length
    expect(wins).toBeGreaterThan(40)
    expect(wins).toBeLessThan(115)
    const log = Object.fromEntries(days.map((d) => [d, 'n' as const]))
    expect(headToHead(log)).toEqual({ you: 120, worm: wins })
  })
  it('hints go first dart, finishing double, whole way', () => {
    expect(hintsFor('T20, T11, D14')).toEqual(['Start with a treble.', 'Finish on double 14.', 'One way: T20, T11, D14'])
    expect(hintsFor('25, Bull')).toEqual(['Start with the outer bull (25).', 'Finish on the bull.', 'One way: 25, Bull'])
    expect(hintsFor('D20')[0]).toBe('One dart does it.')
  })
  it('badges and the Checkout flight come from solved puzzles', () => {
    const s = { solved: 100, noHint: 10, run: 0, bestRun: 3 }
    expect(PUZZLE_BADGES.filter((b) => b.earned(s)).map((b) => b.id)).toEqual(['first', 'king'])
    const flight = FLIGHTS.find((f) => f.id === 'checkout')!
    const rec = { legsWon: 0, matchesWon: 0, had180: false, nineDarter: false }
    expect(isEarned(flight, { ...rec, puzzlesSolved: 29 })).toBe(false)
    expect(isEarned(flight, { ...rec, puzzlesSolved: 30 })).toBe(true)
    expect(flightHint(flight, { ...rec, puzzlesSolved: 29 })).toBe('1 more checkout puzzle solved')
  })
})

describe('the puzzle on the Calendar page and in the year wrap-up', () => {
  it('a day she played gets a line, other days none', async () => {
    const { puzzleDayLine } = await import('./puzzleStats')
    const { checkoutOfTheDay } = await import('./checkout')
    const n = checkoutOfTheDay('2026-12-01').score
    expect(puzzleDayLine({ '2026-12-01': 'n' }, '2026-12-01')).toBe(`Checkout ${n} · solved ✓`)
    expect(puzzleDayLine({ '2026-12-01': 'h' }, '2026-12-01')).toBe(`Checkout ${n} · solved with a hint ✓`)
    expect(puzzleDayLine({ '2026-12-01': 'x' }, '2026-12-01')).toBe(`Checkout ${n} · not solved`)
    expect(puzzleDayLine({}, '2026-12-01')).toBeNull()
  })
  it('the year rows count only that year', async () => {
    const { yearPuzzleRows } = await import('./puzzleStats')
    expect(yearPuzzleRows({}, 2026)).toEqual([])
    const rows = yearPuzzleRows({ '2025-12-31': 'n', '2026-01-01': 'n', '2026-01-02': 'h', '2026-01-05': 'x' }, 2026)
    expect(rows[0]).toEqual(['Checkout puzzles solved', '2'])
    expect(rows[1]).toEqual(['Best puzzle run', '2 days'])
    expect(rows[2][0]).toBe('Checkouts vs The Bookworm')
    expect(rows[2][1]).toMatch(/^2 – [0-3]$/)
  })
})
