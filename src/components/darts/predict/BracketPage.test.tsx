import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { EMPTY_PREDICT, setNickname, setMatchDay, setMatchSession, setStat, addDoubles, addLegDarts, addNineDarter, bracketOn, newBracket, setName, setResult } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { BracketPage } from './BracketPage'
import { TodaysGamesList } from './TodaysGames'
import { PREDICT_KEY, readPredict } from './usePredict'
import { bracketText } from './BracketLine'
import { fillOfficialDraw } from '#/lib/darts/worldsDraw'
import { demoPredict } from '#/lib/darts/predictDemo'
import { STATS_OPEN_KEY } from './BracketStats'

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

  it('shows the averages and 180s blocks, and takes a typed stat and record (T-0209)', () => {
    const b = ['Anna Arrow', 'Bea Bull'].reduce((x, n, i) => setName(x, i, n), hand())
    keep([{ ...b, go: 1 }])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    expect(screen.getByText('No averages yet.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^180s/ }))
    expect(screen.getByText('No 180s yet')).toBeTruthy()
    expect(screen.getByText('No comebacks yet')).toBeTruthy()
    expect(screen.getByText('No checkouts yet')).toBeTruthy()
    expect(screen.getByText('No checkout stats yet')).toBeTruthy()
    expect(screen.getByText('No legs yet')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^9-darters/ }))
    expect(screen.getByText('No 9-darters yet')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bea Bull won match 1' }))
    const avg = screen.getByLabelText('Average of Bea Bull in match 1')
    fireEvent.change(avg, { target: { value: '104,2' } })
    fireEvent.blur(avg)
    fireEvent.change(screen.getByLabelText('Average of Anna Arrow in match 1'), { target: { value: '97.5' } })
    fireEvent.blur(screen.getByLabelText('Average of Anna Arrow in match 1'))
    fireEvent.change(screen.getByLabelText('180s of Bea Bull in match 1'), { target: { value: '5' } })
    fireEvent.blur(screen.getByLabelText('180s of Bea Bull in match 1'))
    expect(readPredict().open[0].stats?.[0]).toBe('0r30sy__05')
    // checkouts: Bea's 4 at 66.7% counts, Anna's 2 don't (at least 3)
    for (const [label, v] of [['Checkout % of Bea Bull in match 1', '66.7'], ['Checkouts of Bea Bull in match 1', '4'], ['Checkout % of Anna Arrow in match 1', '100'], ['Checkouts of Anna Arrow in match 1', '2']]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: v } })
      fireEvent.blur(screen.getByLabelText(label))
    }
    expect(readPredict().open[0].stats?.[0]).toBe('0r30sy__05____rsij0204')
    const co = screen.getByRole('list', { name: /Best checkout percentages/ })
    expect(co.textContent).toContain('66.7%')
    expect(co.textContent).not.toContain('Anna Arrow')
    const best = screen.getByRole('list', { name: /Best averages/ })
    expect(best.textContent).toContain('Bea Bull')
    expect(best.textContent).toContain('104.2')
    expect(best.textContent).toContain('beat A. Arrow')
    // two averages: both in the top, none left for the lowest
    expect(best.textContent).toContain('lost to B. Bull')
    expect(screen.queryByRole('list', { name: /Lowest averages/ })).toBeNull()
    fireEvent.change(screen.getByLabelText('Most 180s: count'), { target: { value: '30' } })
    fireEvent.change(screen.getByLabelText('Most 180s: edition'), { target: { value: '2024' } })
    fireEvent.blur(screen.getByLabelText('Most 180s: edition'))
    expect(readPredict().records).toEqual({ m: { t: [30, '2024'] } })
    // 5 in 1 match of 7: the record's pace by now is 30 × 1 ÷ 7 = 4, so 5 is ahead (T-0214)
    expect(screen.getByText('5 of record 30 · expected 4 by now')).toBeTruthy()
    expect(screen.getByRole('img', { name: '180s: 5 of record 30 · expected 4 by now, on track' }).className).toBe('bracket-progress on')
  })

  it('shows the doubles used with a count each, and the line under the board (T-0210)', () => {
    let b: Bracket = { ...['Anna Arrow', 'Bea Bull'].reduce((x, n, i) => setName(x, i, n), hand()), go: 1 }
    b = setResult(b, 0, 1, TODAY)
    b = addDoubles(b, 0, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 3, 1], 1)
    keep([b])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    expect(screen.getByText('3 of 21 used · 6 legs · from 1 of 1 match')).toBeTruthy()
    const list = screen.getByRole('list', { name: 'Doubles used, legs won on each' })
    expect([...list.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['D16 ×2', 'D20 ×3', 'Bull ×1'])
    expect([...document.querySelectorAll('.bracket-double-count')].map((t) => t.textContent)).toEqual(['3', '2', '1'])
    expect(document.querySelectorAll('.bracket-double.on')).toHaveLength(3)
  })

  it('shows the legs for the whole tournament or a round, and a 9-darter with confetti once per device (T-0211)', () => {
    const party = vi.fn()
    window.addEventListener('hannas-reading-list:confetti', party)
    let b: Bracket = { ...['Anna Arrow', 'Bea Bull', 'Cleo Cork', 'Dot Dart'].reduce((x, n, i) => setName(x, i, n), hand()), go: 1 }
    b = setResult(b, 0, 1, TODAY)
    // round 1: 2 legs in 11 darts, 3 in 13; the semi-finals: 1 in 10
    b = addLegDarts(b, 0, [0, 0, 2, 0, 3])
    b = addLegDarts(b, 1, [0, 1])
    b = addNineDarter(b, 1, 0, 0)
    keep([b])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    const legs = screen.getByRole('region', { name: 'Legs' })
    expect(within(legs).getByText('Whole tournament')).toBeTruthy()
    expect(screen.getByText('10 darts ×1 · 11 darts ×2 · 13 darts ×3')).toBeTruthy()
    expect(screen.getByText('11.8 darts per leg')).toBeTruthy()
    expect([...screen.getByRole('list', { name: 'Legs per number of darts' }).querySelectorAll('li')].map((li) => li.textContent)).toEqual(['10 darts: 1 leg', '11 darts: 2 legs', '13 darts: 3 legs'])
    fireEvent.click(within(legs).getByRole('button', { name: 'Next' }))
    expect(screen.getByText('11 darts ×2 · 13 darts ×3')).toBeTruthy()
    // the 9-darter: a gold card with the names, the confetti once
    expect(screen.getByRole('list', { name: '9-darters' }).textContent).toContain('Bea Bull vs Anna Arrow · Quarter-finals')
    expect(JSON.parse(localStorage.getItem('hrl-nine-darters-seen')!)).toEqual(['m:2026-12-08:1:0:0'])
    cleanup()
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    window.removeEventListener('hannas-reading-list:confetti', party)
    expect(party).toHaveBeenCalledTimes(1)
  })

  it('shows the leaderboards with tabs, show all, knocked-out players and a round switch; averages over the whole tournament (T-0212)', () => {
    let b: Bracket = { ...Array.from({ length: 8 }, (_, i) => `Player ${i + 1}`).reduce((x, n, i) => setName(x, i, n), hand()), go: 1 }
    for (const m of [0, 1, 2, 3]) {
      b = setResult(b, m, 2 * m, TODAY)
      for (const side of [0, 1] as const) {
        b = setStat(b, m, 'pt', side, 1000 + 100 * m + 50 * side)
        b = setStat(b, m, 'd', side, 30)
        b = setStat(b, m, 'avg', side, 900 + 10 * m + side)
        b = setStat(b, m, 't', side, m + side)
      }
    }
    keep([b])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    const board = screen.getByRole('region', { name: 'Leaderboards' })
    expect(within(board).getByText('Whole tournament')).toBeTruthy()
    // Average: points ÷ darts × 3; player 8 (1350 in 30 darts = 135.00) first, knocked out
    const rows = () => [...within(board).getAllByRole('row')].slice(1)
    expect(rows()).toHaveLength(5)
    expect(rows()[0].textContent).toContain('Player 8')
    expect(rows()[0].textContent).toContain('135.00')
    expect(rows()[0].className).toBe('out')
    expect(within(rows()[0]).getByLabelText('knocked out')).toBeTruthy()
    fireEvent.click(within(board).getByRole('button', { name: 'Show all (8)' }))
    expect(rows()).toHaveLength(8)
    fireEvent.click(within(board).getByRole('tab', { name: '180s' }))
    expect(rows()).toHaveLength(5)
    expect(rows()[0].textContent).toContain('Player 8')
    // the semi-finals: nothing yet
    fireEvent.click(within(board).getByRole('button', { name: 'Next' }))
    fireEvent.click(within(board).getByRole('button', { name: 'Next' }))
    expect(within(board).getByText('Nothing here yet')).toBeTruthy()
    // averages: back to the whole tournament, each line with its round
    const avg = screen.getByRole('region', { name: 'Averages' })
    fireEvent.click(within(avg).getByRole('button', { name: 'Back' }))
    expect(within(avg).getByText('Whole tournament')).toBeTruthy()
    expect(within(avg).getByRole('list', { name: 'Best averages, whole tournament' }).textContent).toContain('Quarter-finals')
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

describe('the Stats section and its blocks (T-0214, T-0216)', () => {
  it('one ▾/▸ Stats button around the blocks, remembered per device; closed it shows a summary', () => {
    keep([demoPredict(TODAY).open[0]])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    const toggle = screen.getByRole('button', { name: /Stats/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('region', { name: 'Highest checkouts' })).toBeTruthy()
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('region', { name: 'Leaderboards' })).toBeNull()
    expect(screen.getByText(/^\d+ matches · \d+ 180s$/)).toBeTruthy()
    expect(localStorage.getItem(STATS_OPEN_KEY)).toBe('0')
    // the Score card stays outside
    expect(screen.getByRole('region', { name: 'Score' })).toBeTruthy()
    cleanup()
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    expect(screen.getByRole('button', { name: /Stats/ }).getAttribute('aria-expanded')).toBe('false')
  })

  it('starts closed at phone width when nothing is saved', () => {
    const was = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    keep([demoPredict(TODAY).open[0]])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    window.matchMedia = was
    expect(screen.getByRole('button', { name: /Stats/ }).getAttribute('aria-expanded')).toBe('false')
  })

  it('a total opens who threw them; comebacks; a first-9 tab', () => {
    keep([demoPredict(TODAY).open[0]])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    fireEvent.click(screen.getByRole('button', { name: /^180s/ }))
    expect(screen.getByRole('list', { name: 'Most 180s' }).querySelectorAll('li')).toHaveLength(5)
    fireEvent.click(screen.getByRole('button', { name: /^Big fishes/ }))
    expect(screen.getByRole('list', { name: 'Big fishes' }).textContent).toContain('170 · vs')
    expect(screen.getByRole('list', { name: 'Comebacks' }).textContent).toMatch(/beat .* from \d-\d down/)
    const leaders = screen.getByRole('region', { name: 'Leaderboards' })
    fireEvent.click(within(leaders).getByRole('tab', { name: 'First 9' }))
    expect(within(leaders).getByText('First-9 average')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Highest checkouts' })).getAllByRole('listitem')).toHaveLength(5)
  })
})

describe('picks close at the session, and path picks (T-0219)', () => {
  afterEach(() => vi.useRealTimers())

  it('a later match of the same evening is picked from her own winners, under "Your path"; the session is set on Results', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    // 13:00 in the Netherlands on the match day
    vi.setSystemTime(new Date('2026-12-08T12:00:00Z'))
    let b: Bracket = { ...['Anna Arrow', 'Bea Bull', 'Cleo Cork', 'Dot Dart', 'Eve Edge', 'Fay Flight', 'Gwen Grip', 'Hal Hook'].reduce((x, n, i) => setName(x, i, n), hand()), go: 1 }
    for (let m = 0; m < 7; m++) b = setMatchSession(setMatchDay(b, m, '2026-12-08'), m, 'e')
    keep([b])
    render(<BracketPage window={bracketOn(readPredict(), [], '2026-12-08')!} nick="Hanna" today="2026-12-08" />)
    expect(screen.getAllByText(/picks close at 17:59/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: "Anna Arrow: Hanna's pick" }))
    fireEvent.click(screen.getByRole('button', { name: "Dot Dart: Hanna's pick" }))
    fireEvent.click(screen.getByRole('button', { name: 'Semi-finals' }))
    const path = screen.getByRole('group', { name: "Hanna's path pick for match 1" })
    expect(within(path).getByText('Your path')).toBeTruthy()
    fireEvent.click(within(path).getByRole('button', { name: "Dot Dart: Hanna's path pick" }))
    expect(readPredict().open[0].picks[0][4]).toBe(3)
    fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
    // the board's own field colours, not the browser's grey box (UX review, T-0300)
    expect(screen.getByLabelText('Session of match 1').classList.contains('input')).toBe(true)
    fireEvent.change(screen.getByLabelText('Session of match 1'), { target: { value: 'a' } })
    expect(readPredict().open[0].sess?.[4]).toBe('a')
  })
})

describe('darts nicknames (T-0220)', () => {
  it('small after the name on the match cards and in Today\'s games; typed in the draw', () => {
    let b: Bracket = { ...['Luke Littler', 'Bea Bull'].reduce((x, n, i) => setName(x, i, n), hand()), go: 1 }
    b = setMatchDay(setNickname(b, 0, 'The Nuke'), 0, TODAY)
    keep([b])
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    expect(screen.getAllByText('The Nuke').length).toBeGreaterThan(0)
    // today's games left the bracket page for the Tonight card on top of Darts (T-0245); the dashboard's list keeps the nickname
    expect(screen.queryByRole('region', { name: "Today's games" })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Top 32' })).toBeNull()
    const today = render(<TodaysGamesList bracket={readPredict().open[0]} games={[0]} people={['Hanna']} />)
    expect(today.container.textContent).toContain('Luke LittlerThe Nuke')
    today.unmount()
    // none for a player without one
    expect(screen.queryByText(/Bea Bull · /)).toBeNull()
    // not squeezed inside the one-line name any more (Hanna, 13 Dec 2026)
    for (const n of document.querySelectorAll('.bracket-player-name .bracket-nick')) throw new Error('nickname inside the name: ' + n.textContent)
    fireEvent.click(screen.getByRole('button', { name: 'Edit the draw or the people' }))
    const field = screen.getByLabelText('Nickname of Bea Bull')
    fireEvent.change(field, { target: { value: 'Bull Run' } })
    fireEvent.blur(field)
    expect(readPredict().open[0].nk).toBe('The Nuke|Bull Run')
  })
})
