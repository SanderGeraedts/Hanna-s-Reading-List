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

const page = (start: Parameters<typeof AlbumsPage>[0]['start'] = null) =>
  render(
    <CreaturesProvider accountId={null}>
      <AlbumsPage books={BOOKS} start={start} today={TODAY} treasures={{ all: [{ key: 'k', group: 'keepsake', kind: 'sword', label: 'A sword from Book a', bookIds: ['a'], day: '2026-11-02' }] as never }} />
    </CreaturesProvider>,
  )

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('the 📚 Albums page (Hanna, 5 Dec 2026)', () => {
  it('shows all thirteen albums on the shelf, each saying how full it is', () => {
    page()
    for (const name of ['Creatures', 'Garden pictures', 'Bingo', 'Postcards', 'Stars', 'Rare sheep', 'Quilts', 'Trophies', 'Souvenirs', 'Garden finds', 'Celebrations', 'Village', 'Special editions', 'Thank-you postcards'])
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

  it('asks the app page to open an album from a link elsewhere', () => {
    const asked: unknown[] = []
    const on = (e: Event) => asked.push((e as CustomEvent).detail)
    window.addEventListener('hrl:open-album', on)
    act(() => openAlbum('stars'))
    window.removeEventListener('hrl:open-album', on)
    expect(asked).toEqual(['stars'])
  })
})
