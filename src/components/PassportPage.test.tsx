import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { underMore, DEFAULT_TABS } from '#/lib/pageTabs'
import { tabInfo } from './PageTabs'
import { PassportPage } from './PassportPage'
import { PassportStampRow } from './PassportStamp'

/** 🛂 The reading passport (T-0255). */

const book = (id: string, title: string, over: Partial<Book> = {}): Book => ({
  id,
  title,
  authors: ['Someone'],
  color: '#335577',
  status: 'read',
  addedAt: 0,
  ...over,
})

function Page({ start }: { start: Book[] }) {
  const [books, setBooks] = useState(start)
  const update = (id: string, patch: Partial<Book>) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  return <PassportPage books={books} onShowBook={() => {}} onUpdate={update} />
}

const at = (iso: string, width = 390) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(iso))
  // 390 px: one page at a time; 1280 px: two-page spreads
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: /min-width: 900px/.test(q) && width >= 900, addEventListener() {}, removeEventListener() {} }))
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const shelf = [
  book('a', 'Paris Days', { places: ['Paris (France)'], finished: ['2027-03-12'] }),
  book('b', 'More Paris', { places: ['France'], finished: ['2027-04-01'] }),
  book('c', 'Kyoto Nights', { places: ['Kyoto'], finished: ['2027-02-01'], sleepRead: true }),
  book('d', 'The Wardrobe', { places: ['London (England)', 'Narnia (Imaginary place)'], finished: ['2027-05-01'] }),
  book('e', 'Nowhere', { places: [], finished: ['2027-06-01'] }),
]

describe('the Passport page', () => {
  it('is under More with its icon', () => {
    expect(underMore(DEFAULT_TABS)).toContain('passport')
    expect(tabInfo('passport')).toMatchObject({ icon: '🛂', label: 'Passport' })
  })

  it('before 1 January 2027: a closed passport and when the first one opens', () => {
    at('2026-12-24T10:00:00')
    render(<Page start={shelf} />)
    expect(screen.getByText('Your first passport opens on 1 January 2027.')).toBeTruthy()
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('pages with Back / Next and the arrow keys, announcing each turn', () => {
    at('2027-09-15T10:00:00')
    render(<Page start={shelf} />)
    const region = screen.getByRole('region', { name: 'Reading passport 2027' })
    // cover, first page, one stamp page (2 countries), Imaginary lands, back cover
    expect(screen.getByText('Page 1 of 5')).toBeTruthy()
    expect(screen.getByRole('button', { name: '← Back' }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByText('Page 2 of 5')).toBeTruthy()
    expect(screen.getByText('2 countries · 4 books · 1 imaginary land')).toBeTruthy()
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    expect(screen.getByText('Page 3 of 5').getAttribute('aria-live')).toBe('polite')
    // a second book from the same country adds its cover to that stamp
    const france = screen.getByRole('listitem', { name: 'France, first stamp 12 March 2027, 2 books' })
    expect(within(france).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Open Paris Days', 'Open More Paris'])
    expect(screen.getByRole('listitem', { name: 'Japan, first stamp 1 February 2027, 1 book' })).toBeTruthy()
    // the made-up world is on the Imaginary lands page, not among the countries
    expect(screen.queryByRole('listitem', { name: /United Kingdom/ })).toBeNull()
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    expect(screen.getByRole('heading', { name: 'Imaginary lands' })).toBeTruthy()
    expect(screen.getByRole('listitem', { name: 'Narnia, first stamp 1 May 2027, 1 book' })).toBeTruthy()
    fireEvent.keyDown(region, { key: 'ArrowLeft' })
    expect(screen.getByText('Page 3 of 5')).toBeTruthy()
  })

  it('"Where is it set?" lists a book without a stamp, and picking a country stamps it at once', () => {
    at('2027-09-15T10:00:00')
    render(<Page start={shelf} />)
    const where = screen.getByRole('region', { name: 'Where is it set?' })
    expect(within(where).getByText('Nowhere')).toBeTruthy()
    fireEvent.click(within(where).getByRole('button', { name: 'Pick a country' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Another country' }), { target: { value: 'spa' } })
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Another country' }), { key: 'Enter' })
    expect(screen.queryByRole('region', { name: 'Where is it set?' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    expect(screen.getByText('3 countries · 5 books · 1 imaginary land')).toBeTruthy()
  })

  it('a new year: 2028 stands on the shelf beside 2027 and opens empty', () => {
    at('2028-01-03T10:00:00')
    render(<Page start={shelf} />)
    expect(screen.getByRole('button', { name: 'Passport 2027' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Passport 2028, open' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    expect(screen.getByText('No stamps yet. Finish a book and its country gets the first stamp.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Passport 2027' }))
    expect(screen.getByRole('region', { name: 'Reading passport 2027' })).toBeTruthy()
    expect(screen.getByText('Page 1 of 5')).toBeTruthy()
  })

  it('on a wide screen: the cover alone, then two-page spreads', () => {
    at('2027-09-15T10:00:00', 1280)
    const { container } = render(<Page start={shelf} />)
    expect(screen.getByText('Page 1 of 4')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    expect(container.querySelectorAll('.passport-book.spread .passport-leaf')).toHaveLength(2)
    expect(screen.getByText('Page 2 of 4')).toBeTruthy()
  })

  it('shows no map', () => {
    at('2027-09-15T10:00:00')
    const { container } = render(<Page start={shelf} />)
    expect(container.querySelector('.world-map, [class*="map"]')).toBeNull()
  })
})

describe('🛂 Passport stamp in the book panel', () => {
  function Row({ start }: { start: Book }) {
    const [b, setB] = useState(start)
    return <PassportStampRow book={b} onUpdate={(patch) => setB((x) => ({ ...x, ...patch }))} />
  }

  it('only for books finished in 2027 or later', () => {
    const { container } = render(<Row start={book('x', 'Old', { places: ['France'], finished: ['2026-05-01'] })} />)
    expect(container.textContent).toBe('')
  })

  it('Change moves the stamp, Not in my passport takes it out, Back to automatic restores it', () => {
    render(<Row start={book('x', 'Paris Days', { places: ['Paris (France)', 'Narnia'], finished: ['2027-03-01'] })} />)
    // the made-up world wins
    expect(screen.getByText(/Passport stamp: Narnia/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Back to automatic' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'France' }))
    expect(screen.getByText(/Passport stamp: France/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Not in my passport' }))
    expect(screen.getByText(/Passport stamp: not in my passport/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Back to automatic' }))
    expect(screen.getByText(/Passport stamp: Narnia/)).toBeTruthy()
  })

  it('without a stamp it says none yet; Escape closes the list without a change', () => {
    render(<Row start={book('x', 'Nowhere', { places: [], finished: ['2027-03-01'] })} />)
    expect(screen.getByText(/Passport stamp: none yet/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pick a country' }))
    const box = screen.getByRole('combobox', { name: 'Another country' })
    fireEvent.change(box, { target: { value: 'ice' } })
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.getByText(/Passport stamp: none yet/)).toBeTruthy()
  })
})
