import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewBook } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/server/openLibrary', () => ({ searchBooks: async () => [], getWorkDetails: async () => null }))
vi.mock('#/server/storytel', () => ({}))

const { importStorytelBooks } = await import('./storytelImport')

/** A new book from Storytel that she had already begun there gets a start date (Hanna, 31 December 2026). */
async function arrives(item: Record<string, unknown>) {
  const added: NewBook[] = []
  await importStorytelBooks(
    [{ storytelId: 'st', title: 'Circe', authors: ['Madeline Miller'], ...item }] as never,
    [],
    { addBook: (b: NewBook) => added.push(b), updateBook: () => {}, onProgress: () => {} } as never,
    { timeZone: 'Europe/Amsterdam' },
  )
  expect(added).toHaveLength(1)
  return added[0]
}

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T12:00:00Z') }))
afterEach(() => vi.useRealTimers())

describe('the start date of a new Storytel book', () => {
  it('just begun: the day she last listened, else today', async () => {
    expect((await arrives({ status: 'reading', progress: 0.04, progressAt: '2026-12-29T20:00:00Z' })).started).toEqual(['2026-12-29'])
    // half past midnight in Amsterdam is the next day there
    expect((await arrives({ status: 'reading', progress: 0.1, progressAt: '2026-12-29T23:30:00Z' })).started).toEqual(['2026-12-30'])
    expect((await arrives({ status: 'reading', progress: 0.04 })).started).toEqual(['2026-12-31'])
  })
  it('further in, or how far is not known: no date is made up', async () => {
    expect((await arrives({ status: 'reading', progress: 0.11 })).started).toBeUndefined()
    expect((await arrives({ status: 'reading', progress: 0.8 })).started).toBeUndefined()
    expect((await arrives({ status: 'reading' })).started).toBeUndefined()
  })
  it('want to read and finished books get none', async () => {
    expect((await arrives({ status: 'want', progress: 0.02 })).started).toBeUndefined()
    expect((await arrives({ status: 'read', progress: 0.05 })).started).toBeUndefined()
  })
  it('also when looking the book up fails', async () => {
    const b = await arrives({ status: 'reading', progress: 0.04, authors: undefined })
    expect(b).toMatchObject({ status: 'reading', started: ['2026-12-31'] })
  })
})
