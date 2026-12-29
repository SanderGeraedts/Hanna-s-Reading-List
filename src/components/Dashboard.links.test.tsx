import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'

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

/** Dashboard lines that take her to their page in one tap (Hanna, 3 Dec 2026). 29 Nov 2026 is a Sunday. */

const hobbit = {
  id: 'hobbit',
  title: 'The Hobbit',
  authors: ['J. R. R. Tolkien'],
  color: '#7a3',
  status: 'reading',
  pages: 300,
  progress: 0.4,
  addedAt: 1,
  readingLog: { '2026-11-25': 0.1, '2026-11-29': 0.05 },
} as Book

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-29T12:00:00'))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('links from the dashboard', () => {
  it("the book's title opens its panel, the greeting card's streak the calendar, 🎻 the Orchestra", () => {
    const onShowBook = vi.fn()
    const onOpenCalendar = vi.fn()
    const onOpenOrchestra = vi.fn()
    render(
      <Dashboard
        books={[hobbit]}
        onShowBook={onShowBook}
        onOpenCalendar={onOpenCalendar}
        onOpenOrchestra={onOpenOrchestra}
        accountId={null}
        onUpdate={() => {}}
      />,
    )
    const today = within(screen.getByRole('region', { name: 'Reading today' }))
    const title = today.getByRole('button', { name: 'The Hobbit' })
    expect(title.tagName).toBe('BUTTON')
    fireEvent.click(title)
    expect(onShowBook).toHaveBeenCalledWith('hobbit')
    const streak = document.querySelector('.day-strip button.day-streak') as HTMLButtonElement
    expect(streak).not.toBeNull()
    fireEvent.click(streak)
    expect(onOpenCalendar).toHaveBeenCalledWith('2026-11')
    fireEvent.click(today.getByRole('button', { name: 'Open the Orchestra' }))
    expect(onOpenOrchestra).toHaveBeenCalledTimes(1)
  })

  it('Your week: the amount line opens the calendar', () => {
    const onOpenCalendar = vi.fn()
    render(<Dashboard books={[hobbit]} onShowBook={() => {}} onOpenCalendar={onOpenCalendar} accountId={null} onUpdate={() => {}} />)
    const week = within(screen.getByRole('region', { name: 'Your week' }))
    const amount = document.querySelector('.your-week-amount button') as HTMLButtonElement
    expect(amount).not.toBeNull()
    expect(week.getAllByRole('button').includes(amount)).toBe(true)
    fireEvent.click(amount)
    expect(onOpenCalendar).toHaveBeenCalledWith('2026-11')
  })

  it('without a page to go to, the lines stay plain text', () => {
    render(<Dashboard books={[hobbit]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
    expect(document.querySelector('.reading-streak button')).toBeNull()
    expect(document.querySelector('.your-week-amount button')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Open the Orchestra' })).toBeNull()
  })
})
