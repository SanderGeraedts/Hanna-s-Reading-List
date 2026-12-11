import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { EMPTY_PREDICT, bracketOn, newBracket, setName } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { BracketPage } from './BracketPage'
import { PREDICT_KEY, readPredict } from './usePredict'
import { bracketText } from './BracketLine'
import { fillOfficialDraw } from '#/lib/darts/worldsDraw'

vi.mock('#/server/games', () => ({ loadPredict: vi.fn(), savePredict: vi.fn() }))

/** The 🔮 page as she meets it: the setup first, then picks, a winner and an undo. Made-up names. */

const TODAY = '2026-12-06'
const keep = (open: Bracket[]) => localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...EMPTY_PREDICT, at: 1, open }))
const hand = () => newBracket('m', '2026-12-08', { hand: true, size: 8 })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('the bracket page', () => {
  it('is the setup until the draw is in', () => {
    keep([hand()])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    expect(screen.getByRole('heading', { name: 'How big is the draw?' })).toBeTruthy()
    const ready = screen.getByRole('button', { name: 'Ready: to the picks' }) as HTMLButtonElement
    expect(ready.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Player 1'), { target: { value: 'Anna Arrow' } })
    fireEvent.blur(screen.getByLabelText('Player 1'))
    fireEvent.change(screen.getByLabelText('Player 2'), { target: { value: 'Bea Bull' } })
    fireEvent.blur(screen.getByLabelText('Player 2'))
    expect(readPredict().open[0].names.slice(0, 2)).toEqual(['Anna Arrow', 'Bea Bull'])
    fireEvent.click(screen.getByRole('button', { name: 'Ready: to the picks' }))
    expect(readPredict().open[0].go).toBe(1)
    expect(screen.getByRole('heading', { name: 'Score' })).toBeTruthy()
  })

  it('takes a pick, locks it with the real winner, and unlocks it on undo', () => {
    const b = ['Anna Arrow', 'Bea Bull'].reduce((x, n, i) => setName(x, i, n), hand())
    keep([{ ...b, go: 1 }])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    fireEvent.click(screen.getByRole('button', { name: "Anna Arrow: Hanna's pick" }))
    expect(readPredict().open[0].picks[0][0]).toBe(0)
    // the real result on its own page (Hanna, 6 Dec 2026): 🏁 Results, tap the winner, tap again to undo
    expect(screen.queryByRole('button', { name: 'Bea Bull won match 1' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bea Bull won match 1' }))
    expect(readPredict().open[0].res[0]).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Picks' }))
    expect((screen.getByRole('button', { name: "Anna Arrow: Hanna's pick (the result is in)" }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByLabelText("Hanna's pick, wrong")).toBeTruthy()
    expect(screen.getByText('0 of 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bea Bull won match 1: undo' }))
    expect(readPredict().open[0].res[0]).toBe(-1)
    fireEvent.click(screen.getByRole('button', { name: 'Picks' }))
    expect((screen.getByRole('button', { name: "Anna Arrow: Hanna's pick" }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('shows the official order of play under each Worlds match (Hanna, 11 Dec 2026, T-0194)', () => {
    const today = '2026-12-10'
    const worlds = fillOfficialDraw({ ...EMPTY_PREDICT }, newBracket('w', '2026-12-11', { hand: true, size: 128 })).bracket
    keep([{ ...worlds, go: 1 }])
    render(<BracketPage window={bracketOn(readPredict(), [], today)!} nick="Hanna" today={today} />)
    const lines = [...document.querySelectorAll('.bracket-match-time')].map((x) => x.textContent)
    expect(lines.length).toBeGreaterThan(0)
    expect(lines.every((l) => /^(Afternoon|Evening) · match [1-4] of 4 · from \d\d:\d\d$/.test(l ?? ''))).toBe(true)
  })
})

describe('the dashboard line', () => {
  it('asks for the draw before it is in, then counts picks and the lead', () => {
    const w = bracketOn({ ...EMPTY_PREDICT, open: [hand()] }, [], TODAY)!
    expect(bracketText(w, undefined, 'Hanna', TODAY)).toBe('🔮 World Matchplay: starts in 2 days · fill in the draw')
    let b: Bracket = { ...['A', 'B', 'C', 'D'].reduce((x, n, i) => setName(x, i, n), hand()), go: 1, people: ['Sander'], picks: [Array(7).fill(-1), [0, ...Array(6).fill(-1)]] }
    expect(bracketText(w, b, 'Hanna', TODAY)).toBe('🔮 World Matchplay: 2 picks to fill in')
    b = { ...b, res: [0, ...Array(6).fill(-1)] }
    expect(bracketText(w, b, 'Hanna', TODAY)).toBe('🔮 World Matchplay: 1 pick to fill in · Sander leads 1–0')
  })
})
