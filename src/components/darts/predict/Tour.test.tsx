import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { bracketOn, bracketsOn, windowLabel } from '#/lib/darts/predict'
import { demoTourPredict } from '#/lib/darts/tourDemo'
import { BracketPage } from './BracketPage'
import { TourPcPage } from './TourPcPage'
import { TourLinks, TourYearPage } from './TourYear'
import { PREDICT_KEY, readPredict } from './usePredict'
import { STATS_OPEN_KEY } from './BracketStats'

vi.mock('#/server/games', () => ({ loadPredict: vi.fn(), savePredict: vi.fn() }))
// whole bracket pages (a 160-player UK Open, a European Tour draw) render in seconds; more while the full suite runs in parallel
vi.setConfig({ testTimeout: 20_000 })

/** The European Tour and the Players Championships (T-0218), on the dev demo's made-up seasons. */
const TODAY = '2026-09-13'
const load = (mode: 'et' | 'pc' | 'tour') => localStorage.setItem(PREDICT_KEY, JSON.stringify(demoTourPredict(TODAY, mode)))

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(STATS_OPEN_KEY, '1')
})
afterEach(cleanup)

describe('the demo seasons (T-0218)', () => {
  it('demo-et: the Baltic Sea Open tab, PC 17 also on; demo-pc: the PC tab; demo-tour: no tab', () => {
    load('et')
    expect(bracketsOn(readPredict(), [], TODAY).map(windowLabel)).toEqual(['Baltic Sea Open bracket', '📊 PC 17'])
    load('pc')
    expect(windowLabel(bracketOn(readPredict(), [], TODAY)!)).toBe('📊 PC 17')
    load('tour')
    expect(bracketOn(readPredict(), [], TODAY)).toBe(null)
  })
})

describe('the European Tour event page (T-0218)', () => {
  it('has no draw-size card, 16 round-1 matches, seeds against "Winner of match n", no record bars or sets', () => {
    load('et')
    const p = readPredict()
    render(<BracketPage window={bracketOn(p, [], TODAY)!} nick="Hanna" today={TODAY} others={bracketsOn(p, [], TODAY).slice(1)} onSwitch={() => {}} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Baltic Sea Open bracket')
    expect(screen.getByText(/European Tour 5 of 13/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'PC 17 →' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'How big is the draw?' })).toBe(null)
    fireEvent.click(screen.getByRole('button', { name: 'R1' }))
    expect(within(screen.getByRole('heading', { name: 'R1' }).closest('section')!).getAllByText(/^Match \d+/)).toHaveLength(16)
    fireEvent.click(screen.getByRole('button', { name: 'Last 32' }))
    expect(screen.getAllByText(/^Match \d+/)).toHaveLength(16)
    expect(screen.queryByText(/Edit the records/)).toBe(null)
    expect(screen.queryByRole('img', { name: /180s:/ })).toBe(null)
    expect(screen.queryByText(/deciding set/)).toBe(null)
    expect(screen.getAllByText(/down to win 6-/).length).toBeGreaterThan(0)
    expect(screen.queryByRole('heading', { name: 'The quarters' })).toBe(null)
    expect(screen.getAllByText('bye').length).toBe(16)
  })

  it('shows "Winner of match n" while round 1 is not played', () => {
    load('et')
    const p = readPredict()
    const b = p.open[0]
    localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...p, open: [{ ...b, res: b.res.map(() => -1), stats: undefined }] }))
    render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
    fireEvent.click(screen.getByRole('button', { name: 'Last 32' }))
    expect(screen.getByText('Winner of match 5')).toBeTruthy()
  })
})

describe('the Players Championship page (T-0218)', () => {
  it('is read-only: two chips, results, stats after 80 of 127, no picks, score or edit', () => {
    load('pc')
    render(<TourPcPage window={bracketOn(readPredict(), [], TODAY)!} today={TODAY} />)
    expect(screen.getByRole('heading', { level: 1, name: '📊 Players Championship 17' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'PC 17', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'PC 18', pressed: false })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Picks' })).toBe(null)
    expect(screen.queryByRole('heading', { name: 'Score' })).toBe(null)
    expect(screen.queryByRole('button', { name: /Edit the draw/ })).toBe(null)
    fireEvent.click(screen.getByRole('button', { name: 'Stats', expanded: true }))
    expect(screen.getByText(/after 80 of 127 matches/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'PC 18' }))
    expect(screen.getByText(/The draw comes in on the day/)).toBeTruthy()
  })
})

describe('the year view (T-0218)', () => {
  it('the darts page links, then totals, events and the race with its line after place 32, read as a table', () => {
    load('tour')
    const opened: string[] = []
    render(<TourLinks today={TODAY} onOpen={(c) => opened.push(c)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Players Championships 2026 →' }))
    fireEvent.click(screen.getByRole('button', { name: 'European Tour 2026 →' }))
    expect(opened).toEqual(['y', 'x'])
    cleanup()
    render(<TourYearPage code="x" today={TODAY} onBack={() => {}} />)
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'European Tour 2026' }))
    expect(screen.getByText(/5 of 13 events played · next: Dutch Darts Championship/)).toBeTruthy()
    const table = screen.getByRole('table', { name: 'Prize money race, European Tour 2026' })
    const rows = within(table).getAllByRole('row')
    // the header, 40 rows shown and the line after place 32
    expect(rows).toHaveLength(42)
    expect(rows[33].textContent).toBe('Top 32 go to the European Championship')
    expect(rows[32].textContent).toContain('qualifies')
    expect(rows[34].textContent).not.toContain('qualifies')
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(within(table).getAllByRole('row')).toHaveLength(50)
  })

  it('the Players Championships: the line after place 64', () => {
    load('tour')
    render(<TourYearPage code="y" today={TODAY} onBack={() => {}} />)
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows[65].textContent).toBe('Top 64 go to the Players Championship Finals')
  })
})
