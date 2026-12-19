import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/server/openLibrary', () => ({
  searchBooks: async () => [],
  getWorkDetails: async () => null,
  browseBooks: async () => [],
  lookupIsbn: async () => null,
  getPublishDate: async () => null,
  getCoverChoices: async () => [],
}))

const { CalendarPage } = await import('./CalendarPage')

/**
 * Opening the Calendar page on a given day (T-0135, Hanna, 29 November 2026): a gold stone in the
 * garden opens its day, in its own month, with the day already picked, so she sees which books she
 * finished and read.
 */

const hobbit: Book = {
  id: 'h',
  title: 'The Hobbit',
  authors: ['J. R. R. Tolkien'],
  color: '#7a4f3a',
  status: 'read',
  addedAt: 0,
  finished: ['2026-03-03'],
  readingLog: { '2026-03-02': 0.5, '2026-03-03': 0.5 },
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 29, 10, 0))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the calendar opened on a day', () => {
  it('opens the month of that day with the day picked', () => {
    render(<CalendarPage books={[hobbit]} onShowBook={() => {}} onUpdate={() => {}} startDay="2026-03-03" />)
    expect(screen.getByRole('heading', { level: 2, name: 'March 2026' })).toBeTruthy()
    const day = screen.getAllByRole('button').find((b) => (b.getAttribute('aria-label') ?? '').startsWith('3 March'))!
    expect(day.getAttribute('aria-pressed')).toBe('true')
  })

  it('opens on this month with nothing picked when no day is given', () => {
    render(<CalendarPage books={[hobbit]} onShowBook={() => {}} onUpdate={() => {}} />)
    expect(screen.getByRole('heading', { level: 2, name: 'November 2026' })).toBeTruthy()
    expect(screen.getAllByRole('button').some((b) => b.getAttribute('aria-pressed') === 'true' && (b.getAttribute('aria-label') ?? '').match(/^\d+ November/))).toBe(false)
  })
})
