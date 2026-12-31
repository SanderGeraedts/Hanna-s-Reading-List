import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_TABS,
  EDGE_PX,
  HUBS,
  HUB_KEY,
  TABS_KEY,
  TAB_IDS,
  addTab,
  cleanTabs,
  isClearSwipe,
  moveTab,
  openHub,
  readTabs,
  rememberSub,
  removeTab,
  subOf,
  swipeMayStart,
  swipeTarget,
  tabOf,
  underMore,
  writeTabs,
} from './pageTabs'

afterEach(() => {
  localStorage.clear()
  document.body.innerHTML = ''
})

describe('her tabs (Hanna, 3 Dec 2026)', () => {
  it('start as Bookshelf, Dashboard, My year, Darts and Worlds (Night went into Worlds, 27 Dec 2026)', () => {
    expect(DEFAULT_TABS).toEqual(['shelf', 'dashboard', 'year', 'darts', 'worlds'])
    expect(readTabs()).toEqual(DEFAULT_TABS)
  })

  it('a stored value is made safe: unknown ids and repeats dropped, at most five, nothing left is the usual', () => {
    expect(cleanTabs(['worlds', 'nope', 'worlds', 'shelf'])).toEqual(['worlds', 'shelf'])
    expect(cleanTabs(['shelf', 'dashboard', 'books', 'worlds', 'games', 'darts'])).toHaveLength(5)
    expect(cleanTabs([])).toEqual(DEFAULT_TABS)
    expect(cleanTabs('shelf')).toEqual(DEFAULT_TABS)
    expect(cleanTabs(null)).toEqual(DEFAULT_TABS)
  })

  it('a pinned Calendar, Challenges or Orchestra tab becomes the page it went into (15 Dec 2026)', () => {
    expect(cleanTabs(['shelf', 'calendar', 'challenges', 'darts'])).toEqual(['shelf', 'year', 'darts'])
    expect(cleanTabs(['challenges', 'shelf', 'calendar'])).toEqual(['year', 'shelf'])
    expect(cleanTabs(['shelf', 'orchestra', 'night'])).toEqual(['shelf', 'worlds'])
  })

  it('a pinned Valley, Night, nook or Passport tab (or a part of the valley) becomes Worlds, once (27 Dec 2026)', () => {
    for (const old of ['village', 'aquarium', 'creatures', 'garden', 'tree', 'valley', 'night', 'nook', 'passport']) expect(cleanTabs(['shelf', old, 'darts'])).toEqual(['shelf', 'worlds', 'darts'])
    expect(cleanTabs(['garden', 'shelf', 'night', 'passport', 'valley'])).toEqual(['worlds', 'shelf'])
  })

  it('a pinned Sweet shop or Macarons tab becomes Treats, and Authors becomes My books (27 Dec 2026)', () => {
    expect(cleanTabs(['sweets', 'shelf', 'macarons'])).toEqual(['treats', 'shelf'])
    expect(cleanTabs(['authors', 'series'])).toEqual(['books'])
  })

  it('the pages in Worlds, Treats and the valley are no tab or More entry of their own', () => {
    for (const part of ['village', 'aquarium', 'creatures', 'garden', 'tree', 'valley', 'night', 'nook', 'passport']) {
      expect(TAB_IDS as readonly string[]).not.toContain(part)
      expect(underMore([])).not.toContain(part)
      expect(tabOf(part)).toBe('worlds')
    }
    for (const part of ['sweets', 'macarons']) expect(tabOf(part)).toBe('treats')
    expect(tabOf('authors')).toBe('books')
  })

  it('a pinned Tidy up tab becomes Games (5 Dec 2026)', () => {
    expect(cleanTabs(['shelf', 'tidy', 'games'])).toEqual(['shelf', 'games'])
  })

  it('More holds the rest in the usual order (the Veg patch and Bookshop are in Games, 15 Dec 2026)', () => {
    expect(underMore(DEFAULT_TABS)).toEqual(['books', 'treats', 'games'])
  })

  it('adds up to five, always keeps one, and moves within the row', () => {
    const four = ['shelf', 'dashboard', 'darts', 'worlds'] as const
    expect(addTab(four, 'books')).toEqual([...four, 'books'])
    expect(addTab(DEFAULT_TABS, 'treats')).toEqual(DEFAULT_TABS)
    expect(removeTab(DEFAULT_TABS, 'year')).toEqual(['shelf', 'dashboard', 'darts', 'worlds'])
    expect(removeTab(['shelf'], 'shelf')).toEqual(['shelf'])
    expect(moveTab(DEFAULT_TABS, 'darts', -1)).toEqual(['shelf', 'dashboard', 'darts', 'year', 'worlds'])
    expect(moveTab(DEFAULT_TABS, 'shelf', -1)).toEqual(DEFAULT_TABS)
    expect(moveTab(DEFAULT_TABS, 'worlds', 1)).toEqual(DEFAULT_TABS)
  })

  it('are kept on this device, and bad stored text reads as the usual', () => {
    writeTabs(['darts', 'shelf'])
    expect(JSON.parse(localStorage.getItem(TABS_KEY)!)).toEqual(['darts', 'shelf'])
    expect(readTabs()).toEqual(['darts', 'shelf'])
    localStorage.setItem(TABS_KEY, '{oops')
    expect(readTabs()).toEqual(DEFAULT_TABS)
  })
})

describe('swiping on a phone', () => {
  it('moves only between Dashboard, Shelf and Darts, and stops at the ends', () => {
    // finger to the left: the next page
    expect(swipeTarget('dashboard', -100)).toBe('shelf')
    expect(swipeTarget('shelf', -100)).toBe('darts')
    expect(swipeTarget('darts', -100)).toBeNull()
    // finger to the right: the page before
    expect(swipeTarget('darts', 100)).toBe('shelf')
    expect(swipeTarget('shelf', 100)).toBe('dashboard')
    expect(swipeTarget('dashboard', 100)).toBeNull()
    // never from another page
    expect(swipeTarget('calendar', -100)).toBeNull()
    expect(swipeTarget('garden', 100)).toBeNull()
  })

  it('only a clear, mostly sideways and quick swipe counts', () => {
    expect(isClearSwipe(-120, 20, 250)).toBe(true)
    expect(isClearSwipe(-40, 0, 200)).toBe(false) // too short
    expect(isClearSwipe(-120, 80, 250)).toBe(false) // too steep: a scroll
    expect(isClearSwipe(-120, 10, 1500)).toBe(false) // too slow: a drag
  })

  it('never starts on something with its own gesture, and on the 3D shelf only from the edge', () => {
    document.body.innerHTML = `
      <input id="range" type="range" />
      <div role="slider"><span id="thumb"></span></div>
      <section role="dialog"><p id="in-dialog">x</p></section>
      <div class="stage"><canvas id="shelf"></canvas></div>
      <p id="text">plain</p>`
    const el = (id: string) => document.getElementById(id)
    expect(swipeMayStart(el('range'), 200, 400)).toBe(false)
    expect(swipeMayStart(el('thumb'), 200, 400)).toBe(false)
    expect(swipeMayStart(el('in-dialog'), 200, 400)).toBe(false)
    expect(swipeMayStart(el('shelf'), 200, 400)).toBe(false)
    expect(swipeMayStart(el('shelf'), EDGE_PX - 4, 400)).toBe(true)
    expect(swipeMayStart(el('shelf'), 400 - EDGE_PX + 4, 400)).toBe(true)
    expect(swipeMayStart(el('text'), 200, 400)).toBe(true)
  })

  it('never starts inside a sideways scroller', () => {
    document.body.innerHTML = `<div id="row" style="overflow-x: auto"><span id="chip">chip</span></div>`
    const row = document.getElementById('row')!
    Object.defineProperty(row, 'scrollWidth', { value: 900 })
    Object.defineProperty(row, 'clientWidth', { value: 300 })
    expect(swipeMayStart(document.getElementById('chip'), 200, 400)).toBe(false)
  })

  it('never starts on something that takes its own drags (touch-action: none, draggable)', () => {
    document.body.innerHTML = `<div style="touch-action: none"><span id="star">★</span></div><div draggable="true"><span id="handle">≡</span></div>`
    expect(swipeMayStart(document.getElementById('star'), 200, 400)).toBe(false)
    expect(swipeMayStart(document.getElementById('handle'), 200, 400)).toBe(false)
  })
})

describe('🌙 Night joins her tabs once (4 Dec 2026), as Worlds since 27 Dec 2026', () => {
  it('is added at the end once when there is room, and not again after she moves it away', async () => {
    const { addNightOnce } = await import('./pageTabs')
    writeTabs(['shelf', 'dashboard', 'darts'])
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'darts', 'worlds'])
    writeTabs(['shelf', 'dashboard', 'darts'])
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'darts'])
  })

  it('is already one of the usual five, so nothing changes by default', async () => {
    const { addNightOnce } = await import('./pageTabs')
    addNightOnce()
    expect(readTabs()).toEqual(DEFAULT_TABS)
  })

  it('with five tabs and no Worlds it waits under More', async () => {
    const { addNightOnce } = await import('./pageTabs')
    writeTabs(['shelf', 'dashboard', 'year', 'darts', 'books'])
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'year', 'darts', 'books'])
    expect(underMore(readTabs())).toContain('worlds')
  })
})

describe('pages with tabs at the top (15 Dec 2026)', () => {
  it('My year reopens on the tab she used last, and starts on Calendar', () => {
    expect(openHub('year')).toBe('calendar')
    rememberSub('challenges')
    expect(openHub('year')).toBe('challenges')
    rememberSub('calendar')
    expect(openHub('year')).toBe('calendar')
  })
  it('a tab of My year is under the My year entry, other pages under themselves', () => {
    expect(tabOf('calendar')).toBe('year')
    expect(tabOf('challenges')).toBe('year')
    expect(tabOf('games')).toBe('games')
    expect(openHub('games')).toBe('games')
    // a part of the valley is under Worlds, and opens itself when asked for (T-0231)
    expect(tabOf('garden')).toBe('worlds')
    expect(openHub('garden')).toBe('garden')
  })
  it('Worlds reopens on the world she visited last, and starts on the Valley (27 Dec 2026)', () => {
    expect(openHub('worlds')).toBe('valley')
    rememberSub('passport')
    expect(openHub('worlds')).toBe('passport')
    expect(openHub('treats')).toBe('sweets')
    rememberSub('macarons')
    expect(openHub('treats')).toBe('macarons')
    // each page keeps its own
    expect(openHub('worlds')).toBe('passport')
  })
  it('a bad stored value or blocked storage reads as the first tab', () => {
    localStorage.setItem(HUB_KEY, '{oops')
    expect(openHub('year')).toBe('calendar')
    localStorage.setItem(HUB_KEY, JSON.stringify({ year: 'nope' }))
    expect(openHub('year')).toBe('calendar')
  })
  it('Series, Stats and Albums are tabs of My books, which a pinned old tab becomes', () => {
    expect(tabOf('stats')).toBe('books')
    expect(tabOf('about')).toBe('books')
    expect(openHub('books')).toBe('series')
    expect(cleanTabs(['shelf', 'albums', 'series', 'stats', 'darts'])).toEqual(['shelf', 'books', 'darts'])
  })
  it('🎞️ Look back is My year’s third tab, remembered like the others; the Pop-up book is its page (T-0273)', () => {
    expect(tabOf('lookback')).toBe('year')
    rememberSub('lookback')
    expect(openHub('year')).toBe('lookback')
    // the Pop-up book (an old ?view=popup link) sits under My year and counts as Look back
    rememberSub('calendar')
    expect(tabOf('popup')).toBe('year')
    expect(subOf('popup')).toBe('lookback')
    rememberSub('popup')
    expect(openHub('year')).toBe('lookback')
    // and it is no tab of My books any more
    expect(HUBS.find((h) => h.id === 'books')!.subs.map((s) => s.view)).not.toContain('popup')
    expect(HUBS.find((h) => h.id === 'year')!.subs.map((s) => s.view)).toEqual(['calendar', 'challenges', 'lookback'])
  })
  it('the bracket is a tab of Darts, which always opens on playing', () => {
    expect(tabOf('bracket')).toBe('darts')
    rememberSub('bracket')
    expect(openHub('darts')).toBe('darts')
  })
  it('⚙️ Settings is no tab: it can not be pinned, and no swipe goes to or from it (T-0274)', () => {
    expect(tabOf('settings')).toBe('settings')
    expect(cleanTabs(['shelf', 'settings'])).toEqual(['shelf'])
    expect(swipeTarget('settings', -100)).toBeNull()
    expect(swipeTarget('settings', 100)).toBeNull()
  })
})

describe('the Veg patch and the Bookshop live in Games (Hanna, 15 Dec 2026)', () => {
  it('never lists them under More', () => {
    const more = underMore(['shelf'])
    expect(more).not.toContain('veg')
    expect(more).not.toContain('bookshop')
    expect(more).toContain('games')
  })
  it('drops a pinned tab for either, and keeps the rest in order', () => {
    expect(cleanTabs(['shelf', 'veg', 'dashboard', 'bookshop'])).toEqual(['shelf', 'dashboard'])
    expect(cleanTabs(['veg', 'bookshop'])).toEqual([...DEFAULT_TABS])
  })
  it('cannot make either a tab again', () => {
    expect(addTab(['shelf'], 'veg')).toEqual(['shelf'])
    expect(addTab(['shelf'], 'bookshop')).toEqual(['shelf'])
  })
})
