import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { BLOCK_USE_KEY } from '#/lib/blockFold'

// no server: the dashboard signed out, its server functions mocked like the other dashboard tests
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadGoals: async () => ({}),
  saveGoal: async () => ({}),
  loadChallenges: async () => [],
  saveChallenges: async () => [],
}))
vi.mock('#/server/openLibrary', () => ({
  searchBooks: async () => [],
  getWorkDetails: async () => null,
  browseBooks: async () => [],
  lookupIsbn: async () => null,
  getPublishDate: async () => null,
  getCoverChoices: async () => [],
}))
vi.mock('#/server/favourites', () => ({
  loadFavourites: async () => ({ kept: false }),
  saveFavourites: async () => ({ kept: false }),
}))

const { Dashboard } = await import('./Dashboard')

/**
 * Fewer blocks (Hanna, 3 Dec 2026): (a) an eye button per block in Arrange, with the hidden ones
 * listed at the bottom with Show; (b) blocks untapped for 14 days fold into a More row.
 */

const TODAY = '2026-12-20'
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const show = () => render(<Dashboard books={[]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
const block = (id: string) => document.querySelector<HTMLElement>(`.dashboard-grid [data-block="${id}"]`)
const saved = () => JSON.parse(localStorage.getItem(BLOCK_USE_KEY) ?? '{}')

describe('hide in Arrange', () => {
  it('the eye button hides a block; it is listed at the bottom under Hidden with Show to bring it back', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Arrange' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hide Fact of the day' }))
    expect(block('fact')).toBeNull()
    const list = document.querySelector<HTMLElement>('.dash-hidden')!
    expect(list).toBeTruthy()
    // at the bottom: after the last section
    expect(list.previousElementSibling?.classList.contains('dash-section')).toBe(true)
    expect(within(list).getByText('Hidden:')).toBeTruthy()
    fireEvent.click(within(list).getByRole('button', { name: 'Show Fact of the day' }))
    expect(block('fact')).toBeTruthy()
    expect(document.querySelector('.dash-hidden')).toBeNull()
  })
})

describe('folds away by itself after 14 days untapped', () => {
  it('nothing folds on the first day', () => {
    show()
    expect(document.querySelector('.dash-more')).toBeNull()
    expect(saved().fact).toEqual({ from: TODAY, seen: TODAY })
  })

  it('a block untapped for 14 days sits in More; Waiting for you never folds; a name brings it back', () => {
    const old = { from: '2026-12-06', seen: '2026-12-19' }
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ fact: old, waiting: old }))
    show()
    expect(block('fact')).toBeNull()
    const more = screen.getByRole('button', { name: /More \(1\)/ })
    expect(more.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(more)
    expect(more.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Fact of the day' }))
    expect(block('fact')).toBeTruthy()
    expect(document.querySelector('.dash-more')).toBeNull()
    expect(saved().fact).toEqual({ from: TODAY, seen: TODAY })
    // Waiting for you stays in the list of what can fold, but never does
    expect(saved().waiting.from).toBe('2026-12-06')
  })

  it('tapping a block starts its two weeks again', () => {
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ fact: { from: '2026-12-08', seen: '2026-12-19' } }))
    show()
    act(() => fireEvent.click(block('fact')!))
    expect(saved().fact).toEqual({ from: TODAY, seen: TODAY })
  })

  it('in Arrange every block shows, folded or not', () => {
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ fact: { from: '2026-12-01', seen: '2026-12-19' } }))
    show()
    expect(block('fact')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Arrange' }))
    expect(block('fact')).toBeTruthy()
    expect(document.querySelector('.dash-more')).toBeNull()
  })
})
