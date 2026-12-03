import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { HER } from '#/lib/darts/tournaments'
import type { TournamentResult } from '#/lib/darts/tournaments'
import { knockout, tournamentOf } from '#/lib/darts/tournaments'
import { addDaysIso } from '#/lib/darts/ical'
import { TournamentCard } from './TournamentCard'
import { WorldsCelebration, WorldsReplayCard, WorldsWalkOn } from './WorldsFinal'

/** The Worlds final's big night and the World Cup with her dog, as she meets them. A made-up dog. */

afterEach(cleanup)

const book = { id: 'b1', title: 'The Long Throw' } as Book

describe('the Worlds final', () => {
  it('her big walk-on names the final, her opponent and her walk-on book, and goes on a tap', () => {
    const done = vi.fn()
    render(<WorldsWalkOn walker={HER} opponent={3} nick="Hanna" book={book} year="2027" onDone={done} />)
    const box = screen.getByRole('status')
    expect(box.getAttribute('aria-label')).toMatch(/World Championship 2027 · Final\. Hanna versus .+\. Walking on to The Long Throw/)
    expect(screen.getByText(/Walking on to “The Long Throw”/)).toBeTruthy()
    fireEvent.click(box)
    expect(done).toHaveBeenCalled()
  })

  it('the celebration shows the trophy and the gold flight', () => {
    render(<WorldsCelebration year="2027" nick="Hanna" score="Final: 412 – 377" onDone={() => {}} />)
    expect(screen.getByText('World Champion 2027!')).toBeTruthy()
    expect(screen.getByText('Worlds gold flight earned')).toBeTruthy()
  })

  it("after the final a rival's walk-on can be replayed", () => {
    const replay = vi.fn()
    render(
      <WorldsReplayCard
        wf={{ key: 'k', year: '2027', days: ['2027-01-03'], opponent: null, bigNight: false, result: { champion: 5, runnerUp: 9, champ: 300, runner: 280 }, celebrate: false, replay: true }}
        nick="Hanna"
        onReplay={replay}
      />,
    )
    expect(screen.queryByText(/gold flight/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Watch the champion’s walk-on/ }))
    expect(replay).toHaveBeenCalled()
  })
})

describe('the World Cup with her dog', () => {
  it('shows "with" the dog in the heading, her path and the bracket', () => {
    const w = { code: 'c', start: '2027-06-01', end: '2027-06-10' }
    const days = Array.from({ length: 10 }, (_, i) => addDaysIso('2027-06-01', i))
    const pages: Record<string, { pages: number; books: Record<string, number> }> = {}
    for (let i = 0; i < 80; i++) pages[addDaysIso('2027-04-01', i)] = { pages: 20, books: { b: 20 } }
    const ko = knockout(w, days, pages, pages, '2027-06-03', 32, { pair: { name: 'Pip', tenthsOn: () => 80, boost: 1.1 } })
    const r: TournamentResult = { window: w, tournament: tournamentOf('c')!, ko, champion: false, reached: ko.reached, over: false }
    render(<TournamentCard results={[r]} windows={[w]} nick="Hanna" today="2027-06-03" />)
    expect(screen.getByRole('heading', { name: 'World Cup 2027 · with Pip' })).toBeTruthy()
    expect(screen.getByText(/Pairs with Pip/).textContent).toMatch(/friendship boost \+10%/)
    expect(screen.getAllByText(/You & Pip/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Whole bracket' }))
    expect(screen.getAllByText(/with Pip/).length).toBeGreaterThan(1)
  })
})
