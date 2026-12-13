import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { DartsPages } from '#/lib/darts/pages'
import type { TournamentResult } from '#/lib/darts/tournaments'
import { knockout, tournamentOf } from '#/lib/darts/tournaments'
import { addDaysIso } from '#/lib/darts/ical'
import { TournamentCard } from './TournamentCard'

/** Christmas hats and the Christmas break sign on the tournament card (T-0203). */

afterEach(cleanup)

const w = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
const days = Array.from({ length: 15 }, (_, i) => addDaysIso('2026-12-11', i * 2))
const pages: DartsPages = {}
for (let i = 0; i < 80; i++) pages[addDaysIso('2026-11-01', i)] = { pages: 40, books: { b1: 40 } }

const card = (today: string) => {
  const ko = knockout(w, days, pages, pages, today)
  const r: TournamentResult = { window: w, tournament: tournamentOf('w')!, ko, champion: false, reached: ko.reached, over: false }
  const view = render(<TournamentCard results={[r]} windows={[w]} nick="Hanna" today={today} />)
  return { ko, view }
}

describe('Christmas on the tournament card', () => {
  it('on 24–26 December: the Christmas break sign and hats by the creature players, the game as on any day', () => {
    const { ko, view } = card('2026-12-24')
    expect(screen.getByText('Christmas break 🎄')).toBeTruthy()
    expect(view.container.querySelectorAll('.darts-xmas-hat-icon').length).toBeGreaterThan(0)
    // only a sign: the round days and scores are the same knock-out
    expect(ko).toEqual(knockout(w, days, pages, pages, '2026-12-24'))
    expect(ko.roundDays.flat()).toEqual(days)
  })

  it('from 20 December the hats, without the sign', () => {
    const { view } = card('2026-12-21')
    expect(screen.queryByText('Christmas break 🎄')).toBeNull()
    expect(view.container.querySelectorAll('.darts-xmas-hat-icon').length).toBeGreaterThan(0)
  })

  it('no hats on other days', () => {
    const { view } = card('2026-12-15')
    expect(view.container.querySelectorAll('.darts-xmas-hat-icon')).toHaveLength(0)
  })
})
