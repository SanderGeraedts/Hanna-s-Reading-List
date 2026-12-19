import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import type { OwnChallenge } from '#/lib/ownChallenges'

/** The Darts tab and the dashboard line (T-0150 Design §2, §3, §5, §6). */

const server: { list: OwnChallenge[]; saves: OwnChallenge[][] } = { list: [], saves: [] }
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => structuredClone(server.list),
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    server.saves.push(data.challenges)
    server.list = structuredClone(data.challenges)
    return true
  },
}))
const { DartsPage, forgetDartsTab } = await import('./DartsPage')
const { DartsLine } = await import('./DartsLine')
const { useDarts } = await import('./useDarts')

const TODAY = '2026-11-29'
const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'reading',
  addedAt: 0, pileFrom: '2026-12-01',
  pages: 400,
  ...over,
})
const BOOKS = [book('a', { readingLog: { '2026-11-20': 0.1 } }), book('w', { status: 'want' })]

beforeEach(() => {
  // each test opens Darts afresh: no tab remembered, no player page in the history
  forgetDartsTab()
  window.history.replaceState(null, '')
  localStorage.clear()
  server.list = []
  server.saves = []
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('kick-off', () => {
  it('goes through four steps (part 3 adds the darts calendar), saves nothing before Game on!, then the walk-on and the match', async () => {
    render(<DartsPage books={BOOKS} accountId={null} today={TODAY} start="more" />)
    expect(screen.getByText('Step 1 of 4')).toBeTruthy()
    expect(screen.getByText('Your name on the board')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nickname'), { target: { value: 'The Reading Queen' } })
    fireEvent.click(screen.getByText('Next'))
    expect(screen.getByText('Your darts')).toBeTruthy()
    expect(screen.getByRole('radio', { name: /Pastel rainbow/ }).getAttribute('aria-checked')).toBe('true')
    fireEvent.click(screen.getByText('Next'))
    expect(screen.getByText('Meet your opponent')).toBeTruthy()
    expect(screen.getByRole('img', { name: /round glasses and a darts shirt/ })).toBeTruthy()
    expect((screen.getByLabelText("Opponent's name") as HTMLInputElement).value).toBe('The Bookworm')
    fireEvent.click(screen.getByText('Next'))
    expect(screen.getByText('Your darts calendar')).toBeTruthy()
    expect(screen.queryByText('Next')).toBeNull()
    expect(localStorage.length).toBe(0)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByText('Game on! 🎯'))
    // the walk-on for leg 1, then the match
    const walk = await screen.findByRole('status', { name: /Leg 1\. The Reading Queen versus The Bookworm/ })
    expect(walk.textContent).toContain('The Reading Queen to throw first. Game on!')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('status', { name: /Leg 1\./ })).toBeNull()
    expect(screen.getByRole('table', { name: 'Scoreboard, match 1, set 1, leg 1' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a 30-character nickname is kept to 30', () => {
    render(<DartsPage books={BOOKS} accountId={null} today={TODAY} start="more" />)
    fireEvent.change(screen.getByLabelText('Nickname'), { target: { value: 'x'.repeat(40) } })
    expect((screen.getByLabelText('Nickname') as HTMLInputElement).value).toHaveLength(30)
    expect(screen.getByText('30/30')).toBeTruthy()
  })
})

describe('the match page', () => {
  const kicked = () => {
    const extras = { id: 'extras', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', darts: { n: 'Queen', k: TODAY } } as OwnChallenge
    localStorage.setItem('hannas-reading-list:own-challenges:local', JSON.stringify([extras]))
  }

  it('shows the cards in order, and the walk-on goes by itself after 4 s and only once per leg', () => {
    kicked()
    vi.useFakeTimers()
    const first = render(<DartsPage books={BOOKS} accountId={null} today={TODAY} start="more" />)
    expect(screen.getByRole('status', { name: /Leg 1\. Queen versus The Bookworm/ })).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(screen.queryByRole('status', { name: /Leg 1\./ })).toBeNull()
    // the cards of ⋯ More (the old Bookworm page), under the Tonight card and the tab row (T-0245)
    const titles = within(screen.getByRole('tabpanel', { name: /More/ })).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    // part 2 (T-0151) fills the board slot, part 3 (T-0152) the tournaments slot
    expect(titles).toEqual([
      'Scoreboard',
      'This match',
      'Lucky dart',
      'Stats',
      'Trophies',
      `Dartboard ${new Date().getFullYear()}`,
      'Around the clock',
      'Checkout of the day',
      'This week',
      'Order of Merit',
      // the season-long Players Championship (Hanna, 29 November)
      `Players Championship ${TODAY.slice(0, 4)}`,
      // her darts career across every season (Hanna, 29 November)
      'Career',
      `Book ranking ${TODAY.slice(0, 4)}`,
      'Settings',
    ])
    // the Dartboard card spans both columns; Around the clock and the Checkout of the day sit side by side under it (review fix 2)
    const board = document.getElementById('dartboard')!
    expect(board.classList.contains('darts-wide')).toBe(true)
    expect(board.parentElement!.classList.contains('darts-cards')).toBe(true)
    expect(document.querySelector('.dart-clock-card')!.parentElement).toBe(board.parentElement)
    expect(screen.getByText('Leg 1 · playing · day 1')).toBeTruthy()
    // the trophy shelf is the Trophies album on the 📚 Albums page now (Hanna, 5 Dec 2026)
    expect(screen.getByRole('button', { name: /🏆 Trophies · 0 won.*in your albums/ })).toBeTruthy()
    expect(screen.getByText('Book w')).toBeTruthy()
    const banter = document.querySelector('.darts-banter')!.textContent
    first.unmount()
    render(<DartsPage books={BOOKS} accountId={null} today={TODAY} start="more" />)
    expect(screen.queryByRole('status', { name: /Leg 1\./ })).toBeNull()
    expect(document.querySelector('.darts-banter')!.textContent).toBe(banter)
  })

  it('the Stats card has the best darts night, checkout %, average per month and a folded match history (T-0200)', () => {
    kicked()
    render(<DartsPage books={BOOKS} accountId={null} today={TODAY} start="more" />)
    const stats = document.getElementById('darts-stats-title')!.parentElement!
    expect(stats.textContent).toContain('Best darts night')
    expect(stats.textContent).toContain('Checkout %')
    expect(stats.textContent).toContain('Average per month')
    expect(stats.querySelector('.darts-month-bar')).toBeTruthy()
    const history = stats.querySelector('details.darts-history') as HTMLDetailsElement
    expect(history.open).toBe(false)
    expect(history.textContent).toContain('No match finished yet.')
  })

  it('the darts line reads "🎯 501 left · The Bookworm 501" and, before kick-off, "🎯 Darts: walk on!"', () => {
    const Line = ({ onOpen }: { onOpen: () => void }) => <DartsLine state={useDarts(null, BOOKS, TODAY)} onOpen={onOpen} />
    const open = vi.fn()
    const before = render(<Line onOpen={open} />)
    expect(screen.getByRole('button').textContent).toMatch(/^🎯 Darts: walk on! · Checkout (\d+|✓)$/)
    before.unmount()
    kicked()
    // a new match's first day: the line asks easy, normal or hard first (T-0207)
    const ask = render(<Line onOpen={open} />)
    expect(screen.getByRole('button').textContent).toBe('🎯 New match! Easy, normal or hard?')
    ask.unmount()
    localStorage.setItem('hannas-reading-list:darts-levels:local', JSON.stringify({ a: 1, s: 1, x: 'n' }))
    render(<Line onOpen={open} />)
    const line = screen.getByRole('button', { name: /^Darts: 501 left, The Bookworm/ })
    // no Shanghai any more (Hanna, 29 November)
    expect(line.textContent).toMatch(/^🎯 501 left · The Bookworm \d+ · Checkout (\d+|✓)$/)
    fireEvent.click(line)
    expect(open).toHaveBeenCalled()
  })
})
