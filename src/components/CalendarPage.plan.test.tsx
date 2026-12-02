import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
const { useCalendarWaiting } = await import('./CalendarWaiting')

/** Plan ahead (Hanna, 29 November 2026): a pile book on a day to come, also into Up next. */

const pile: Book = { id: 'p', title: 'Piranesi', authors: ['Susanna Clarke'], color: '#456', status: 'want', addedAt: 0 }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 3, 10, 0))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('planning a book on a day', () => {
  it('plans a pile book on a future day and puts it in Up next', () => {
    const onUpdate = vi.fn()
    const onAddUpNext = vi.fn()
    render(<CalendarPage books={[pile]} onShowBook={() => {}} onUpdate={onUpdate} onAddUpNext={onAddUpNext} startDay="2026-12-10" />)
    fireEvent.click(screen.getByRole('button', { name: '📅 Plan a book' }))
    fireEvent.change(screen.getByLabelText('Pick a book from your pile'), { target: { value: 'p' } })
    fireEvent.click(screen.getByRole('button', { name: 'Plan it' }))
    expect(onUpdate).toHaveBeenCalledWith('p', { planned: '2026-12-10' })
    expect(onAddUpNext).toHaveBeenCalledWith(expect.objectContaining({ id: 'p', planned: '2026-12-10' }))
  })

  it('shows the plan on its day, with a mark', () => {
    render(<CalendarPage books={[{ ...pile, planned: '2026-12-10' }]} onShowBook={() => {}} onUpdate={() => {}} startDay="2026-12-10" />)
    const day = screen.getAllByRole('button').find((b) => (b.getAttribute('aria-label') ?? '').startsWith('10 December'))!
    expect(day.getAttribute('aria-label')).toContain('you planned to start Piranesi')
    expect(screen.getByText('📅 You planned to start it')).toBeTruthy()
  })

  it('offers no planning on a day gone by', () => {
    render(<CalendarPage books={[pile]} onShowBook={() => {}} onUpdate={() => {}} startDay="2026-12-01" />)
    expect(screen.queryByRole('button', { name: '📅 Plan a book' })).toBeNull()
  })
})

function Waiting({ books, onUpdate }: { books: Book[]; onUpdate: (id: string, p: Partial<Book>) => void }) {
  return <>{useCalendarWaiting(books, onUpdate, () => {}, undefined, '2026-12-03').node}</>
}

describe('the planned day in Waiting for you', () => {
  it('says so on the day; Not today moves it to tomorrow', () => {
    const onUpdate = vi.fn()
    render(<Waiting books={[{ ...pile, planned: '2026-12-03' }]} onUpdate={onUpdate} />)
    expect(screen.getByText(/Today you planned to start/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Not today: move Piranesi to tomorrow' }))
    expect(onUpdate).toHaveBeenCalledWith('p', { planned: '2026-12-04' })
  })

  it('reminds her a week before a wanted book comes out', () => {
    render(<Waiting books={[{ ...pile, releaseDate: '2026-12-08' }]} onUpdate={() => {}} />)
    expect(screen.getByText('Out in 5 days')).toBeTruthy()
  })
})
