import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { demoPredict } from '#/lib/darts/predictDemo'
import { albumOf, seasonCards } from '#/lib/darts/cards'
import { PREDICT_KEY } from './predict/usePredict'
import { DEMO_BACKUP_KEY, forgetDemoCards } from './useCards'

vi.mock('#/server/games', () => ({ loadPredict: vi.fn(), savePredict: vi.fn(), loadRoom: vi.fn(), saveRoom: vi.fn() }))
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => [],
  saveChallenges: async () => true,
}))
vi.setConfig({ testTimeout: 20_000 })
const { CardsTab } = await import('./CardsTab')
const { DartsPage, forgetDartsTab } = await import('./DartsPage')

/** 🃏 Darts › Cards (T-0261 Done when): the pack card by card, the album, a swap, the demo never saved. */

const TODAY = '2026-12-24'
const CARDS_KEY = 'hannas-reading-list:cards:guest'
const demo = demoPredict(TODAY)
const total = seasonCards(demo, '2026/27').length

beforeEach(() => {
  forgetDartsTab()
  forgetDemoCards()
  localStorage.clear()
  localStorage.setItem(PREDICT_KEY, JSON.stringify(demo))
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T08:00:00Z`))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const tab = () => render(<CardsTab accountId={null} today={TODAY} />)
const saved = () => JSON.parse(localStorage.getItem(CARDS_KEY) ?? 'null')

describe('the 🃏 Cards tab (T-0261)', () => {
  it('the tab row shows a badge while cards wait', () => {
    render(<DartsPage books={[]} accountId={null} today={TODAY} start="season" />)
    expect(screen.getByRole('tab', { name: `Cards, ${total} new cards to open` })).toBeTruthy()
  })

  it('opens the pack card by card; each flip is saved, so leaving half-way keeps the rest in the pack', () => {
    const view = tab()
    expect(screen.getByText(`New pack · ${total} cards`)).toBeTruthy()
    expect(screen.getByText('0 of 32 spots')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open the pack' }))
    expect(screen.getByText(`Card 1 of ${total}`)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Flip' }))
    // the first card: Luke Littler, banked from a closed bracket of this season, into spot 1
    expect(screen.getByText('New · spot #1')).toBeTruthy()
    expect(saved().s['2026/27'].n).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Next card' }))
    fireEvent.click(screen.getByRole('button', { name: 'Flip' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next card' }))
    fireEvent.click(screen.getByRole('button', { name: 'Flip' }))
    // Littler again: a double
    expect(screen.getByText('Double · to the swap pile')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.getAllByText(`${total - 3} cards still in the pack.`).length).toBeGreaterThan(0)
    view.unmount()
    tab()
    expect(screen.getByText(`New pack · ${total - 3} cards`)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Spot 1: Luke Littler, England, earned 3 times' })).toBeTruthy()
  })

  it('flip them all, then 3 doubles swap for a chosen missing top-32 card', () => {
    tab()
    fireEvent.click(screen.getByRole('button', { name: 'Open the pack' }))
    fireEvent.click(screen.getByRole('button', { name: 'Flip them all' }))
    expect(screen.getByText('All in your album.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    const before = albumOf(demo, '2026/27', { n: total, w: [] })
    expect(screen.getByText(`Swap pile: ${before.doubles} doubles`)).toBeTruthy()
    // the album: 4 pages of 8 numbered spots, and the extra pages
    expect(screen.getAllByRole('list', { name: /^Top 32, page/ })).toHaveLength(4)
    expect(screen.getByRole('list', { name: 'Extra page 1' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Swap 3 for a missing card' }))
    const dialog = screen.getByRole('dialog', { name: 'Pick a missing card' })
    const missing = before.spots.filter((s) => !s.card)
    fireEvent.click(within(dialog).getByRole('radio', { name: `#${missing[1].seed} ${missing[1].name} · ${missing[1].country ? within(dialog).getAllByRole('radio')[1].parentElement!.textContent!.split(' · ')[1] : ''}` }))
    fireEvent.click(within(dialog).getByRole('button', { name: `Swap 3 doubles for ${missing[1].name}` }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getAllByText(`${missing[1].name} is in spot #${missing[1].seed}.`).length).toBeGreaterThan(0)
    expect(saved().s['2026/27'].w).toEqual([missing[1].name])
    expect(screen.getByRole('button', { name: new RegExp(`^Spot ${missing[1].seed}: ${missing[1].name}, .*swapped in$`) })).toBeTruthy()
  })

  it('demo cards live in memory only: nothing is saved on the device', () => {
    localStorage.setItem(DEMO_BACKUP_KEY, '')
    tab()
    expect(screen.getByText('Demo cards: nothing is saved.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open the pack' }))
    fireEvent.click(screen.getByRole('button', { name: 'Flip' }))
    expect(screen.getByText('New · spot #1')).toBeTruthy()
    expect(localStorage.getItem(CARDS_KEY)).toBeNull()
    // the demo off: her own cards again, unchanged
    act(() => localStorage.removeItem(DEMO_BACKUP_KEY))
    cleanup()
    tab()
    expect(screen.getByText(`New pack · ${total} cards`)).toBeTruthy()
  })
})
