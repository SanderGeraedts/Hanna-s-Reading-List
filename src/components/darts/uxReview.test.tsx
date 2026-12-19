import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { EMPTY_PREDICT, bracketOn, setPeople } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { percent } from '#/lib/darts/bracketSeason'
import { demoUkOpen } from '#/lib/darts/roundsDemo'
import { PREDICT_KEY, readPredict } from './predict/usePredict'

vi.mock('#/server/games', () => ({ loadPredict: vi.fn(), savePredict: vi.fn() }))
// whole bracket pages (a 160-player UK Open, a European Tour draw) render in seconds; more while the full suite runs in parallel
vi.setConfig({ testTimeout: 20_000 })
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => [],
  saveChallenges: async () => true,
}))
const { DartsPage, forgetDartsTab } = await import('./DartsPage')
const { BracketPage } = await import('./predict/BracketPage')

/** The UX review's send-backs of 19 Dec 2026 (T-0245, T-0246). */

const TODAY = '2027-03-01'
const keep = (open: Bracket[]) => localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...EMPTY_PREDICT, at: 1, open, kept: [] }))
const uk = (people = ['Claude', 'Mum']) => setPeople(demoUkOpen(TODAY).open[0], people)
const bracketPage = () => <BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />

beforeEach(() => {
  // each test opens Darts afresh: no tab remembered, no player page in the history
  forgetDartsTab()
  window.history.replaceState(null, '')
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T08:00:00Z`))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('T-0245 review', () => {
  it('the bracket page inside Darts has no scroller of its own, so Tonight and the tabs stay above it; on its own it keeps one', () => {
    keep([uk()])
    const { container, unmount } = render(<DartsPage books={[]} accountId={null} today={TODAY} renderBracket={bracketPage} />)
    expect(screen.getByRole('heading', { level: 1, name: /UK Open/ })).toBeTruthy()
    expect(container.querySelectorAll('.dashboard')).toHaveLength(1)
    const tabpanel = screen.getByRole('tabpanel')
    expect(tabpanel.querySelector('.dashboard')).toBeNull()
    expect(tabpanel.querySelector('.darts-embedded .bracket-page')).toBeTruthy()
    unmount()
    const alone = render(bracketPage())
    expect(alone.container.querySelector('.dashboard > .bracket-page, .dashboard .bracket-page')).toBeTruthy()
  })

  it('Season without Claude: "—" on his side, a line saying so, no lead and no Brackets won', () => {
    keep([uk(['Mum'])])
    render(<DartsPage books={[]} accountId={null} today={TODAY} start="season" />)
    const vs = screen.getByRole('region', { name: 'Hanna v Claude' })
    expect(within(vs).getByText('—')).toBeTruthy()
    expect(within(vs).getByText("Claude hasn't played a bracket in 2027 yet.")).toBeTruthy()
    expect(within(vs).queryByText(/leads by|^Level$/)).toBeNull()
    expect(within(vs).queryByText(/Brackets won/)).toBeNull()
    expect(within(vs).queryByText(/of 0/)).toBeNull()
  })

  it('nothing to count reads "—", never "0%"', () => {
    expect(percent({ ok: 0, of: 0 })).toBe('—')
    expect(percent({ ok: 3, of: 4 })).toBe('75%')
  })
})

describe('T-0246 review', () => {
  it("opening a player scrolls the Darts page's scroller to the page; Back puts that scroller back where it was", () => {
    keep([uk()])
    const { container } = render(<DartsPage books={[]} accountId={null} today={TODAY} start="players" />)
    const box = container.querySelector('.dashboard') as HTMLDivElement
    box.scrollTop = 500
    const rect = (top: number) => () => ({ top, bottom: top, left: 0, right: 0, width: 0, height: 0, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
    box.getBoundingClientRect = rect(0)
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return rect(this.classList.contains('player-page') ? 340 : 0)()
    })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a player' }), { target: { value: 'littler' } })
    fireEvent.click(within(screen.getByRole('list', { name: 'Everyone in your brackets, A to Z' })).getByRole('button', { name: 'Luke Littler' }))
    // 500 scrolled + the page 340 px down the scroller
    expect(box.scrollTop).toBe(840)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '← Back' }))
    })
    expect(box.scrollTop).toBe(500)
    spy.mockRestore()
  })
})
