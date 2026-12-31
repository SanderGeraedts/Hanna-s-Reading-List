import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { SEEN_KEY } from '#/lib/albums'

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

const { AlbumsPage } = await import('./AlbumsPage')
const { CreaturesProvider } = await import('../creatures/CreaturesContext')
const { openAlbum } = await import('./openAlbum')

const TODAY = '2026-12-05'
const five = (id: string, day: string): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#c46', status: 'read', addedAt: 0, rating: 5, started: [day], finished: [day] })
const BOOKS = [five('a', '2026-11-02'), five('b', '2026-11-20')]

const page = (start: Parameters<typeof AlbumsPage>[0]['start'] = null, books = BOOKS) =>
  render(
    <CreaturesProvider accountId={null}>
      <AlbumsPage books={books} start={start} today={TODAY} treasures={{ all: [{ key: 'k', group: 'keepsake', kind: 'sword', label: 'A sword from Book a', bookIds: ['a'], day: '2026-11-02' }] as never }} />
    </CreaturesProvider>,
  )

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('the 📚 Albums page (Hanna, 5 Dec 2026)', () => {
  it('lights the Stars album with the golden stars of the Night page (T-0313)', () => {
    const sleepy: Book = { ...five('s', '2026-12-01'), status: 'reading', finished: [], sleepRead: true, readingLog: { '2026-12-01': 10, '2026-12-02': 10, '2026-12-03': 10 } }
    const { container } = page('stars', [sleepy])
    // round until the star's picture has loaded, like on the Night page
    expect(container.querySelectorAll('.night-star-plain').length).toBeGreaterThan(0)
    expect(container.querySelector('.sky-picture circle:not(.night-star-plain)')).toBeNull()
  })

  it('shows all fifteen albums on the shelf, each saying how full it is', () => {
    page()
    for (const name of ['Creatures', 'Garden pictures', 'Bingo', 'Postcards', 'Stars', 'Rare sheep', 'Quilts', 'Blankets', 'Trophies', 'Souvenirs', 'Garden finds', 'Celebrations', 'Village', 'Special editions', 'Thank-you postcards'])
      expect(screen.getByRole('button', { name: new RegExp(`^${name}: .*Open the album\\.$`) })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Trophies: No trophies yet\. Open/ })).toBeTruthy()
  })

  it('wears a bow on an album with something new, and takes it off once she opened it', () => {
    page()
    expect(screen.getByRole('button', { name: /^Souvenirs: 1 souvenir, something new\./ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Trophies: No trophies yet\. Open/ }).querySelector('.rainbow-bow')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Souvenirs:/ }))
    expect(screen.getByRole('heading', { name: /Souvenirs/ })).toBeTruthy()
    expect(JSON.parse(localStorage.getItem(SEEN_KEY)!)).toEqual({ souvenirs: 1 })
    fireEvent.click(screen.getByRole('button', { name: '‹ All albums' }))
    expect(screen.getByRole('button', { name: /^Souvenirs: 1 souvenir\. Open/ })).toBeTruthy()
  })

  it('opens an album like a book, a page at a time with ‹ › and a swipe', () => {
    page('creatures')
    expect(screen.getByText('Page 1 of 6')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'The page before' })).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: 'The page after' }))
    expect(screen.getByText('Page 2 of 6')).toBeTruthy()
    const sheet = document.querySelector('.album-page')!
    fireEvent.touchStart(sheet, { touches: [{ clientX: 300, clientY: 100 }] })
    fireEvent.touchEnd(sheet, { changedTouches: [{ clientX: 200, clientY: 105 }] })
    expect(screen.getByText('Page 3 of 6')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByText('Page 2 of 6')).toBeTruthy()
  })

  it('says kindly what comes in an empty album', () => {
    page('trophies')
    expect(screen.getByText('Win a darts match against The Bookworm for your first trophy.')).toBeTruthy()
  })

  it('Blankets: a page per year with finishes, newest first, that opens big; the arrows then stay in the blanket (T-0293)', () => {
    page('blankets', [...BOOKS, { ...five('c', '2024-03-04'), finished: ['2024-03-04', '2026-12-01'] }, { ...five('d', ''), finished: undefined, readCount: 1 }])
    expect(screen.getByText('Page 1 of 2')).toBeTruthy()
    expect(screen.getByText('The 2026 blanket')).toBeTruthy()
    expect(screen.getByText('2026 · 3 squares')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open the 2026 blanket big' }))
    expect(screen.getByRole('dialog', { name: 'Your 2026 blanket' })).toBeTruthy()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText('Page 1 of 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'The page after' }))
    fireEvent.click(screen.getByRole('img', { name: 'The 2024 blanket, 1 square' }))
    expect(screen.getByRole('dialog', { name: 'Your 2024 blanket' })).toBeTruthy()
  })

  it('Blankets without a dated finish has a kind line, also with undated books', () => {
    page('blankets', [{ ...five('d', ''), finished: undefined, readCount: 1 }])
    expect(screen.getByText('Finish a book and its square starts your first blanket.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /big$/ })).toBeNull()
  })

  it('asks the app page to open an album from a link elsewhere', () => {
    const asked: unknown[] = []
    const on = (e: Event) => asked.push((e as CustomEvent).detail)
    window.addEventListener('hrl:open-album', on)
    act(() => openAlbum('stars'))
    window.removeEventListener('hrl:open-album', on)
    expect(asked).toEqual(['stars'])
  })
})
