import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NIGHT_TAB_KEY, writeTabs } from '#/lib/pageTabs'

const requestBookshop = vi.fn()
vi.mock('./bookshop/BookshopCard', () => ({ requestBookshop: () => requestBookshop() }))

const { BottomBar, PageTabs, openBookshop } = await import('./PageTabs')

// these tests start after the one-time Night swap (pageTabs.test.ts covers the swap itself)
beforeEach(() => localStorage.setItem(NIGHT_TAB_KEY, '1'))

afterEach(() => {
  cleanup()
  requestBookshop.mockClear()
  localStorage.clear()
})

const pages = () => within(screen.getByRole('navigation', { name: 'Pages' }))

describe('her tabs on a computer (Hanna, 3 Dec 2026)', () => {
  it('show the usual five and ⋯ More, which holds the rest, the Bookshop and then the Orchestra', () => {
    render(<PageTabs view="shelf" onView={() => {}} onBookshop={() => {}} />)
    const names = pages()
      .getAllByRole('button')
      .map((t) => t.getAttribute('aria-label'))
    expect(names).toEqual(['Bookshelf', 'Dashboard', 'Calendar', 'Challenges', 'Darts', 'More pages'])
    fireEvent.click(screen.getByRole('button', { name: 'More pages' }))
    const more = within(screen.getByRole('menu', { name: 'More pages' }))
      .getAllByRole('menuitem')
      .map((b) => b.textContent?.trim())
    expect(more).toEqual(['🗂️ Series', '📈 Stats', '🐾 Creatures', '🌱 Garden', '🏡 Village', '🐠 Aquarium', '🥕 Veg patch', '🌳 Choice tree', '🌙 Night', '📚 Albums', '🎲 Games', '❄️ Snow globes', '🪙 Bookshop', '🎻 Orchestra', '✏️ Pick my tabs'])
  })

  it('More › Bookshop asks for the shop and goes to the dashboard', () => {
    const onView = vi.fn()
    render(<PageTabs view="shelf" onView={onView} onBookshop={openBookshop(onView)} />)
    fireEvent.click(screen.getByRole('button', { name: 'More pages' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Bookshop/ }))
    expect(requestBookshop).toHaveBeenCalledTimes(1)
    expect(onView).toHaveBeenCalledWith('dashboard')
  })

  it('a page under More opens from there, and More shows as current on it', () => {
    const onView = vi.fn()
    render(<PageTabs view="orchestra" onView={onView} onBookshop={() => {}} />)
    const more = screen.getByRole('button', { name: 'More pages' })
    expect(more.className).toContain('active')
    fireEvent.click(more)
    const item = screen.getByRole('menuitem', { name: /Orchestra/ })
    expect(item.getAttribute('aria-current')).toBe('page')
    fireEvent.click(item)
    expect(onView).toHaveBeenCalledWith('orchestra')
  })

  it('Pick my tabs: making one a tab and moving it changes the tabs on the computer and the phone alike', () => {
    render(
      <>
        <PageTabs view="shelf" onView={() => {}} onBookshop={() => {}} />
        <BottomBar view="shelf" onView={() => {}} onBookshop={() => {}} />
      </>,
    )
    const [top] = screen.getAllByRole('navigation', { name: 'Pages' })
    fireEvent.click(within(top).getByRole('button', { name: 'More pages' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Pick my tabs/ }))
    const sheet = within(screen.getByRole('dialog', { name: 'Pick my tabs' }))
    // five already: Garden can't be added until one goes under More
    expect((sheet.getByRole('button', { name: 'Make Garden a tab' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(sheet.getByRole('button', { name: 'Put Calendar under More' }))
    fireEvent.click(sheet.getByRole('button', { name: 'Make Garden a tab' }))
    fireEvent.click(sheet.getByRole('button', { name: 'Move Garden earlier' }))
    fireEvent.click(sheet.getByRole('button', { name: 'Done' }))
    const [computer, phone] = screen.getAllByRole('navigation', { name: 'Pages' })
    expect(
      within(computer)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Bookshelf', 'Dashboard', 'Challenges', 'Garden', 'Darts', 'More pages'])
    expect(
      within(phone)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['📚Shelf', '📊Dashboard', '🏆Challenges', '🌱Garden', '🎯Darts', '⋯More'])
  })

  it('the Bookshop can be a tab: it opens the shop and is never the current page', () => {
    act(() => {
      writeTabs(['dashboard', 'bookshop'])
    })
    const onBookshop = vi.fn()
    render(<PageTabs view="dashboard" onView={() => {}} onBookshop={onBookshop} />)
    const shop = pages().getByRole('button', { name: 'Bookshop' })
    expect(shop.getAttribute('aria-current')).toBeNull()
    fireEvent.click(shop)
    expect(onBookshop).toHaveBeenCalledTimes(1)
  })
})
