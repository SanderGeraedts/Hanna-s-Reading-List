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

/**
 * Your week and welcome back on the Today dashboard (T-0137, D-0105). 23–29 November 2026 is
 * Monday to Sunday.
 */

const at = (day: string) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${day}T12:00:00`))
}

const hobbit = {
  id: 'hobbit',
  title: 'The Hobbit',
  authors: ['J. R. R. Tolkien'],
  color: '#7a3',
  status: 'reading',
  pages: 300,
  progress: 0.4,
  addedAt: 1,
} as Book
const babel = {
  id: 'babel',
  title: 'Babel',
  authors: ['R. F. Kuang'],
  color: '#333',
  status: 'read',
  pages: 500,
  progress: 1,
  addedAt: 1,
  readingLog: { '2026-11-25': 0.1 },
  finished: ['2026-11-25'],
} as Book

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Your week (Sundays)', () => {
  it('shows on a Sunday, and its covers open their book', () => {
    at('2026-11-29')
    const onShowBook = vi.fn()
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-23': 0.1, '2026-11-29': 0.05 } }, babel]} onShowBook={onShowBook} accountId={null} onUpdate={() => {}} />)
    const card = screen.getByRole('region', { name: 'Your week' })
    expect(within(card).getByRole('img', { name: 'Read on 3 days this week' })).toBeTruthy()
    expect(within(card).getByText('3 reading days · 95 pages')).toBeTruthy()
    expect(within(card).getByRole('button', { name: 'Share a picture of your week' })).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'Open Babel' }))
    expect(onShowBook).toHaveBeenCalledWith('babel')
    expect(within(card).getByText('Next week:')).toBeTruthy()
    // the shop sold Babel this week (tradeSince from Monday); no creatures yet, so the den line hides
    expect(within(card).getByText(/^📚 \d+ sold · 🪙 \d+ coins?$/)).toBeTruthy()
    expect(within(card).queryByText(/hatched|cookie/)).toBeNull()
    // and no goal line in Reading today on a Sunday
    expect(screen.queryByText(/^This week:/)).toBeNull()
  })

  it('is not on the page on a Monday, and not named in Hidden today', () => {
    at('2026-11-30')
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-29': 0.05, '2026-11-30': 0.05 } }]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
    expect(screen.queryByRole('region', { name: 'Your week' })).toBeNull()
    expect(document.querySelector('.hidden-today')?.textContent ?? '').not.toContain('Your week')
  })

  it('hides on a Sunday with no reading day and no finish', () => {
    at('2026-11-29')
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-29': 0, '2026-11-01': 0.1 } }]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
    expect(screen.queryByRole('region', { name: 'Your week' })).toBeNull()
  })

  it('shows this week\'s goal in Reading today Monday to Saturday', () => {
    at('2026-12-01')
    // last week: 2 reading days → read on 3 days
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-23': 0.01, '2026-11-25': 0.01, '2026-11-30': 0.01, '2026-12-01': 0.01 } }]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
    const card = screen.getByRole('region', { name: 'Reading today' })
    expect(within(card).getByText('This week: read on 3 days')).toBeTruthy()
  })
})

describe('welcome back', () => {
  it('on a full-welcome day: the card on top, its button opens its book; the greeting card has the streak line and Reading today shows no goal line', () => {
    at('2026-12-02')
    const onShowBook = vi.fn()
    // last read on Wednesday 25 November: 6 days without reading; last week had reading (a goal would exist)
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-23': 0.2, '2026-11-25': 0.2 } }]} onShowBook={onShowBook} accountId={null} onUpdate={() => {}} />)
    const card = screen.getByRole('region', { name: 'Welcome back 👋' })
    expect(within(card).getByText('Nice to see you.')).toBeTruthy()
    expect(within(card).getByText('180 pages left')).toBeTruthy()
    const open = within(card).getAllByRole('button', { name: 'Open The Hobbit' })
    // the Open button, and the cover
    expect(open.map((b) => b.textContent)).toContain('Open')
    fireEvent.click(within(card).getByText('Open'))
    expect(onShowBook).toHaveBeenCalledWith('hobbit')
    // no close button, and it comes first on the page
    expect(within(card).queryByRole('button', { name: /close/i })).toBeNull()
    expect(document.querySelector('.dashboard > section')).toBe(card)
    const reading = screen.getByRole('region', { name: 'Reading today' })
    // the streak's line stands on the greeting card, once (T-0275)
    expect(screen.getAllByText('Read a little today to start a streak.')).toHaveLength(1)
    expect(within(reading).queryByText(/streak/)).toBeNull()
    expect(within(reading).queryByText(/This week:/)).toBeNull()
    expect(within(reading).queryByText('👋 Nice to see you')).toBeNull()
  })

  it('on a short-welcome day without a shelf pet: one line in Reading today, no card', () => {
    at('2026-11-28')
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-26': 0.1 } }]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
    const reading = screen.getByRole('region', { name: 'Reading today' })
    expect(within(reading).getByText('👋 Nice to see you')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Welcome back 👋' })).toBeNull()
  })

  it('shows nothing while the shelf is still loading', () => {
    at('2026-12-02')
    render(<Dashboard books={[{ ...hobbit, readingLog: { '2026-11-25': 0.2 } }]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} loaded={false} />)
    expect(screen.queryByRole('region', { name: 'Welcome back 👋' })).toBeNull()
  })
})

describe('the UX review after the build (T-0137)', () => {
  it('the welcome card is as wide as the dashboard\'s columns, and Open drops under the text on a very narrow screen', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync('src/styles.css', 'utf8').replace(/\r\n/g, '\n')
    const card = css.match(/\.welcome-card \{[^}]*\}/)![0]
    expect(card).toContain('max-width: 68rem')
    expect(card).toContain('margin: 0 auto 1rem')
    const narrow = css.slice(css.indexOf('@media (max-width: 359px) {\n  .welcome-book'))
    // the text takes the rest of the row, so the button has to wrap
    expect(narrow.match(/\.welcome-book-text \{[^}]*\}/)![0]).toContain('flex: 1 1 calc(100% - 2.2rem - 0.7rem)')
  })

  it('the week dots say the days read, never "N of M days", before the goal line', async () => {
    const { dotsLabel } = await import('./ReadingTodayCard')
    expect(dotsLabel(0)).toBe('No reading yet this week')
    expect(dotsLabel(1)).toBe('Read on 1 day so far this week')
    expect(dotsLabel(3)).not.toMatch(/ of /)
  })
})
