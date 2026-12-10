import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadGoals: async () => ({}),
  saveGoal: async () => ({}),
  loadChallenges: async () => [],
  saveChallenges: async () => [],
}))
vi.mock('#/server/favourites', () => ({ loadFavourites: async () => ({ kept: false }), saveFavourites: async () => ({ kept: false }) }))
vi.mock('#/server/creatures', () => ({ loadCreatures: async () => ({ kept: false }), saveCreatures: async () => ({ kept: false }) }))

const { GardenPage } = await import('../GardenPage')
const { CreaturesProvider } = await import('../creatures/CreaturesContext')
const { POTS_KEY, WATER_KEY } = await import('./useGreenhouse')

/** The greenhouse in the garden (T-0188), on the flat garden every test sees (as her phone does). */

const TODAY = '2026-12-10'
const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: [],
  color: '#335577',
  status: 'want',
  addedAt: at('2026-12-05'),
  pages: 300,
  ...over,
})
const finished = (id: string, day: string, over: Partial<Book> = {}) =>
  book(id, { status: 'read', finished: [day], readingLog: { [day]: 0.4 }, ...over })

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const tab = (books: Book[], onShowBook?: (id: string) => void) =>
  render(
    <CreaturesProvider accountId={null}>
      <GardenPage books={books} onShowBook={onShowBook} />
    </CreaturesProvider>,
  )

const open = () => fireEvent.click(screen.getByRole('button', { name: /Open the greenhouse/ }))

describe('the greenhouse', () => {
  it('stands in the garden and opens to pots for the pile, the book she reads and seed packets', () => {
    tab([
      finished('done', '2026-11-01'),
      book('now', { status: 'reading', progress: 0.5, title: 'Reading book' }),
      book('pile', { title: 'Pile book' }),
      book('some', { title: 'Someday book', someday: { since: '2026-12-06' } }),
    ])
    expect(screen.getByRole('button', { name: /Greenhouse: 2 seedlings, 1 seed packet/ })).toBeTruthy()
    open()
    const inside = screen.getByRole('dialog', { name: 'Greenhouse' })
    expect(within(within(inside).getByRole('region', { name: 'Reading now' })).getByRole('button', { name: /Reading book/ })).toBeTruthy()
    expect(within(within(inside).getByRole('region', { name: 'Your pile' })).getByRole('button', { name: /Pile book/ })).toBeTruthy()
    expect(within(within(inside).getByRole('region', { name: /Seed packets/ })).getByRole('button', { name: /Someday book/ })).toBeTruthy()
  })

  it('names a pot on the first tap and opens its book on the second', () => {
    const show = vi.fn()
    tab([finished('done', '2026-11-01'), book('pile', { title: 'Pile book' })], show)
    open()
    const pot = screen.getByRole('button', { name: /^Pile book, a seedling/ })
    fireEvent.click(pot)
    expect(show).not.toHaveBeenCalled()
    expect(within(screen.getByRole('dialog', { name: 'Greenhouse' })).getByText('tap again to open')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Pile book.*tap again to open the book/ }))
    expect(show).toHaveBeenCalledWith('pile')
  })

  it('shows empty pots and "Your pile is empty" on an empty pile', () => {
    tab([finished('done', '2026-11-01')])
    open()
    expect(screen.getByText('Your pile is empty')).toBeTruthy()
  })

  it('waters once a day: the can says so after, and the day is kept on this device', () => {
    tab([finished('done', '2026-11-01'), book('pile')])
    open()
    fireEvent.click(screen.getByRole('button', { name: /Water the seedlings/ }))
    expect(localStorage.getItem(WATER_KEY)).toBe(TODAY)
    const can = screen.getByRole('button', { name: /Watered today/ })
    fireEvent.click(can)
    expect(screen.getByText(/ready again tomorrow/)).toBeTruthy()
  })

  it('is closed with the × and Escape', () => {
    tab([finished('done', '2026-11-01')])
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Close the greenhouse' }))
    expect(screen.queryByRole('dialog', { name: 'Greenhouse' })).toBeNull()
    open()
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(screen.queryByRole('dialog', { name: 'Greenhouse' })).toBeNull()
  })
})

describe('planting out', () => {
  it('says "Planted out" on the next visit after a book from a pot was finished', () => {
    localStorage.setItem(POTS_KEY, JSON.stringify(['dune', 'pile']))
    tab([finished('old', '2026-11-01'), finished('dune', '2026-12-09', { title: 'Dune' }), book('pile')])
    const container = document.body
    expect(container.querySelector('.garden-planted-line')?.textContent).toContain('Planted out: Dune')
    // and the pot is carried out to its plant, saying so there too
    expect(container.querySelector('.gh-carry-say')?.textContent).toBe('Planted out: Dune')
    // the note now holds the pots as they stand, so it is said once
    expect(JSON.parse(localStorage.getItem(POTS_KEY)!)).toEqual(['pile'])
  })

  it('plants nothing out on a first visit', () => {
    tab([finished('dune', '2026-12-09', { title: 'Dune' }), book('pile')])
    expect(screen.queryByText(/Planted out/)).toBeNull()
    expect(JSON.parse(localStorage.getItem(POTS_KEY)!)).toEqual(['pile'])
  })
})
