import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

const requestBookshop = vi.fn()
vi.mock('./bookshop/BookshopCard', () => ({ requestBookshop: () => requestBookshop() }))

const { PageTabs, openBookshop } = await import('./PageTabs')

afterEach(() => {
  cleanup()
  requestBookshop.mockClear()
})

describe('the page tabs on a computer (T-0141, D-0109)', () => {
  it('hold a Bookshop button after Darts (T-0153) that is never the current page, and Orchestra after it at the end (Hanna, 2 Dec)', () => {
    render(<PageTabs view="garden" onView={() => {}} onBookshop={() => {}} />)
    const tabs = within(screen.getByRole('navigation', { name: 'Pages' })).getAllByRole('button')
    const names = tabs.map((t) => t.getAttribute('aria-label'))
    expect(names.at(-1)).toBe('Orchestra')
    expect(names.at(-2)).toBe('Bookshop')
    // after the last page: Garden, then Darts since T-0150 (merged with T-0152)
    expect(names.indexOf('Bookshop')).toBe(names.indexOf('Darts') + 1)
    expect(names.indexOf('Darts')).toBe(names.indexOf('Garden') + 1)
    expect(screen.getByRole('button', { name: 'Bookshop' }).getAttribute('aria-current')).toBeNull()
    expect(screen.getByRole('button', { name: 'Bookshop' }).textContent).toContain('🪙')
  })

  it('clicking Bookshop does what More › Bookshop does: asks for the shop and goes to the dashboard', () => {
    const onView = vi.fn()
    // index.tsx hands openBookshop(showView) to both the tabs and the phone's More menu
    render(<PageTabs view="shelf" onView={onView} onBookshop={openBookshop(onView)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bookshop' }))
    expect(requestBookshop).toHaveBeenCalledTimes(1)
    expect(onView).toHaveBeenCalledWith('dashboard')
    expect(onView).toHaveBeenCalledTimes(1)
  })

  it('the Orchestra tab is a page: it opens the orchestra view and shows as current there', () => {
    const onView = vi.fn()
    render(<PageTabs view="orchestra" onView={onView} onBookshop={() => {}} />)
    const tab = screen.getByRole('button', { name: 'Orchestra' })
    expect(tab.getAttribute('aria-current')).toBe('page')
    expect(tab.textContent).toContain('🎻')
    fireEvent.click(tab)
    expect(onView).toHaveBeenCalledWith('orchestra')
  })
})
