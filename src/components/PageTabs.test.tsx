import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NIGHT_TAB_KEY, TABS_KEY, writeTabs } from '#/lib/pageTabs'

const requestBookshop = vi.fn()
vi.mock('./bookshop/BookshopCard', () => ({ requestBookshop: () => requestBookshop() }))

const { BottomBar, HubTabs, PageTabs, openBookshop } = await import('./PageTabs')

// these tests start after the one-time Night swap (pageTabs.test.ts covers the swap itself)
beforeEach(() => localStorage.setItem(NIGHT_TAB_KEY, '1'))

afterEach(() => {
  cleanup()
  requestBookshop.mockClear()
  localStorage.clear()
})

const pages = () => within(screen.getByRole('navigation', { name: 'Pages' }))

describe('her tabs on a computer (Hanna, 3 Dec 2026)', () => {
  it('show the usual five and ⋯ More, which holds the rest', () => {
    render(<PageTabs view="shelf" onView={() => {}} onBookshop={() => {}} />)
    const names = pages()
      .getAllByRole('button')
      .map((t) => t.getAttribute('aria-label'))
    expect(names).toEqual(['Bookshelf', 'Dashboard', 'My year', 'Darts', 'Night', 'More pages'])
    fireEvent.click(screen.getByRole('button', { name: 'More pages' }))
    const more = within(screen.getByRole('menu', { name: 'More pages' }))
      .getAllByRole('menuitem')
      .map((b) => b.textContent?.trim())
    expect(more).toEqual(['📖 My books', '✍️ Authors', '🏞️ Valley', '🎲 Games', '🛋️ Reading nook', '🛂 Passport', '🍭 Sweet shop', '🧁 Macarons', '✏️ Pick my tabs'])
  })

  it('opening the Bookshop (now from its Games tile) asks for the shop and goes to the dashboard', () => {
    const onView = vi.fn()
    openBookshop(onView)()
    expect(requestBookshop).toHaveBeenCalledTimes(1)
    expect(onView).toHaveBeenCalledWith('dashboard')
  })

  it('a page under More opens from there, and More shows as current on it; a part of the valley counts as the Valley', () => {
    const onView = vi.fn()
    render(<PageTabs view="creatures" onView={onView} onBookshop={() => {}} />)
    const more = screen.getByRole('button', { name: 'More pages' })
    expect(more.className).toContain('active')
    fireEvent.click(more)
    const item = screen.getByRole('menuitem', { name: /Valley/ })
    expect(item.getAttribute('aria-current')).toBe('page')
    fireEvent.click(item)
    expect(onView).toHaveBeenCalledWith('valley')
    for (const old of ['Creatures', 'Garden', 'Village', 'Aquarium', 'Choice tree']) expect(screen.queryByRole('menuitem', { name: new RegExp(old) })).toBeNull()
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
    // five already: Valley can't be added until one goes under More
    expect((sheet.getByRole('button', { name: 'Make Valley a tab' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(sheet.getByRole('button', { name: 'Put My year under More' }))
    fireEvent.click(sheet.getByRole('button', { name: 'Make Valley a tab' }))
    fireEvent.click(sheet.getByRole('button', { name: 'Move Valley earlier' }))
    fireEvent.click(sheet.getByRole('button', { name: 'Done' }))
    const [computer, phone] = screen.getAllByRole('navigation', { name: 'Pages' })
    expect(
      within(computer)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Bookshelf', 'Dashboard', 'Darts', 'Valley', 'Night', 'More pages'])
    expect(
      within(phone)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['📚Shelf', '📊Dashboard', '🎯Darts', '🏞️Valley', '🌙Night', '⋯More'])
  })

  it('a Bookshop or Veg patch tab pinned before they moved into Games is gone (15 Dec 2026)', () => {
    act(() => {
      writeTabs(['dashboard', 'bookshop', 'veg'])
    })
    render(<PageTabs view="dashboard" onView={() => {}} onBookshop={() => {}} />)
    expect(pages().queryByRole('button', { name: 'Bookshop' })).toBeNull()
    expect(pages().queryByRole('button', { name: 'Veg patch' })).toBeNull()
    expect(pages().getByRole('button', { name: 'Dashboard' })).toBeTruthy()
  })
})

describe('pages with tabs at the top (15 Dec 2026)', () => {
  it('My year is current on Calendar and on Challenges', () => {
    render(<PageTabs view="challenges" onView={() => {}} onBookshop={() => {}} />)
    expect(pages().getByRole('button', { name: 'My year' }).className).toContain('active')
    expect(pages().getByRole('button', { name: 'More pages' }).className).not.toContain('active')
  })

  it('My year opens from its entry; the tabs at the top switch between Calendar and Challenges', () => {
    const onView = vi.fn()
    render(<HubTabs view="calendar" onView={onView} />)
    const tabs = within(screen.getByRole('tablist', { name: 'My year' }))
    expect(tabs.getByRole('tab', { name: '📅 Calendar' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(tabs.getByRole('tab', { name: '🏆 Challenges' }))
    expect(onView).toHaveBeenCalledWith('challenges')
  })

  it('My books is current on Series, Stats and Albums, with its tabs at the top (and the Pop-up book, T-0237)', () => {
    localStorage.setItem(TABS_KEY, JSON.stringify(['shelf', 'books', 'darts']))
    const onView = vi.fn()
    render(
      <>
        <PageTabs view="stats" onView={() => {}} onBookshop={() => {}} />
        <HubTabs view="stats" onView={onView} />
      </>,
    )
    expect(pages().getByRole('button', { name: 'My books' }).className).toContain('active')
    const tabs = within(screen.getByRole('tablist', { name: 'My books' }))
    expect(tabs.getAllByRole('tab').map((t) => t.textContent)).toEqual(['🗂️ Series', '📈 Stats', '📚 Albums', '📖 Pop-up book'])
    fireEvent.click(tabs.getByRole('tab', { name: '📚 Albums' }))
    expect(onView).toHaveBeenCalledWith('albums')
  })

  it('no tabs at the top on a page that is not a tab page', () => {
    const { container } = render(<HubTabs view="valley" onView={() => {}} />)
    expect(container.innerHTML).toBe('')
  })

  it('a Calendar tab pinned before the change shows as My year', () => {
    localStorage.setItem(TABS_KEY, JSON.stringify(['shelf', 'calendar', 'challenges', 'darts']))
    render(<PageTabs view="shelf" onView={() => {}} onBookshop={() => {}} />)
    expect(pages().getByRole('button', { name: 'My year' })).toBeTruthy()
    expect(pages().queryByRole('button', { name: 'Calendar' })).toBeNull()
  })
})

describe('the Darts tab and the bracket (T-0235)', () => {
  it('carries a dot, top and bottom, only when a bracket has something to fill in', () => {
    const { rerender } = render(
      <>
        <PageTabs view="shelf" onView={() => {}} onBookshop={() => {}} dartsDue={2} />
        <BottomBar view="shelf" onView={() => {}} onBookshop={() => {}} dartsDue={2} />
      </>,
    )
    expect(screen.getAllByRole('button', { name: 'Darts: something to fill in' })).toHaveLength(2)
    expect(document.querySelectorAll('.bracket-due-dot')).toHaveLength(2)
    rerender(
      <>
        <PageTabs view="shelf" onView={() => {}} onBookshop={() => {}} />
        <BottomBar view="shelf" onView={() => {}} onBookshop={() => {}} />
      </>,
    )
    expect(document.querySelectorAll('.bracket-due-dot')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /bracket/i })).toBeNull()
  })

  it('Darts is current on its Bracket view; the old "The Bookworm / Bracket" tabs above the page are gone (T-0245)', () => {
    const onView = vi.fn()
    render(
      <>
        <PageTabs view="bracket" onView={() => {}} onBookshop={() => {}} />
        <HubTabs view="bracket" onView={onView} dartsDue={1} />
      </>,
    )
    expect(pages().getByRole('button', { name: 'Darts' }).className).toContain('active')
    // the page has its own tab row (Bracket / Season / Players / More)
    expect(screen.queryByRole('tab', { name: '🎯 The Bookworm' })).toBeNull()
    expect(screen.queryByRole('tablist')).toBeNull()
  })
})
