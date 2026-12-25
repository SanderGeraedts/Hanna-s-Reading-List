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

/** Book birthdays on the Calendar (Hanna, 24 December 2026, T-0256). */

const book = { id: 'a', title: 'Fourth Wing', authors: ['R'], color: '#335', status: 'read', addedAt: 0, finished: ['2026-11-07'], rating: 4.5 } as Book

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 24, 10, 0))
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

describe('book birthdays on the calendar', () => {
  it('puts a cupcake a month after the finish, in the key too', () => {
    render(<CalendarPage books={[book]} onShowBook={() => {}} onUpdate={() => {}} startMonth="2026-12" />)
    expect(screen.getByRole('button', { name: /^7 December: Little book birthday/ })).toBeTruthy()
    expect(screen.getByLabelText('Marks this month').textContent).toContain('🧁 Little book birthday')
  })
  it('shows the card on the tapped day: cover, remember this, the finish day and her stars', () => {
    render(<CalendarPage books={[book]} onShowBook={() => {}} onUpdate={() => {}} startDay="2027-11-07" />)
    const list = screen.getByRole('list', { name: 'Book birthdays' })
    expect(list.textContent).toContain('🎂')
    expect(list.textContent).toContain('Fourth Wing')
    expect(list.textContent).toContain('Remember this?')
    expect(list.textContent).toContain('You finished it on 7 November 2026, 1 year ago · 4½ stars')
    expect(screen.getByRole('button', { name: 'Open Fourth Wing' })).toBeTruthy()
  })
})
