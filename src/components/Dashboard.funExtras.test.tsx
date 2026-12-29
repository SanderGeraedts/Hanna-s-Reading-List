import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_LAYOUT } from '#/lib/dashboardLayout'

// no server: the dashboard signed out, its server functions mocked like the other dashboard tests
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
vi.mock('#/server/favourites', () => ({
  loadFavourites: async () => ({ kept: false }),
  saveFavourites: async () => ({ kept: false }),
}))

const { Dashboard } = await import('./Dashboard')

/**
 * Daily blocks first, the fun extras folded (T-0272, Hanna 28 Dec 2026): one "Fun & extras (n)"
 * pill under the daily blocks, folded at first and remembered on the device; no Challenges, My
 * stats or Fun & memories anywhere; Arrange moves blocks between the two sections; an old
 * stored layout loads with her favourites and hidden blocks as they were.
 */

const KEY = 'hannas-reading-list:dashboard:local'
const saved = () => JSON.parse(localStorage.getItem(KEY)!)
const OLD_DEFAULT = [
  ['readingtoday', 'todaysgames', 'upnext', 'podcasts', 'treehouse', 'night', 'yourweek', 'challenge', 'onthisday'],
  ['waiting', 'monthgoal', 'pile', 'village', 'celebration', 'advent', 'fact', 'lent'],
]
const oldLayout = (today: string[][], extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    sections: { today, challenges: [[], []], stats: [[], []], fun: [[], []] },
    hidden: [],
    folded: [],
    favourites: [],
    ...extra,
  })

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-20T12:00:00'))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const show = () => render(<Dashboard books={[]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
const pill = () => screen.getByRole('button', { name: /^Fun & extras, \d+ blocks?$/ })
const count = () => Number(pill().textContent!.match(/\((\d+)\)/)![1])
const block = (id: string) => document.querySelector<HTMLElement>(`.dashboard-grid [data-block="${id}"]`)
const sectionOf = (id: string) => block(id)?.closest('[data-section]')?.getAttribute('data-section')
const funBlocks = () => document.querySelectorAll('[data-section="fun"] [data-block]').length
const arrange = () => fireEvent.click(screen.getByRole('button', { name: 'Arrange' }))
const headings = () => screen.queryAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('the fold row', () => {
  it('daily blocks first, then a folded "Fun & extras (n)" pill; n is what shows when opened', () => {
    show()
    const p = pill()
    expect(p.getAttribute('aria-expanded')).toBe('false')
    expect(p.textContent).toMatch(/^Fun & extras, \d+ blocksFun & extras \(\d+\)▸$/)
    // folded: its blocks are not in the page
    expect(funBlocks()).toBe(0)
    expect(block('fact')).toBeNull()
    expect(sectionOf('readingtoday')).toBe('today')
    // right under the daily blocks
    expect(p.closest('section')!.previousElementSibling?.getAttribute('aria-label')).toBe('Today')
    const n = count()
    fireEvent.click(p)
    expect(p.getAttribute('aria-expanded')).toBe('true')
    // open: the same arrow, turned (T-0275)
    expect(p.querySelector('.dash-section-fold')!.className).toContain('open')
    expect(funBlocks()).toBe(n)
    // the count stays when open
    expect(count()).toBe(n)
  })

  it('opened stays open after a reload, and folds again', () => {
    show()
    fireEvent.click(pill())
    expect(saved().folded).not.toContain('fun')
    cleanup()
    show()
    expect(pill().getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(pill())
    cleanup()
    show()
    expect(pill().getAttribute('aria-expanded')).toBe('false')
  })

  it('n = 0: no row at all', () => {
    const fun = DEFAULT_LAYOUT.sections.fun.flat()
    localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_LAYOUT, sections: { ...DEFAULT_LAYOUT.sections, fun: [[], []] }, hidden: fun }))
    show()
    expect(screen.queryByRole('button', { name: /Fun & extras/ })).toBeNull()
  })

  it('a favourite fun block shows on top while the section is folded, and counts', () => {
    show()
    const n = count()
    cleanup()
    localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_LAYOUT, favourites: ['fact'] }))
    show()
    expect(document.querySelector('.dash-favourites-grid [data-favourite="fact"]')).toBeTruthy()
    expect(count()).toBe(n)
  })

  it('no More row and no Challenges, My stats or Fun & memories heading, Arrange included', () => {
    show()
    const gone = ['Challenges', 'My stats', 'Fun & memories']
    for (const h of headings()) expect(gone).not.toContain(h)
    expect(screen.queryByRole('button', { name: /^More/ })).toBeNull()
    arrange()
    expect(headings()).toEqual(expect.arrayContaining(['★ Favourites', 'Today', 'Fun & extras']))
    for (const h of headings()) expect(gone).not.toContain(h)
  })
})

describe('Arrange', () => {
  it('both sections open, their pills disabled; Shift+↓ moves a block into Fun & extras and it stays after a reload', () => {
    show()
    arrange()
    const today = screen.getByRole('button', { name: 'Today' })
    const fun = screen.getByRole('button', { name: 'Fun & extras' })
    expect(today.hasAttribute('disabled')).toBe(true)
    expect(fun.hasAttribute('disabled')).toBe(true)
    expect(sectionOf('fact')).toBe('fun')
    fireEvent.keyDown(screen.getByRole('button', { name: /^Move Night: drag it/ }), { key: 'ArrowDown', shiftKey: true })
    expect(sectionOf('night')).toBe('fun')
    fireEvent.keyDown(screen.getByRole('button', { name: /^Move Fact of the day: drag it/ }), { key: 'ArrowUp', shiftKey: true })
    expect(sectionOf('fact')).toBe('today')
    cleanup()
    show()
    expect(sectionOf('fact')).toBe('today')
    fireEvent.click(pill())
    expect(sectionOf('night')).toBe('fun')
  })

  it('an empty section stays a place to drop into', () => {
    localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_LAYOUT, sections: { ...DEFAULT_LAYOUT.sections, fun: [[], []] }, hidden: DEFAULT_LAYOUT.sections.fun.flat() }))
    show()
    arrange()
    expect(document.querySelector('[data-section="fun"]')).toBeTruthy()
  })
})

describe('an old stored layout', () => {
  it('untouched: the new default, Fun & extras folded', () => {
    localStorage.setItem(KEY, oldLayout(OLD_DEFAULT))
    show()
    expect(pill().getAttribute('aria-expanded')).toBe('false')
    expect(sectionOf('night')).toBe('today')
    arrange()
    expect(sectionOf('village')).toBe('fun')
  })

  it('arranged: her order kept, the fun blocks in Fun & extras folded once; favourites and hidden unchanged; a fun block moved into Today stays', () => {
    const hers = [
      ['fact', 'readingtoday', 'village', 'upnext', 'night', 'yourweek', 'challenge', 'onthisday', 'todaysgames'],
      ['waiting', 'pile', 'treehouse', 'monthgoal', 'celebration', 'podcasts'],
    ]
    localStorage.setItem(KEY, oldLayout(hers, { hidden: ['advent', 'lent'], favourites: ['village', 'night'], folded: ['stats'] }))
    show()
    expect(pill().getAttribute('aria-expanded')).toBe('false')
    // favourites on top, the fun one too while folded
    expect([...document.querySelectorAll('.dash-favourites-grid [data-favourite]')].map((el) => el.getAttribute('data-favourite'))).toEqual(['village', 'night'])
    arrange()
    expect(screen.getByRole('button', { name: 'Show Advent calendar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Show Lent out' })).toBeTruthy()
    const order = (s: string) => [...document.querySelectorAll(`[data-section="${s}"] .dash-column`)].map((col) => [...col.querySelectorAll('[data-block]')].map((el) => el.getAttribute('data-block')))
    expect(order('today')).toEqual([
      ['readingtoday', 'upnext', 'night', 'yourweek', 'challenge', 'todaysgames'],
      ['waiting', 'pile', 'monthgoal'],
    ])
    expect(order('fun')).toEqual([
      // bingo and A–Z joined on 28 December (T-0275)
      ['fact', 'village', 'onthisday', 'bingo'],
      ['treehouse', 'celebration', 'alphabet', 'podcasts'],
    ])
    fireEvent.keyDown(screen.getByRole('button', { name: /^Move Fact of the day: drag it/ }), { key: 'ArrowUp', shiftKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    fireEvent.click(pill())
    cleanup()
    show()
    expect(sectionOf('fact')).toBe('today')
    expect(pill().getAttribute('aria-expanded')).toBe('true')
    expect(saved().favourites).toEqual(['village', 'night'])
    expect(saved().hidden).toEqual(['advent', 'lent'])
  })
})
