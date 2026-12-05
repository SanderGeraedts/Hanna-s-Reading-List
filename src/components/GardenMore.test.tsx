import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

// no server: signed out, every server function mocked like the other page tests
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

const { GardenPage } = await import('./GardenPage')
const { CreaturesProvider } = await import('./creatures/CreaturesContext')
const { AlbumsPage } = await import('./albums/AlbumsPage')

/**
 * More to do in the garden (handover TODO LIST part 2, item 10), on the Garden tab: the job of the
 * day, the hidden find and the collection box, planting a seed from a finished book, and a game
 * of memory cards that gives the creatures a cookie once a day. Everything is saved in the
 * creatures choice log, which is what syncs.
 */

const TODAY = '2026-12-03'
const LOG_KEY = 'hannas-reading-list:creatures:local'

let next = 0
const finished = (day: string, over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'read',
  addedAt: next,
  finished: [day],
  readingLog: { [day]: 0.4 },
  ...over,
})

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => {
  localStorage.clear()
  next = 0
})
afterEach(cleanup)

const tab = (books: Book[]) =>
  render(
    <CreaturesProvider accountId={null}>
      <GardenPage books={books} hour={12} />
    </CreaturesProvider>,
  )

// the collection box and the memory cards are the Garden finds album on the 📚 Albums page now
// (Hanna, 5 Dec 2026): the garden and that album side by side, on the same log
const withAlbum = (books: Book[]) =>
  render(
    <CreaturesProvider accountId={null}>
      <GardenPage books={books} hour={12} />
      <AlbumsPage books={books} start="finds" today={TODAY} />
    </CreaturesProvider>,
  )

const savedLog = (): Array<Record<string, unknown>> => JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]')
const keyed = (prefix: string) => savedLog().filter((e) => typeof e.key === 'string' && (e.key as string).startsWith(prefix))

const books = () => [
  finished('2026-03-02', { title: 'Older', coverUrl: '/c/1.jpg' }),
  finished('2026-12-02', { title: 'Fresh', genres: ['Romance'], coverUrl: '/c/2.jpg' }),
  finished('2026-11-10', { title: 'Third', coverUrl: '/c/3.jpg' }),
]

describe('more to do in the garden', () => {
  it('offers one job a day that follows the season, and saves it once', () => {
    tab(books())
    // December: winter, so the job is picking holly or clearing the snow
    const job = screen.getByRole('button', { name: /Pick a sprig of holly|Clear the snow/ })
    fireEvent.click(job)
    expect(keyed('g:t')).toHaveLength(1)
    expect(keyed('g:t')[0]).toMatchObject({ kind: 'place', day: TODAY, n: 1 })
    expect(screen.queryByRole('button', { name: /Pick a sprig of holly|Clear the snow/ })).toBeNull()
    expect(screen.getByText(/1 day of garden jobs/)).toBeTruthy()
  })

  it('hides something in the garden to find, once a day, and puts it in the collection box', () => {
    const { container } = withAlbum(books())
    expect(container.querySelector('.garden-collection')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Something is hidden here/ }))
    expect(keyed('g:h:')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /Something is hidden here/ })).toBeNull()
    expect(container.querySelector('.garden-collection')!.textContent).toContain('Winter · 1 of 6')
  })

  it('drops a seed for a book finished from December, and plants it in the border along the hedge', () => {
    const { container } = tab(books())
    expect(screen.getByText(/1 seed waiting · the next one is from Fresh \(Romance\)/)).toBeTruthy()
    expect(container.querySelector('.garden-border-flower')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Plant a seed/ }))
    expect(keyed('g:s:')).toHaveLength(1)
    expect(container.querySelectorAll('.garden-border-flower.seed')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /Plant a seed/ })).toBeNull()
  })

  it('plays memory with her covers, and a finished game gives the creatures a cookie once a day', () => {
    withAlbum(books())
    fireEvent.click(screen.getByRole('button', { name: 'Play with your covers' }))
    const cards = () => screen.getAllByRole('button', { name: /^Card \d+, face down$|^(Older|Fresh|Third)$/ })
    expect(cards()).toHaveLength(6)
    // try every pair: a match stays open, a miss turns back on the next tap
    for (let i = 0; i < 6; i++)
      for (let j = i + 1; j < 6; j++) {
        act(() => {
          fireEvent.click(cards()[i])
        })
        act(() => {
          fireEvent.click(cards()[j])
        })
      }
    expect(screen.getByText(/Done in \d+ moves/)).toBeTruthy()
    expect(keyed('g:mc')).toHaveLength(1)
    expect(keyed('g:mc')[0]).toMatchObject({ day: TODAY, n: 1 })
    // a second game the same day: no second cookie
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    for (let i = 0; i < 6; i++)
      for (let j = i + 1; j < 6; j++) {
        act(() => {
          fireEvent.click(cards()[i])
        })
        act(() => {
          fireEvent.click(cards()[j])
        })
      }
    expect(keyed('g:mc')).toHaveLength(1)
  })
})
