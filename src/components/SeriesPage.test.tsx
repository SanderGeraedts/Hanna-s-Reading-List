import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { inkOn } from '#/lib/ink'
import { SeriesPage } from './SeriesPage'

/** The Series page (T-0132, D-0100), knitted in T-0242. */

// a day close to the test books' finishes, so nothing is left hanging unless a test wants it
const SOON = '2026-06-01'
const TODAY = '2026-12-19'
let n = 0
const book = (title: string, extra: Partial<Book> = {}) => ({ id: `b${n++}`, title, authors: ['Ann'], color: '#333', status: 'want', addedAt: 1, pileFrom: '2026-12-01', ...extra }) as Book
const shelf = [
  book('Dune', { series: 'Dune', seriesIndex: 1, status: 'read', finished: ['2026-01-02'], authors: ['Herbert'] }),
  book('Dune Messiah', { series: 'Dune', seriesIndex: 2, status: 'reading', progress: 0.3, authors: ['Herbert'] }),
  book('God Emperor', { series: 'Dune', seriesIndex: 4, authors: ['Herbert'] }),
  book('Alpha', { series: 'Alpha', seriesIndex: 1, status: 'read', finished: ['2026-05-01'], authors: ['Zed'] }),
  book('Alpha Two', { series: 'Alpha', seriesIndex: 2, status: 'read', finished: ['2026-05-03'], authors: ['Zed'] }),
]

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('the Series page', () => {
  it('shows each series A–Z as spines on a shelf: read in colour, unread faded, a gap for a missing number', () => {
    const onShowBook = vi.fn()
    render(<SeriesPage books={shelf} onShowBook={onShowBook} today={SOON} />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Dune', '★ Completed', '★ Alpha'])
    expect(screen.getByText('Herbert · 1 of 3 read')).toBeTruthy()
    expect(screen.getByLabelText('Number 3: not on your shelf')).toBeTruthy()
    const read = screen.getByRole('button', { name: '#1 Dune: read' })
    expect(read.className).toContain('read')
    expect(screen.getByRole('button', { name: '#4 God Emperor: not read yet' }).className).toContain('unread')
    const reading = screen.getByRole('button', { name: '#2 Dune Messiah: reading, 30%' })
    expect(reading.className).toContain('reading')
    expect(reading.style.getPropertyValue('--fill')).toBe('30%')
    expect(read.getAttribute('title')).toBe('Dune')
    fireEvent.click(read)
    expect(onShowBook).toHaveBeenCalledWith(shelf[0].id)
  })

  it('sorts as she chooses and remembers it on this device, and finds a series', () => {
    render(<SeriesPage books={shelf} onShowBook={() => {}} today={SOON} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'progress' } })
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Dune', '★ Completed', '★ Alpha'])
    expect(localStorage.getItem('hannas-reading-list:series-sort')).toBe('progress')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a series' }), { target: { value: 'alp' } })
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['★ Completed', '★ Alpha'])
    // the summary counts every series, not the search
    expect(screen.getByText('★ 1 done')).toBeTruthy()
    expect(screen.getByText('1 in progress')).toBeTruthy()
  })

  it('shows knitted progress and the next book up, with a button to put it on Up next', () => {
    const onAddUpNext = vi.fn()
    const two = book('Bee Two', { series: 'Bee', seriesIndex: 2 })
    const books = [
      book('Bee One', { series: 'Bee', seriesIndex: 1, status: 'read', finished: ['2026-02-01'] }),
      two,
      book('Bee Three', { series: 'Bee', seriesIndex: 3 }),
      ...shelf,
    ]
    render(<SeriesPage books={books} onShowBook={() => {}} onAddUpNext={onAddUpNext} today={SOON} />)
    const bee = screen.getByRole('heading', { name: 'Bee' }).closest('li')!
    expect(within(bee).getByRole('img', { name: '1 of 3 read' })).toBeTruthy()
    expect(bee.querySelectorAll('.series-spine').length).toBe(3)
    expect(screen.getByText(/Reading now:/)).toBeTruthy()
    expect(bee.textContent).toContain('Next up: Bee Two')
    fireEvent.click(screen.getByRole('button', { name: 'Put on Up next' }))
    expect(onAddUpNext).toHaveBeenCalledWith(two)
    expect(screen.getAllByRole('button', { name: 'Put on Up next' }).length).toBe(1)
  })

  it('says a book is already on Up next instead of the button', () => {
    const books = [
      book('Cee One', { series: 'Cee', seriesIndex: 1, status: 'read', finished: ['2026-02-01'] }),
      book('Cee Two', { series: 'Cee', seriesIndex: 2, upNext: 1 }),
    ]
    render(<SeriesPage books={books} onShowBook={() => {}} onAddUpNext={() => {}} today={SOON} />)
    expect(screen.getByText('On Up next ✓')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Put on Up next' })).toBeNull()
  })
})

describe('the knitted Series page (T-0242)', () => {
  it('nudges a series left hanging for 6 months, with Put on Up next', () => {
    const onAddUpNext = vi.fn()
    const next = book('Owl 2', { series: 'Owl', seriesIndex: 2 })
    const books = [book('Owl 1', { series: 'Owl', seriesIndex: 1, status: 'read', finished: ['2026-03-10'] }), next]
    render(<SeriesPage books={books} onShowBook={() => {}} onAddUpNext={onAddUpNext} today={TODAY} />)
    expect(screen.getByRole('link', { name: '1 left hanging' }).getAttribute('href')).toBe('#series-hanging')
    const hanging = screen.getByRole('region', { name: 'Left hanging' })
    expect(hanging.textContent).toContain('You last read Owl in March 2026. Pick it back up?')
    fireEvent.click(within(hanging).getByRole('button', { name: 'Put on Up next' }))
    expect(onAddUpNext).toHaveBeenCalledWith(next)
  })

  it('saves a typed release day on the highest-numbered book and shows it under Coming out soon', () => {
    const onUpdate = vi.fn()
    const books = [
      book('Fox 1', { series: 'Fox', seriesIndex: 1, status: 'read', finished: ['2026-12-01'] }),
      book('Fox 2', { series: 'Fox', seriesIndex: 2 }),
    ]
    const { rerender } = render(<SeriesPage books={books} onShowBook={() => {}} onUpdate={onUpdate} today={TODAY} />)
    fireEvent.click(screen.getByRole('button', { name: "+ Next book's release day" }))
    const input = screen.getByLabelText('Next book comes out on') as HTMLInputElement
    expect(input.min).toBe(TODAY)
    fireEvent.change(input, { target: { value: '2027-01-14' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onUpdate).toHaveBeenCalledWith(books[1].id, { seriesNextOut: '2027-01-14' })
    const saved = [books[0], { ...books[1], seriesNextOut: '2027-01-14' }]
    rerender(<SeriesPage books={saved} onShowBook={() => {}} onUpdate={onUpdate} today={TODAY} />)
    expect(screen.getByText(/Next book: Thu 14 Jan 2027/)).toBeTruthy()
    const soon = screen.getByRole('region', { name: 'Coming out soon' })
    expect(soon.textContent).toContain('Next Fox book')
    expect(soon.textContent).toContain('your date')
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onUpdate).toHaveBeenLastCalledWith(books[1].id, { seriesNextOut: undefined })
  })

  it('Escape cancels the typed day', () => {
    const onUpdate = vi.fn()
    const books = [book('Elk 1', { series: 'Elk', seriesIndex: 1 }), book('Elk 2', { series: 'Elk', seriesIndex: 2 })]
    render(<SeriesPage books={books} onShowBook={() => {}} onUpdate={onUpdate} today={TODAY} />)
    fireEvent.click(screen.getByRole('button', { name: "+ Next book's release day" }))
    fireEvent.keyDown(screen.getByLabelText('Next book comes out on'), { key: 'Escape' })
    expect(screen.queryByLabelText('Next book comes out on')).toBeNull()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('shows the release-day note on the day and after, as a status', () => {
    const books = (releaseDate: string) => [
      book('Rain 1', { series: 'Rain', seriesIndex: 1, status: 'read', finished: ['2026-12-01'] }),
      book('Rain 2', { series: 'Rain', seriesIndex: 2, releaseDate }),
    ]
    const { rerender } = render(<SeriesPage books={books(TODAY)} onShowBook={() => {}} today={TODAY} />)
    expect(screen.getByRole('status').textContent).toContain('🎉 Out today: Rain 2 (Rain #2)')
    // plain pink with a stitched edge: never text on the knitted stitch tile (UX review)
    expect(screen.getByRole('status').className).not.toMatch(/\bknit/)
    rerender(<SeriesPage books={books('2026-12-15')} onShowBook={() => {}} today={TODAY} />)
    expect(screen.getByRole('status').textContent).toContain('Out since Tuesday: Rain 2')
    rerender(<SeriesPage books={books('2026-12-12')} onShowBook={() => {}} today={TODAY} />)
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('the words on a spine', () => {
  it('read on every spine colour (4.5:1), dark or light, whichever stands out most', () => {
    const lum = (c: string) => {
      const n = parseInt(c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16)
      const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    for (const c of ['#b07aa1', '#9b7b2f', '#76b7b2', '#2d4a7c', '#777777', '#e8dcc0', '#000000', '#ffffff', '#c0504d']) {
      const [hi, lo] = [lum(c), lum(inkOn(c))].sort((x, y) => y - x)
      expect((hi + 0.05) / (lo + 0.05), c).toBeGreaterThanOrEqual(4.45)
    }
  })
})
