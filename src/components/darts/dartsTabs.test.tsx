import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { EMPTY_PREDICT, matchAt, setPeople } from '#/lib/darts/predict'
import type { Bracket, KeptBracket } from '#/lib/darts/predict'
import { demoUkOpen } from '#/lib/darts/roundsDemo'
import { addDaysIso } from '#/lib/darts/ical'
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
const { DartsPage, requestDartsMore, forgetDartsTab } = await import('./DartsPage')

/** T-0245: Darts opens on the Tonight card, then the tabs Bracket / Season / Players / More. */

// a morning in the Netherlands: today's picks are still open (they close at 11:59 / 17:59)
const TODAY = '2027-03-01'
const keep = (open: Bracket[], kept: KeptBracket[] = []) => localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...EMPTY_PREDICT, at: 1, open, kept }))
const uk = () => setPeople(demoUkOpen(TODAY).open[0], ['Claude', 'Mum'])
const page = (over: Partial<Parameters<typeof DartsPage>[0]> = {}) => render(<DartsPage books={[]} accountId={null} today={TODAY} {...over} />)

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

describe('the tabs (T-0245)', () => {
  it('Tonight on top, then a tab row "Darts" of five (🃏 Cards, T-0261); no bracket on: Season first; the keyboard moves between tabs', () => {
    page()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings[0]).toBe('🎯 Tonight · Mon 1 Mar')
    expect(screen.getByText('No darts on the calendar yet.')).toBeTruthy()
    const row = screen.getByRole('tablist', { name: 'Darts' })
    const tabs = within(row).getAllByRole('tab')
    expect(tabs.map((t) => t.textContent)).toEqual(['🔮Bracket', '📊Season', '👤Players', '🃏Cards', '⋯More'])
    expect(screen.queryByRole('tab', { name: /The Bookworm/ })).toBeNull()
    expect(screen.getByRole('tab', { name: 'Season' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tabpanel', { name: 'Season' })).toBeTruthy()
    expect(screen.getByText("No brackets in 2027 yet. When a tournament's bracket starts, your picks and Claude's add up here.")).toBeTruthy()
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'Players' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('heading', { name: 'Top 32' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Everyone in your brackets' })).toBeTruthy()
    fireEvent.keyDown(row, { key: 'End' })
    expect(screen.getByRole('tab', { name: 'More' }).getAttribute('aria-selected')).toBe('true')
    // before her first Bookworm game: the kick-off
    expect(screen.getByText('Step 1 of 4')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy()
    fireEvent.keyDown(row, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'Bracket' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('No bracket is on right now.')).toBeTruthy()
    fireEvent.keyDown(row, { key: 'ArrowLeft' })
    fireEvent.keyDown(row, { key: 'Home' })
    expect(screen.getByRole('tab', { name: 'Bracket' }).getAttribute('aria-selected')).toBe('true')
    // only the chosen tab is in the Tab order
    expect(within(row).getAllByRole('tab').map((t) => t.tabIndex)).toEqual([0, -1, -1, -1, -1])
  })

  it('a link to the old Bookworm page opens More', () => {
    requestDartsMore()
    page()
    expect(screen.getByRole('tab', { name: 'More' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('Step 1 of 4')).toBeTruthy()
  })

  it('a bracket on: Bracket first, the red dot on its tab; Season and Players filled from the brackets', () => {
    keep([uk()])
    page({ renderBracket: () => <p>the bracket page</p>, due: 3 })
    expect(screen.getByRole('tab', { name: /^Bracket/ }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tab', { name: /^Bracket ?: something to fill in$/ })).toBeTruthy()
    expect(screen.getByText('the bracket page')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Season' }))
    expect(screen.getByRole('heading', { name: 'Hanna v Claude' })).toBeTruthy()
    const every = screen.getByRole('table', { name: 'Every bracket' }) as HTMLTableElement
    expect(every.querySelector('tbody th')?.textContent).toBe('UK Open · from 28 Feb (on)')
    expect(screen.getByRole('heading', { name: 'Right per round' })).toBeTruthy()
    expect(screen.getByText('Early rounds')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Players' }))
    // the first 40, then all of them (T-0246)
    expect(within(screen.getByRole('list', { name: 'Everyone in your brackets, A to Z' })).getAllByRole('listitem')).toHaveLength(40)
    fireEvent.click(screen.getByRole('button', { name: /^Show all \d+$/ }))
    expect(within(screen.getByRole('list', { name: 'Everyone in your brackets, A to Z' })).getAllByRole('listitem').length).toBeGreaterThan(40)
  })
})

describe('Tonight (T-0245)', () => {
  it("today's games of the UK Open: open ones to pick, played ones folded away; a tap picks for her", () => {
    keep([uk()])
    page({ start: 'season' })
    const card = screen.getByRole('region', { name: /Tonight/ })
    expect(within(card).getAllByRole('heading', { level: 3 })[0].textContent).toBe('UK Open · Round 3 & Round 4 · last 64')
    // round 3 (32) and 12 of round 4's 16 played; 4 open
    expect(within(card).getByText('44 played today')).toBeTruthy()
    const open = card.querySelectorAll(':scope > .tonight-group .tonight-game')
    expect(open).toHaveLength(4)
    expect(within(card).queryByRole('button', { name: /Show all/ })).toBeNull()
    const b = readPredict().open[0]
    const m = matchAt(b, 3, 12)
    const first = open[0].querySelector('button') as HTMLButtonElement
    expect(first.disabled).toBe(false)
    fireEvent.click(first)
    const picked = readPredict().open[0].picks[0][m]
    expect(picked).toBeGreaterThanOrEqual(0)
    expect(first.getAttribute('aria-pressed')).toBe('true')
    // the others' picks as initials, Claude's as "C"
    expect(card.querySelectorAll('.tonight-others [aria-label="Claude\'s pick"]').length).toBeGreaterThan(0)
    expect(within(card).getByRole('link', { name: "📺 Tonight's matches" })).toBeTruthy()
  })

  it('more than 8 open games: the first 8, then "Show all N games"; yesterday\'s winners to enter open 🏁 Results', () => {
    keep([uk()])
    const renderBracket = vi.fn(({ mode }: { mode?: string }) => <p>{`bracket in ${mode ?? 'picks'}`}</p>)
    const tomorrow = addDaysIso(TODAY, 1)
    vi.setSystemTime(new Date(`${tomorrow}T08:00:00Z`))
    page({ today: tomorrow, start: 'season', renderBracket })
    const card = screen.getByRole('region', { name: /Tonight/ })
    expect(card.querySelectorAll(':scope > .tonight-group .tonight-game')).toHaveLength(8)
    fireEvent.click(within(card).getByRole('button', { name: 'Show all 16 games' }))
    expect(card.querySelectorAll(':scope > .tonight-group .tonight-game')).toHaveLength(16)
    expect(within(card).getByRole('button', { name: 'Show fewer' })).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: '4 winners from yesterday to enter › Results' }))
    expect(screen.getByRole('tab', { name: 'Bracket' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('bracket in results')).toBeTruthy()
  })

  it('a day without games names the next match day', () => {
    keep([uk()])
    const later = addDaysIso(TODAY, 5)
    act(() => vi.setSystemTime(new Date(`${later}T08:00:00Z`)))
    page({ today: later, start: 'season' })
    // round 4's last games were tomorrow (now past); the last 32 isn't drawn yet
    expect(screen.getByText(/^Next: UK Open, Last 32, once its draw is in\. Type it on/)).toBeTruthy()
  })
})
