import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import type { DartsPages } from '#/lib/darts/pages'
import type { TournamentResult } from '#/lib/darts/tournaments'
import { knockout, tournamentOf } from '#/lib/darts/tournaments'
import { addDaysIso } from '#/lib/darts/ical'
import { TournamentCard } from './TournamentCard'

/** Each round's target, the pages to win and the round recap on the tournament card (T-0201). */

afterEach(cleanup)

const w = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
const days = Array.from({ length: 15 }, (_, i) => addDaysIso('2026-12-11', i * 2))
const pages: DartsPages = {}
for (let i = 0; i < 40; i++) pages[addDaysIso('2026-11-01', i)] = { pages: 20, books: { b1: 20 } }
for (let i = 0; i < 40; i++) pages[addDaysIso('2026-12-11', i)] = { pages: 300, books: { b1: 300 } }
const books = [{ id: 'b1', title: 'The Long Throw' }] as Book[]

const card = (today: string) => {
  const ko = knockout(w, days, pages, pages, today)
  const r: TournamentResult = { window: w, tournament: tournamentOf('w')!, ko, champion: false, reached: ko.reached, over: false }
  render(<TournamentCard results={[r]} windows={[w]} nick="Hanna" today={today} byDay={pages} books={books} />)
  return ko
}

describe('the tournament card', () => {
  it("before a round: the opponent and their final target, with the pages a day; after the last round, its recap", () => {
    const ko = card('2026-12-16')
    expect(screen.getByText(/^Next: Last 16 vs/)).toBeTruthy()
    expect(screen.getByText(`🎯 Beat ${ko.targets[1]} by Monday: about ${Math.ceil(ko.targets[1] / 3)} a day`)).toBeTruthy()
    const recap = screen.getByRole('group', { name: 'Last 32 recap' })
    expect(recap.textContent).toMatch(/won ✓/)
    expect(recap.textContent).toMatch(/3 days played/)
    expect(recap.textContent).toMatch(/Top book: The Long Throw/)
  })

  it('while a round runs: how far she is past their target', () => {
    card('2026-12-19')
    expect(screen.getByText("You're ahead of their target 🎯")).toBeTruthy()
  })
})
