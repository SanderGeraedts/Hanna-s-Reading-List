import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { BLOCK_USE_KEY } from '#/lib/blockFold'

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
 * Fewer blocks (Hanna, 3 Dec 2026): (a) an eye button per block in Arrange, with the hidden ones
 * listed at the bottom with Show; (b) daily blocks untapped for 14 days fold into Fun & extras
 * (T-0272: the More row is gone).
 */

const TODAY = '2026-12-20'
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const show = () => render(<Dashboard books={[]} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
const block = (id: string) => document.querySelector<HTMLElement>(`.dashboard-grid [data-block="${id}"]`)
const saved = () => JSON.parse(localStorage.getItem(BLOCK_USE_KEY) ?? '{}')

describe('hide in Arrange', () => {
  it('the eye button hides a block; it is listed at the bottom under Hidden with Show to bring it back', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Arrange' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hide Fact of the day' }))
    expect(block('fact')).toBeNull()
    const list = document.querySelector<HTMLElement>('.dash-hidden')!
    expect(list).toBeTruthy()
    // at the bottom: after the last section
    expect(list.previousElementSibling?.classList.contains('dash-section')).toBe(true)
    expect(within(list).getByText('Hidden:')).toBeTruthy()
    fireEvent.click(within(list).getByRole('button', { name: 'Show Fact of the day' }))
    // back in its own section, Fun & extras (T-0272)
    expect(block('fact')?.closest('[data-section]')?.getAttribute('data-section')).toBe('fun')
    expect(document.querySelector('.dash-hidden')).toBeNull()
  })
})

describe('folds away by itself after 14 days untapped', () => {
  const sectionOf = (id: string) => block(id)?.closest('[data-section]')?.getAttribute('data-section')
  const fun = () => screen.getByRole('button', { name: /^Fun & extras, \d+ blocks?$/ })

  it('nothing folds on the first day', () => {
    show()
    expect(sectionOf('challenge')).toBe('today')
    expect(saved().challenge).toEqual({ from: TODAY, seen: TODAY })
  })

  it('a daily block untapped for 14 days shows inside Fun & extras, counted; Waiting for you never folds; no More row', () => {
    const old = { from: '2026-12-06', seen: '2026-12-19' }
    show()
    const before = Number(fun().textContent!.match(/\((\d+)\)/)![1])
    cleanup()
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ challenge: old, waiting: old }))
    show()
    expect(block('challenge')).toBeNull()
    expect(fun().textContent).toContain(`(${before + 1})`)
    fireEvent.click(fun())
    expect(sectionOf('challenge')).toBe('fun')
    // shown whole, after the fun blocks
    expect(document.querySelector('.dash-more')).toBeNull()
    expect(screen.queryByRole('button', { name: /^More/ })).toBeNull()
    // Waiting for you stays in the list of what can fold, but never does
    expect(saved().waiting.from).toBe('2026-12-06')
  })

  it('tapping it there starts its two weeks again, without moving it; on the next open it is back on top', () => {
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ challenge: { from: '2026-12-01', seen: '2026-12-19' } }))
    show()
    fireEvent.click(fun())
    act(() => fireEvent.click(block('challenge')!))
    expect(saved().challenge).toEqual({ from: TODAY, seen: TODAY })
    // never while she is looking at it
    expect(sectionOf('challenge')).toBe('fun')
    cleanup()
    show()
    expect(sectionOf('challenge')).toBe('today')
  })

  it('a fun block never folds away by the clock', () => {
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ fact: { from: '2026-12-01', seen: '2026-12-19' } }))
    show()
    fireEvent.click(fun())
    expect(sectionOf('fact')).toBe('fun')
    const funBlocks = [...document.querySelectorAll('[data-section="fun"] [data-block]')].map((el) => el.getAttribute('data-block'))
    expect(funBlocks.filter((id) => id === 'fact')).toEqual(['fact'])
  })

  it('in Arrange every block shows in its own section, folded or not', () => {
    localStorage.setItem(BLOCK_USE_KEY, JSON.stringify({ challenge: { from: '2026-12-01', seen: '2026-12-19' } }))
    show()
    expect(block('challenge')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Arrange' }))
    expect(sectionOf('challenge')).toBe('today')
  })
})
