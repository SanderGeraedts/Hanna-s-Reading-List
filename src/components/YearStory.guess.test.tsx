import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

// no server: signed out, every server function mocked like the other dashboard tests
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
vi.mock('#/server/favourites', () => ({ loadFavourites: async () => ({ kept: false }), saveFavourites: async () => ({ kept: false }) }))
vi.mock('#/server/games', () => ({ loadRoom: async () => ({ kept: false }), saveRoom: async () => ({ kept: false }) }))

const { YearStory } = await import('./YearStory')

const book = (b: Partial<Book> & { id: string }): Book =>
  ({ title: b.id, authors: [], status: 'read', color: '#000', addedAt: 0, readCount: 1, ...b }) as Book
const BOOKS: Book[] = [book({ id: 'a', title: 'Circe', pages: 300, finished: ['2027-05-04'], readingLog: { '2027-05-04': 1 } })]
const heading = () => document.querySelector<HTMLElement>('.story-heading')!.textContent

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-12-31T12:00:00'))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => localStorage.clear())
afterEach(cleanup)

/** 🔮 Predict your year's reveal in the year story (T-0253) */
describe('the year guesses slide', () => {
  const walk = () => {
    const seen: string[] = []
    for (let i = 0; i < 30; i++) {
      seen.push(heading()!)
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' })
    }
    return [...new Set(seen)]
  }

  it('comes after the award winners and right before the summary, with the day they were made', () => {
    localStorage.setItem('hannas-reading-list:guess:acc', JSON.stringify({ 2027: { s: 2, m: 5, f: null, p: 9, sealed: 5, made: '2027-01-03', at: 5 } }))
    render(<YearStory books={BOOKS} year={2027} accountId="acc" onShowBook={() => {}} onClose={() => {}} />)
    const seen = walk()
    const at = seen.indexOf('Your 2027 guesses')
    expect(at).toBeGreaterThan(0)
    expect(seen[at + 1]).toBe('2027 in books')
    for (let i = 0; i < 30 && heading() !== 'Your 2027 guesses'; i++) fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' })
    expect(screen.getByText('Made on 3 January')).toBeTruthy()
    expect(screen.getAllByRole('listitem').filter((li) => li.closest('.predict-reveal'))).toHaveLength(3)
    expect(screen.getByText('Best month: you guessed May, it was May. Spot on.')).toBeTruthy()
  })

  it('is left out before 31 December, unsealed, or with every guess skipped', () => {
    localStorage.setItem('hannas-reading-list:guess:acc', JSON.stringify({ 2027: { s: null, m: null, f: null, p: null, sealed: 5, at: 5 }, 2026: { s: 2, at: 5 } }))
    render(<YearStory books={BOOKS} year={2027} accountId="acc" onShowBook={() => {}} onClose={() => {}} />)
    expect(walk()).not.toContain('Your 2027 guesses')
  })
})
