import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { EMPTY_PREDICT, bracketOn, matchAt, newBracket } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { demoGrandSlam, demoUkOpen } from '#/lib/darts/roundsDemo'
import { ROUND_NAMES, groupWinner } from '#/lib/darts/rounds'
import { readFileSync } from 'node:fs'
import { BracketPage } from './BracketPage'
import { sideText } from './BracketRounds'
import { PREDICT_KEY, readPredict } from './usePredict'

vi.mock('#/server/games', () => ({ loadPredict: vi.fn(), savePredict: vi.fn() }))
// a whole 160-player UK Open renders in 1-4 s alone, longer while the full suite runs in parallel
vi.setConfig({ testTimeout: 20_000 })

/** T-0217: the UK Open round by round and the Grand Slam's groups, on the 🔮 page. */

const TODAY = '2027-03-01'
const keep = (open: Bracket[]) => localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...EMPTY_PREDICT, at: 1, open }))
const page = () => render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('a UK Open bracket', () => {
  it('the setup has no size to choose: round 1 in pairs, then the players joining in rounds 2, 3 and 4', () => {
    keep([newBracket('u', TODAY, { hand: true })])
    page()
    expect(screen.queryByRole('heading', { name: 'How big is the draw?' })).toBeNull()
    for (const h of ['Round 1', 'Joining in round 2', 'Joining in round 3', 'Joining in round 4: the top 32']) expect(screen.getByRole('heading', { name: h })).toBeTruthy()
    expect(screen.getByLabelText('Player 160')).toBeTruthy()
  })

  it('every round a column in drawn order; round 5 not drawn yet; its draw on 🏁 Results', () => {
    const d = demoUkOpen(TODAY).open[0]
    keep([d])
    page()
    const box = screen.getByRole('group', { name: "The rounds, with Hanna's picks" })
    const columns = box.querySelectorAll('.bracket-tree-round')
    expect([...columns].map((c) => c.querySelector('h4')?.textContent)).toEqual(['Round 1', 'Round 2', 'Round 3', 'Round 4 · last 64', 'Last 32', 'Last 16', 'Quarter-finals', 'Semi-finals', 'Final'])
    expect(columns[4].querySelectorAll('li')).toHaveLength(16)
    expect(within(columns[4] as HTMLElement).getAllByText('Not drawn yet')).toHaveLength(32)
    // no lines between the columns: every column is a "last" one
    expect(box.querySelector('.bracket-tree-round:not(.last)')).toBeNull()
    // the draw of the last 32 on 🏁 Results
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    fireEvent.click(screen.getByRole('button', { name: 'Last 32' }))
    const first = screen.getByLabelText('Last 32 match 1, player 1') as HTMLSelectElement
    const option = [...first.options].find((o) => o.value !== '-1' && o.textContent !== 'Bye')!
    fireEvent.change(first, { target: { value: option.value } })
    expect(readPredict().open[0].rd![4][0]).toBe(Number(option.value))
  })
})

describe('a Grand Slam bracket', () => {
  it('the groups: game picks, the group winner, a 1-1-1 tie set by hand on 🏁 Results; the knockout as columns', () => {
    keep([demoGrandSlam(TODAY).open[0]])
    page()
    expect(screen.getByRole('heading', { name: 'The groups' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'The knockout' })).toBeTruthy()
    expect(screen.getAllByText(/^Group A · game 1/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    const groups = screen.getByRole('region', { name: 'The groups' })
    expect(within(groups).getByText('1-1-1: tap who won the group.')).toBeTruthy()
    const b = readPredict().open[0]
    fireEvent.click(within(groups).getByRole('button', { name: `${b.names[9]} won Group D` }))
    expect(groupWinner(readPredict().open[0], 3)).toBe(9)
    // the last 16 shows group D's winner against C's
    expect(readPredict().open[0].res[matchAt(b, 1, 1)]).toBe(-1)
  })
})

describe('the UX review of 19 Dec (T-0217)', () => {
  it('a round without its own draw names the match that feeds it, not "Not drawn yet"', () => {
    const s = newBracket('s', TODAY, { hand: true })
    const sl = ROUND_NAMES.s
    expect(sideText(s, sl, matchAt(s, 2, 0), 0)).toBe('Winner of Last 16 match 1')
    expect(sideText(s, sl, matchAt(s, 2, 1), 1)).toBe('Winner of Last 16 match 4')
    expect(sideText(s, sl, matchAt(s, 4, 0), 1)).toBe('Winner of Semi-finals match 2')
    const u = newBracket('u', TODAY, { hand: true })
    const ul = ROUND_NAMES.u
    expect(sideText(u, ul, matchAt(u, 8, 0), 0)).toBe('Winner of Semi-finals match 1')
    expect(sideText(u, ul, matchAt(u, 8, 0), 1)).toBe('Winner of Semi-finals match 2')
    // a drawn round still waits for its draw
    expect(sideText(u, ul, matchAt(u, 4, 0), 0)).toBe('Not drawn yet')
    expect(sideText(u, ul, matchAt(u, 7, 0), 0)).toBe('Not drawn yet')
  })

  it('the UK Open final column reads "Winner of Semi-finals match …"', () => {
    keep([demoUkOpen(TODAY).open[0]])
    page()
    const columns = screen.getByRole('group', { name: "The rounds, with Hanna's picks" }).querySelectorAll('.bracket-tree-round')
    const final = columns[8] as HTMLElement
    expect(within(final).queryByText('Not drawn yet')).toBeNull()
    expect(within(final).getByText('Winner of Semi-finals match 1')).toBeTruthy()
  })

  it('the draw help text: players joining up to round 4, from the last 32 on only who went through', () => {
    keep([demoUkOpen(TODAY).open[0]])
    page()
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    fireEvent.click(screen.getByRole('button', { name: 'Last 32' }))
    expect(screen.getByText('Type the draw once it is made: who went through from the round before. Picks open once both players are in.')).toBeTruthy()
    expect(screen.queryByText(/the players joining in this round/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Round 2' }))
    expect(screen.getByText(/the players joining in this round, or a bye/)).toBeTruthy()
  })

  it('the groups have a key for the pick marks in Picks, not in Results', () => {
    keep([demoGrandSlam(TODAY).open[0]])
    page()
    const groups = screen.getByRole('region', { name: 'The groups' })
    expect(within(groups).getByText("• Hanna's group winner, still to be played · ✓ right · ✗ wrong")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    expect(within(screen.getByRole('region', { name: 'The groups' })).queryByText(/still to be played/)).toBeNull()
  })

  it('no connector lines in the columns, and two columns of groups on a phone', () => {
    const css = readFileSync('src/styles.css', 'utf8').replace(/\r\n/g, '\n')
    expect(css).toMatch(/\.bracket-columns \.bracket-tree-round \+ \.bracket-tree-round \.bracket-tree-pair::before[^{]*\{\n  content: none;/)
    expect(css).toMatch(/@media \(max-width: 30rem\) \{\n[^}]*\.bracket-groups \{\n    grid-template-columns: repeat\(auto-fill, minmax\(9\.5rem, 1fr\)\);/)
  })
})
