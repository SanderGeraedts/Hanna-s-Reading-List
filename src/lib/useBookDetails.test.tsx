// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react'
import { useCallback, useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Book } from './library'
import { useBookDetails } from './useBookDetails'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** every look-up takes this long */
const LOOK_UP_MS = 100
vi.mock('#/server/openLibrary', () => ({
  searchBooks: vi.fn(async () => []),
  getPublishDate: vi.fn(async () => ({})),
  getWorkDetails: vi.fn(async ({ data }: { data: { workKey: string } }) => {
    await wait(LOOK_UP_MS)
    if (data.workKey === 'gone') throw new Error('unreachable')
    return { genres: ['Fantasy'], places: ['Harbour Town'] }
  }),
}))

const book = (i: number, over: Partial<Book> = {}): Book => ({
  id: `b${i}`,
  title: `Book ${i}`,
  authors: ['Mira Holt'],
  color: '#111111',
  status: 'want',
  addedAt: i,
  language: 'en',
  workKey: `w${i}`,
  isbn: `978${i}`,
  factsChecked: `978${i}`,
  ...over,
})

let redraws = 0
let shelf: Book[] = []
let change: (id: string, patch: Partial<Book>) => void = () => {}

function Shelf({ start }: { start: Book[] }) {
  const [books, setBooks] = useState(start)
  const updateBook = useCallback((id: string, patch: Partial<Book> | ((b: Book) => Partial<Book>)) => {
    setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b)))
  }, [])
  useBookDetails(books, true, updateBook)
  redraws++
  shelf = books
  change = updateBook
  return null
}

const show = async (start: Book[]) => {
  await act(async () => void render(<Shelf start={start} />))
  redraws = 0
}
/** in small steps: everything in one act() would be drawn once, however many changes it holds */
const pass = async (ms: number) => {
  for (let t = 0; t < ms; t += 10) await act(() => vi.advanceTimersByTimeAsync(10))
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('puts each found detail on the shelf straight away, while the others are still looked up (T-0312)', async () => {
  // saved up, it would come later than an edit on another device, and undo that
  await show(Array.from({ length: 30 }, (_, i) => book(i)))
  const found = () => shelf.filter((b) => b.genres).length
  await pass(LOOK_UP_MS - 10)
  expect(found()).toBe(0)
  // three at a time
  for (let round = 1; round <= 10; round++) {
    await pass(round === 1 ? 20 : LOOK_UP_MS)
    expect(found()).toBe(round * 3)
  }
})

it('leaves a book alone that needs nothing any more, so it does not count as an edit (T-0312)', async () => {
  await show([book(1)])
  await pass(LOOK_UP_MS / 2)
  await act(async () => change('b1', { genres: ['Classics'] }))
  const hers = shelf[0]
  await pass(1000)
  expect(shelf[0]).toBe(hers)
})

it('stays quiet on a shelf that has all its details, and once everything was looked up (T-0312)', async () => {
  await show([book(1, { genres: ['Fantasy'] }), book(2, { genres: ['Cozy'] })])
  await pass(60_000)
  expect(redraws).toBe(0)
  cleanup()
  await show([book(1), book(2)])
  await pass(1000)
  redraws = 0
  await pass(60_000)
  expect(redraws).toBe(0)
})

it('a single new book gets its details at once, also when another could not be looked up', async () => {
  await show([book(1), book(2, { workKey: 'gone' })])
  await pass(LOOK_UP_MS + 10)
  expect(shelf[0].genres).toEqual(['Fantasy'])
  expect(shelf[1].genres).toBeUndefined()
})

it('never writes over what she filled in while it was being looked up', async () => {
  await show(Array.from({ length: 30 }, (_, i) => book(i)))
  await pass(LOOK_UP_MS / 2)
  act(() => change('b0', { genres: ['Classics'] }))
  await pass(60_000)
  expect(shelf[0].genres).toEqual(['Classics'])
  expect(shelf[1].genres).toEqual(['Fantasy'])
})
