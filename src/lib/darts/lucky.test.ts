import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { luckyDart } = await import('./lucky')
const { play501 } = await import('./game')
const { banterLine, callerLine, callerText } = await import('./caller')

/** The lucky dart of the day and the show's words (T-0150). */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'want',
  addedAt: 0, pileFrom: '2026-12-01',
  ...over,
})

describe('lucky dart', () => {
  const books = [
    book('s1', { title: 'Saga 1', series: 'Saga', seriesIndex: 1, status: 'read', readCount: 1 }),
    book('s2', { title: 'Saga 2', series: 'Saga', seriesIndex: 2 }),
    book('s3', { title: 'Saga 3', series: 'Saga', seriesIndex: 3 }),
    book('sleepy', { sleepRead: true }),
    book('solo'),
    book('other'),
  ]

  it('never picks book 3 before book 2, nor a sleep read', () => {
    const picked = new Set<string>()
    for (let d = 1; d <= 60; d++) picked.add(luckyDart(books, `2026-${String(Math.ceil(d / 28)).padStart(2, '0')}-${String(((d - 1) % 28) + 1).padStart(2, '0')}`)!.id)
    expect(picked.has('s3')).toBe(false)
    expect(picked.has('sleepy')).toBe(false)
    expect(picked.has('s2')).toBe(true)
  })

  it('stays the same all day, whatever order the books are in', () => {
    const a = luckyDart(books, '2026-11-29')
    expect(luckyDart([...books].reverse(), '2026-11-29')).toBe(a)
  })

  it('has nothing to land on with an empty pile', () => {
    expect(luckyDart([book('r', { status: 'read' })], '2026-11-29')).toBeNull()
  })
})

describe('caller and banter', () => {
  it('uses her nickname and the opponent name', () => {
    expect(callerText({ kind: 'leg-her', leg: 1 }, 'Queen', 'Worm')).toBe('Game shot, and the leg, to Queen!')
    expect(callerText({ kind: 'match-worm', leg: 1 }, 'Queen', 'Worm')).toBe('Game shot, and the match, to Worm. Rematch!')
  })

  it('calls the kick-off, and stays quiet after 3 days', () => {
    const g = play501({}, [], { from: '2026-11-29', today: '2026-11-29' })
    expect(callerLine(g, 'Queen', 'Worm', '2026-11-29')).toBe('Leg 1. Queen to throw first. Game on!')
    const later = play501({}, [], { from: '2026-11-29', today: '2026-12-05' })
    expect(callerLine(later, 'Queen', 'Worm', '2026-12-05')).toBeNull()
  })

  it('asks for a finished book at or below 0', () => {
    const g = play501({ '2026-11-29': { pages: 600, books: { a: 600 } } }, [], { from: '2026-11-29', today: '2026-11-29' })
    expect(callerLine(g, 'Queen', 'Worm', '2026-11-29')).toBe('Queen, you require a finished book or a quarter mark.')
  })

  it('banter is the same all day and never says she did not read', () => {
    const g = play501({}, [], { from: '2026-11-01', today: '2026-11-29' })
    const a = banterLine(g, {}, 'Queen', '2026-11-29')
    expect(banterLine(g, {}, 'Queen', '2026-11-29')).toBe(a)
    expect(a).not.toMatch(/didn't read|did not read/)
    const away = { '2026-11-20': { pages: 30, books: {} } }
    expect(banterLine(play501(away, [], { from: '2026-11-01', today: '2026-11-29' }), away, 'Queen', '2026-11-29')).toBe('Missed you! I kept reading, sorry.')
  })
})
