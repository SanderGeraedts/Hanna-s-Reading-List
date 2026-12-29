import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

/** the jobs are there once the places of the plants are worked out */
const ready = async <T extends { container: HTMLElement }>(view: T) => {
  await waitFor(() => expect(view.container.querySelector('.garden-job')).toBeTruthy())
  return view
}
const tab = (books: Book[]) =>
  ready(render(
    <CreaturesProvider accountId={null}>
      <GardenPage books={books} hour={12} />
    </CreaturesProvider>,
  ))

// the collection box and the memory cards are the Garden finds album on the 📚 Albums page now
// (Hanna, 5 Dec 2026): the garden and that album side by side, on the same log
const withAlbum = (books: Book[]) =>
  ready(render(
    <CreaturesProvider accountId={null}>
      <GardenPage books={books} hour={12} />
      <AlbumsPage books={books} start="finds" today={TODAY} />
    </CreaturesProvider>,
  ))

const savedLog = (): Array<Record<string, unknown>> => JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]')
const keyed = (prefix: string) => savedLog().filter((e) => typeof e.key === 'string' && (e.key as string).startsWith(prefix))

const books = () => [
  finished('2026-03-02', { title: 'Older', coverUrl: '/c/1.jpg' }),
  finished('2026-12-02', { title: 'Fresh', genres: ['Romance'], coverUrl: '/c/2.jpg' }),
  finished('2026-11-10', { title: 'Third', coverUrl: '/c/3.jpg' }),
]

describe('more to do in the garden', () => {
  it('offers one job a day that follows the season, and saves it once', async () => {
    await tab(books())
    // December: winter, so the job is picking holly or clearing the snow
    const job = screen.getByRole('button', { name: /Pick a sprig of holly|Clear the snow/ })
    fireEvent.click(job)
    expect(keyed('g:t')).toHaveLength(1)
    expect(keyed('g:t')[0]).toMatchObject({ kind: 'place', day: TODAY, n: 1 })
    expect(screen.queryByRole('button', { name: /Pick a sprig of holly|Clear the snow/ })).toBeNull()
  })

  it('hides something in the garden to find, once a day, and puts it in the collection box', async () => {
    const { container } = await withAlbum(books())
    expect(container.querySelector('.garden-collection')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Something small is hidden here' }))
    expect(keyed('g:h:')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Something small is hidden here' })).toBeNull()
    expect(container.querySelector('.garden-collection')!.textContent).toContain('Winter · 1 of 6')
  })

  it('drops a seed for a book finished from December, and plants it in the meadow', async () => {
    await tab(books())
    fireEvent.click(screen.getByRole('button', { name: 'Plant the seed from Fresh' }))
    expect(keyed('g:s:')).toHaveLength(1)
    expect(document.querySelector('.garden-line')!.textContent).toBe('The seed from Fresh is planted. A bud tomorrow, a flower the day after.')
    expect(screen.queryByRole('button', { name: /Plant the seed/ })).toBeNull()
  })

  it('plays memory with her covers, and a finished game gives the creatures a cookie once a day', async () => {
    await withAlbum(books())
    fireEvent.click(screen.getByRole('button', { name: 'Play with your covers' }))
    const cards = () => screen.getAllByRole('button', { name: /^Card \d+, face down$|^(Older|Fresh|Third)$/ })
    expect(cards()).toHaveLength(6)
    // play it like a person who remembers what she saw (the deck is shuffled at random, so trying
    // fixed pairs could miss a match): a match stays open, a miss turns back on the next tap
    const solve = () => {
      const seen = new Map<number, string>()
      const tap = (i: number) => {
        act(() => {
          fireEvent.click(cards()[i])
        })
        const name = cards()[i].getAttribute('aria-label') ?? ''
        if (!/face down/.test(name)) seen.set(i, name)
        return name
      }
      // cards still in play: not matched; a pair that missed is turned back by the next card's tap
      const unmatched = () => cards().flatMap((c, i) => (c.classList.contains('matched') ? [] : [i]))
      for (let guard = 0; guard < 40 && !screen.queryByText(/Done in \d+ moves/); guard++) {
        const left = unmatched()
        if (left.length < 2) break
        // start with a face-down card (tapping an open one does nothing), one she hasn't seen yet first
        const shut = left.filter((i) => cards()[i].getAttribute('aria-pressed') !== 'true')
        const a = shut.find((i) => !seen.has(i)) ?? shut[0] ?? left[0]
        const name = tap(a)
        const twin = [...seen].find(([i, n]) => i !== a && n === name && unmatched().includes(i))
        tap(twin ? twin[0] : (unmatched().find((i) => i !== a && !seen.has(i)) ?? unmatched().find((i) => i !== a) ?? a))
      }
    }
    solve()
    expect(screen.getByText(/Done in \d+ moves/)).toBeTruthy()
    expect(keyed('g:mc')).toHaveLength(1)
    expect(keyed('g:mc')[0]).toMatchObject({ day: TODAY, n: 1 })
    // a second game the same day: no second cookie
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    solve()
    expect(screen.getByText(/Done in \d+ moves/)).toBeTruthy()
    expect(keyed('g:mc')).toHaveLength(1)
  })
})
