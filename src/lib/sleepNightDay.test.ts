import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

/**
 * Sleep reads count for the night before (Hanna, 28 December 2026): a sleep read updated or
 * finished before 6am goes on the day before; other books keep the day they are updated.
 */

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/server/openLibrary', () => ({ getWorkDetails: async () => null, searchBooks: async () => [] }))
vi.mock('#/server/storytel', () => ({}))

const { nightDay, readingDay } = await import('./sleepSeries')
const { finishPatch, stepPatch } = await import('./quickUpdate')
const { importStorytelBooks } = await import('./storytelImport')

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'reading',
  progress: 0.2,
  pages: 100,
  addedAt: 1,
  editedAt: 100,
  ...extra,
})

const at = (h: number, m = 0) => new Date(2026, 11, 28, h, m)

describe('the night rule', () => {
  it('puts anything before 6am on the day before, and 6am on the day itself', () => {
    expect(nightDay(at(0, 10))).toBe('2026-12-27')
    expect(nightDay(at(5, 59))).toBe('2026-12-27')
    expect(nightDay(at(6, 0))).toBe('2026-12-28')
    expect(nightDay(at(23, 30))).toBe('2026-12-28')
  })

  it('only moves sleep reads, ticked on their own or through their series', () => {
    const sleep = book('s', { sleepRead: true })
    const awake = book('a')
    const a1 = book('x1', { title: 'Dreams 1', series: 'Dreams', seriesIndex: 1, sleepSeries: 'dreams' })
    const books = [sleep, awake, a1]
    expect(readingDay(sleep, books, at(2))).toBe('2026-12-27')
    expect(readingDay(awake, books, at(2))).toBe('2026-12-28')
    expect(readingDay(sleep, books, at(9))).toBe('2026-12-28')
  })

  it('logs pages and the finish of a sleep read on the night before', () => {
    const sleep = book('s', { sleepRead: true })
    const day = readingDay(sleep, [sleep], at(2))
    expect(stepPatch(sleep, 10, day).readingLog).toEqual({ '2026-12-27': 0.1 })
    const done = finishPatch(sleep, day)
    expect(done.finished).toEqual(['2026-12-27'])
    expect(done.readingLog).toEqual({ '2026-12-27': 0.8 })
  })

  it('puts Storytel listening of a sleep read before 6am on the night before, not other books', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(at(12))
    const sleep = book('s', { sleepRead: true, storytelId: 'st-s', minutes: 100 })
    const awake = book('a', { storytelId: 'st-a', minutes: 100 })
    const patches: Record<string, Partial<Book>> = {}
    const progressAt = at(1, 30).toISOString()
    const items = [
      { storytelId: 'st-s', title: sleep.title, authors: sleep.authors, status: 'read', progress: 1, progressAt },
      { storytelId: 'st-a', title: awake.title, authors: awake.authors, status: 'reading', progress: 0.5, progressAt },
    ] as never
    await importStorytelBooks(items, [sleep, awake], {
      addBook: () => {},
      updateBook: (id: string, p: Partial<Book>) => {
        patches[id] = { ...patches[id], ...p }
      },
    } as never, { addNew: false })
    expect(patches.s.readingLog).toEqual({ '2026-12-27': 0.8 })
    expect(patches.s.finished).toEqual(['2026-12-27'])
    expect(patches.a.readingLog).toEqual({ '2026-12-28': 0.3 })
    vi.useRealTimers()
  })
})
