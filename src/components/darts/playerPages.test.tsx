import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { EMPTY_PREDICT, setPeople } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { demoUkOpen } from '#/lib/darts/roundsDemo'
import { PREDICT_KEY, readPredict } from './predict/usePredict'
import { everyone } from '#/lib/darts/playerSums'
import { playerEntry } from '#/lib/darts/playerHistory'
import { TOP32 } from '#/lib/darts/top32'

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

/** T-0246: player pages from the Players tab and the 👤 buttons; Back returns to the tab and the name. */

const TODAY = '2027-03-01'
const keep = (open: Bracket[]) => localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...EMPTY_PREDICT, at: 1, open, kept: [] }))
const uk = () => setPeople(demoUkOpen(TODAY).open[0], ['Claude', 'Mum'])
const page = () => render(<DartsPage books={[]} accountId={null} today={TODAY} start="players" />)

beforeEach(() => {
  localStorage.clear()
  forgetDartsTab()
  window.history.replaceState(null, '')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T08:00:00Z`))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('player pages (T-0246)', () => {
  it('Players: "Find a player" filters by any part of the name, capitals ignored; nothing found says so', () => {
    keep([uk()])
    page()
    const find = screen.getByRole('searchbox', { name: 'Find a player' })
    fireEvent.change(find, { target: { value: 'LITTL' } })
    const list = screen.getByRole('list', { name: 'Everyone in your brackets, A to Z' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(within(list).getByRole('button', { name: 'Luke Littler' })).toBeTruthy()
    expect(within(list).getByText(/^1 tournament/)).toBeTruthy()
    fireEvent.change(find, { target: { value: 'Smitt' } })
    expect(screen.getByText('No player called "Smitt" in your brackets.')).toBeTruthy()
  })

  it('a name opens the page in place of the tabs; Back returns to the same tab with the focus on the name', () => {
    keep([uk()])
    page()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a player' }), { target: { value: 'littler' } })
    const name = within(screen.getByRole('list', { name: 'Everyone in your brackets, A to Z' })).getByRole('button', { name: 'Luke Littler' })
    fireEvent.click(name)
    const h = screen.getByRole('heading', { level: 2, name: /Luke Littler$/ })
    expect(document.activeElement).toBe(h)
    expect(screen.queryByRole('tablist', { name: 'Darts' })).toBeNull()
    expect(screen.getByText(/^No\. \d+ in the Order of Merit$/)).toBeTruthy()
    for (const t of ['Form', 'Your picks for Littler', 'In your brackets', 'Matches']) expect(screen.getByRole('heading', { level: 3, name: t })).toBeTruthy()
    // no stats typed in the demo: the empty text names the player
    expect(screen.getByText('No match stats for Littler yet. They come with the results (from the last 32 on in the UK Open and the Grand Slam).')).toBeTruthy()
    expect(screen.getByText('Stats from the brackets still on; past brackets keep only who won.')).toBeTruthy()
    expect(screen.getByText(/^UK Open 2027 · /)).toBeTruthy()
    // never "him" or "his": women play the Grand Slam too
    expect(document.body.textContent).not.toMatch(/\b(him|his)\b/i)
    fireEvent.click(screen.getByRole('button', { name: '← Back' }))
    expect(screen.getByRole('tab', { name: 'Players' }).getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(name)
  })

  it('the 👤 button on Tonight opens a player; the browser back closes the page', () => {
    keep([uk()])
    page()
    const tonight = screen.getByRole('region', { name: /Tonight/ })
    const buttons = within(tonight).getAllByRole('button', { name: /'s page$/ })
    expect(buttons.length).toBeGreaterThan(0)
    const who = buttons[0].getAttribute('aria-label')!.replace(/'s page$/, '')
    fireEvent.click(buttons[0])
    expect(screen.getByRole('heading', { level: 2, name: new RegExp(who) })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 3, name: 'Matches' })).toBeTruthy()
    // the browser's back: the page's own history entry goes
    window.history.replaceState({}, '')
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(screen.getByRole('tablist', { name: 'Darts' })).toBeTruthy()
  })

  it('without brackets: the empty text', () => {
    page()
    expect(screen.getByText('Players show here once a bracket has its draw.')).toBeTruthy()
  })
})

describe("the tester's points (T-0245, T-0246)", () => {
  it('back on Darts through the browser\'s back onto a player page: the page is open again', () => {
    keep([uk()])
    window.history.replaceState(playerEntry(null, 'Luke Littler'), '')
    render(<DartsPage books={[]} accountId={null} today={TODAY} />)
    expect(screen.getByRole('heading', { level: 2, name: /Luke Littler$/ })).toBeTruthy()
    expect(screen.queryByRole('tablist', { name: 'Darts' })).toBeNull()
  })

  it('back on Darts: the tab it was left on, not Bracket again', () => {
    keep([uk()])
    const first = render(<DartsPage books={[]} accountId={null} today={TODAY} renderBracket={() => <p>the bracket</p>} />)
    expect(screen.getByRole('tab', { name: /^Bracket/ }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(screen.getByRole('tab', { name: 'Players' }))
    first.unmount()
    render(<DartsPage books={[]} accountId={null} today={TODAY} renderBracket={() => <p>the bracket</p>} />)
    expect(screen.getByRole('tab', { name: 'Players' }).getAttribute('aria-selected')).toBe('true')
  })

  it('while searching the Top 32 steps aside, so the results come first', () => {
    keep([uk()])
    page()
    expect(screen.getByRole('heading', { name: 'Top 32' })).toBeTruthy()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a player' }), { target: { value: 'litt' } })
    expect(screen.queryByRole('heading', { name: 'Top 32' })).toBeNull()
  })

  it('a Top 32 player never in her brackets: the flag, the place and "isn\'t in your brackets yet."', () => {
    keep([uk()])
    page()
    const known = new Set(everyone(readPredict()).map((r) => r.key))
    const i = TOP32.players.findIndex(([n]) => !known.has(n.toLowerCase()))
    expect(i).toBeGreaterThanOrEqual(0)
    const name = TOP32.players[i][0]
    fireEvent.click(within(screen.getByRole('list', { name: 'The top 32 of the Order of Merit' })).getByRole('button', { name }))
    expect(screen.getByRole('heading', { level: 2, name: new RegExp(`${name}$`) })).toBeTruthy()
    expect(screen.getByText(`No. ${i + 1} in the Order of Merit`)).toBeTruthy()
    expect(screen.getByText(`${name} isn't in your brackets yet.`)).toBeTruthy()
  })

  it('qualifier placeholders get no 👤 button and no name button', () => {
    keep([uk()])
    page()
    expect(screen.queryAllByRole('button', { name: /^(Qualifier \d+|Q\. \d+)('s page)?$/ })).toHaveLength(0)
  })
})
