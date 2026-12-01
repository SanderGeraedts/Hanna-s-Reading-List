import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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
const { writeCelebrations } = await import('#/lib/celebrationSettings')

/** Celebration days are small marks in her own Calendar page (Hanna, 29 November 2026): no calendar of their own. */

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 29, 10, 0))
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

describe('celebration marks in the calendar', () => {
  it('marks 5 December with Sinterklaas and 21 December with the first day of winter', () => {
    render(<CalendarPage books={[]} onShowBook={() => {}} onUpdate={() => {}} startDay="2026-12-01" />)
    expect(screen.getByRole('button', { name: /^5 December: Sinterklaas/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^21 December: First day of winter/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^4 December$/ })).toBeTruthy()
  })
  it('leaves out a celebration she switched off', () => {
    writeCelebrations({ off: ['sinterklaas'] })
    render(<CalendarPage books={[]} onShowBook={() => {}} onUpdate={() => {}} startDay="2026-12-01" />)
    expect(screen.getByRole('button', { name: /^5 December$/ })).toBeTruthy()
  })
})
