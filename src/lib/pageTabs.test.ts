import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_TABS,
  EDGE_PX,
  TABS_KEY,
  addTab,
  cleanTabs,
  isClearSwipe,
  moveTab,
  readTabs,
  removeTab,
  swipeMayStart,
  swipeTarget,
  underMore,
  writeTabs,
} from './pageTabs'

afterEach(() => {
  localStorage.clear()
  document.body.innerHTML = ''
})

describe('her tabs (Hanna, 3 Dec 2026)', () => {
  it('start as the phone bar she had plus Darts', () => {
    expect(DEFAULT_TABS).toEqual(['shelf', 'dashboard', 'calendar', 'challenges', 'darts'])
    expect(readTabs()).toEqual(DEFAULT_TABS)
  })

  it('a stored value is made safe: unknown ids and repeats dropped, at most five, nothing left is the usual', () => {
    expect(cleanTabs(['garden', 'nope', 'garden', 'shelf'])).toEqual(['garden', 'shelf'])
    expect(cleanTabs(['shelf', 'dashboard', 'series', 'stats', 'garden', 'darts'])).toHaveLength(5)
    expect(cleanTabs([])).toEqual(DEFAULT_TABS)
    expect(cleanTabs('shelf')).toEqual(DEFAULT_TABS)
    expect(cleanTabs(null)).toEqual(DEFAULT_TABS)
  })

  it('a pinned Tidy up tab becomes Games (5 Dec 2026)', () => {
    expect(cleanTabs(['shelf', 'tidy', 'games'])).toEqual(['shelf', 'games'])
  })

  it('More holds the rest in the usual order (the Veg patch and Bookshop are in Games, 15 Dec 2026)', () => {
    expect(underMore(DEFAULT_TABS)).toEqual(['series', 'stats', 'creatures', 'garden', 'village', 'aquarium', 'tree', 'night', 'albums', 'games', 'orchestra'])
  })

  it('adds up to five, always keeps one, and moves within the row', () => {
    const four = ['shelf', 'dashboard', 'darts', 'garden'] as const
    expect(addTab(four, 'stats')).toEqual([...four, 'stats'])
    expect(addTab(DEFAULT_TABS, 'garden')).toEqual(DEFAULT_TABS)
    expect(removeTab(DEFAULT_TABS, 'calendar')).toEqual(['shelf', 'dashboard', 'challenges', 'darts'])
    expect(removeTab(['shelf'], 'shelf')).toEqual(['shelf'])
    expect(moveTab(DEFAULT_TABS, 'darts', -1)).toEqual(['shelf', 'dashboard', 'calendar', 'darts', 'challenges'])
    expect(moveTab(DEFAULT_TABS, 'shelf', -1)).toEqual(DEFAULT_TABS)
    expect(moveTab(DEFAULT_TABS, 'darts', 1)).toEqual(DEFAULT_TABS)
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

describe('🌙 Night joins her tabs once (4 Dec 2026)', () => {
  it('is added at the end once when there is room, and not again after she moves it away', async () => {
    const { addNightOnce } = await import('./pageTabs')
    writeTabs(['shelf', 'dashboard', 'darts'])
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'darts', 'night'])
    writeTabs(['shelf', 'dashboard', 'darts'])
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'darts'])
  })

  it('with five tabs it takes Challenges’ place, at the end; Challenges goes under More', async () => {
    const { addNightOnce } = await import('./pageTabs')
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'calendar', 'darts', 'night'])
    expect(underMore(readTabs())).toContain('challenges')
  })

  it('without Challenges among her five it waits under More', async () => {
    const { addNightOnce } = await import('./pageTabs')
    writeTabs(['shelf', 'dashboard', 'calendar', 'darts', 'garden'])
    addNightOnce()
    expect(readTabs()).toEqual(['shelf', 'dashboard', 'calendar', 'darts', 'garden'])
    expect(underMore(readTabs())).toContain('night')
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
