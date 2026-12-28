import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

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

const { StatsPage } = await import('./StatsPage')
const { AllTimeRecordsCard } = await import('./StatsCards')

/**
 * The Stats tabs (T-0241): This year / All years / Records, arrow keys between them, every block
 * in the tab the Design names, the new cards, and the dashboard's 📍 line opening All years at the map.
 */

const book = (b: Partial<Book> & { id: string }): Book => ({ title: b.id, authors: ['Ann'], status: 'read', color: '#000', addedAt: 0, readCount: 1, ...b }) as Book

const BOOKS: Book[] = [
  book({ id: 'long', title: 'The Long One', pages: 812, started: ['2026-12-02'], readingLog: { '2026-12-02': 0.5, '2026-12-03': 0.5 }, finished: ['2026-12-03'], series: 'Saga', seriesIndex: 1 }),
  book({ id: 'short', title: 'Short', pages: 120, started: ['2026-12-05'], readingLog: { '2026-12-05': 1 }, finished: ['2026-12-05'], series: 'Saga', seriesIndex: 2 }),
  book({ id: 'old', title: 'Old', pages: 300, finished: ['2025-05-05'], readingLog: { '2025-05-05': 1 } }),
]

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00'))
})
afterAll(() => vi.useRealTimers())
afterEach(cleanup)

const show = (books = BOOKS, extra: { focusMap?: boolean; onFocused?: () => void; onShowBook?: (id: string) => void; onOpenSeries?: () => void } = {}) =>
  render(<StatsPage books={books} accountId={null} onShowBook={extra.onShowBook ?? (() => {})} onOpenGoal={() => {}} {...extra} />)
const tab = (name: string) => screen.getByRole('tab', { name })
const heading = (name: string | RegExp) => screen.queryByRole('heading', { name })

describe('the Stats tabs', () => {
  it('opens on This year, with three tabs and one panel labelled by its tab', () => {
    show()
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['This year', 'All years', 'Records'])
    expect(tab('This year').getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tabpanel', { name: 'This year' })).toBeTruthy()
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1)
  })

  it('arrow keys move between the tabs, and wrap round', () => {
    show()
    fireEvent.keyDown(tab('This year'), { key: 'ArrowRight' })
    expect(tab('All years').getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tab('All years'))
    fireEvent.keyDown(tab('All years'), { key: 'ArrowRight' })
    expect(tab('Records').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('Records'), { key: 'ArrowRight' })
    expect(tab('This year').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('This year'), { key: 'ArrowLeft' })
    expect(tab('Records').getAttribute('aria-selected')).toBe('true')
    // only the chosen tab is in the tab order
    expect(tab('Records').tabIndex).toBe(0)
    expect(tab('This year').tabIndex).toBe(-1)
  })

  it('This year has its blocks and the new cards; not the all-years blocks, nor ▶ Play (in Look back now, T-0273)', () => {
    show()
    for (const name of ['2026 in numbers', 'Books per month · 2026', 'Pages per month', 'Genre flower', 'When I read most', 'What I read', 'Book lengths', 'Pace', 'Highlights'])
      expect(heading(name), name).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Play your/ })).toBeNull()
    expect(heading('Your books, all the years')).toBeNull()
    expect(heading('Personal bests')).toBeNull()
  })

  it('All years has the all-time blocks, the new cards and the books of all the years, with no pickers', () => {
    show()
    fireEvent.click(tab('All years'))
    for (const name of ['All time in numbers', 'Genre flower', 'When I read most', 'What I read', 'Book lengths', 'Pace', 'Highlights', 'Your books, all the years'])
      expect(heading(name), name).toBeTruthy()
    expect(heading(/Books per month/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Play your/ })).toBeNull()
    expect(screen.queryByLabelText('Year')).toBeNull()
    // pace per year: one column each
    expect(screen.getByRole('img', { name: /Pages on a reading day: 2026: \d+, 2025: 300/ })).toBeTruthy()
  })

  it('Records lists the all-time records with the series, counting from 2 December 2026, no "New this year" in her first year', () => {
    const opened: string[] = []
    let series = 0
    show(BOOKS, { onShowBook: (id) => opened.push(id), onOpenSeries: () => series++ })
    fireEvent.click(tab('Records'))
    const card = screen.getByRole('region', { name: 'Records' })
    for (const label of ['Longest book', 'Fastest read', 'Longest reading streak', 'Best month', 'Most pages in a day', 'Series finished', 'Longest series read'])
      expect(card.textContent).toContain(label)
    expect(card.textContent).toContain('set in December 2026')
    expect(card.textContent).toContain('1 series')
    expect(card.textContent).toContain('Counting from 2 December 2026.')
    // every record is from 2026, her first records year: nothing beaten, so no tag (UX review)
    expect(card.querySelectorAll('.knit-tag-new').length).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'The Long One' }))
    expect(opened).toEqual(['long'])
    fireEvent.click(screen.getByRole('button', { name: 'Saga' }))
    expect(series).toBe(1)
  })

  it('Records shows no "New this year" in 2026 with a series finished before 2 December 2026 (tester send-back)', () => {
    const books = [
      ...BOOKS,
      book({ id: 'p1', title: 'P1', finished: ['2025-03-01'], series: 'Prior', seriesIndex: 1 }),
      book({ id: 'p2', title: 'P2', finished: ['2025-04-01'], series: 'Prior', seriesIndex: 2 }),
      book({ id: 'n1', title: 'N1', finished: ['2026-12-06'], series: 'Next', seriesIndex: 1 }),
      book({ id: 'n2', title: 'N2', finished: ['2026-12-07'], series: 'Next', seriesIndex: 2 }),
    ]
    show(books)
    fireEvent.click(tab('Records'))
    const card = screen.getByRole('region', { name: 'Records' })
    expect(card.textContent).toContain('3 series')
    expect(card.querySelectorAll('.knit-tag-new').length).toBe(0)
  })

  it('Records tags exactly the record a later year beat', () => {
    const books = [
      ...BOOKS,
      book({ id: 'longer', title: 'Longer', pages: 900, started: ['2027-01-10'], readingLog: { '2027-01-10': 0.25, '2027-01-15': 0.25, '2027-01-20': 0.25, '2027-01-25': 0.25 }, finished: ['2027-01-25'] }),
    ]
    render(<AllTimeRecordsCard books={books} onShowBook={() => {}} now={new Date(2027, 1, 1, 12)} />)
    const tags = [...document.querySelectorAll('.knit-tag-new')]
    expect(tags.map((t) => t.closest('div')!.querySelector('dt')!.textContent)).toEqual(['Longest book'])
  })

  it('the dashboard’s 📍 line opens All years at the map', () => {
    let focused = 0
    show(BOOKS, { focusMap: true, onFocused: () => focused++ })
    expect(tab('All years').getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement?.id).toBe('world-title')
    expect(focused).toBe(1)
  })
})

describe('the new cards with little or nothing on the shelf', () => {
  it('an empty shelf shows the empty lines on every tab', () => {
    show([])
    expect(screen.getByText('Nothing finished in 2026 yet.')).toBeTruthy()
    expect(screen.getByText('No finished books with a page count yet.')).toBeTruthy()
    expect(screen.getByText('Your pace shows up once you log some reading.')).toBeTruthy()
    fireEvent.click(tab('All years'))
    expect(screen.getByText('Nothing finished yet.')).toBeTruthy()
    fireEvent.click(tab('Records'))
    expect(screen.getByText('Your records show up here once you have finished a book.')).toBeTruthy()
  })

  it('one book: every card works with one value', () => {
    show([book({ id: 'one', title: 'One', pages: 300, started: ['2026-12-04'], readingLog: { '2026-12-04': 0.5, '2026-12-06': 0.5 }, finished: ['2026-12-06'] })])
    const lengths = screen.getByRole('region', { name: 'Book lengths' })
    expect(lengths.textContent).toContain('Average: 300 pages')
    expect(lengths.textContent).toContain('Thickest: One')
    const pace = screen.getByRole('region', { name: 'Pace' })
    expect(pace.textContent).toContain('150pages on a reading day')
    expect(pace.textContent).toContain('Finish two books to see how long a book takes you.')
    expect(pace.textContent).toContain('This month: 30 pages a day (November: 0)')
    expect(screen.getByText(/You read most on (Fridays and Sundays|Sundays and Fridays) \(1 day each\)\./)).toBeTruthy()
  })

  it('says how many books without a page count are left out', () => {
    show([book({ id: 'x', finished: ['2026-03-01'] }), book({ id: 'y', pages: 100, finished: ['2026-03-02'] })])
    expect(screen.getByText("1 book without a page count isn't counted.")).toBeTruthy()
  })
})
