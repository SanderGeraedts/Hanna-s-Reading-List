import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { latestFinish, miniTournamentDue, seriesMoved } = await import('./miniTournament')
const { toPilePatch } = await import('./someday')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: at('2026-05-01'),
  ...extra,
})

/** four Someday books (added before the Someday shelf, not in Up next) */
const someday = ['a', 'b', 'c', 'd'].map((id) => book(id))
const finished = (id: string, day: string, extra: Partial<Book> = {}) =>
  book(id, { status: 'read', readCount: 1, started: [day], finished: [day], ratingAsked: day, pileFrom: '2026-12-01', ...extra })

describe('the mini tournament after a finish (D-0133)', () => {
  it('waits for the finish’s rating to be answered, then offers it once per finish', () => {
    const unrated = finished('f', '2026-12-05', { ratingAsked: undefined })
    expect(miniTournamentDue([...someday, unrated], null, '2026-12-05')).toBeUndefined()
    const rated = finished('f', '2026-12-05')
    const due = miniTournamentDue([...someday, rated], null, '2026-12-05')
    expect(due?.key).toBe('f:2026-12-05')
    // Not now (or played): answered for this finish
    expect(miniTournamentDue([...someday, rated], 'f:2026-12-05', '2026-12-05')).toBeUndefined()
    // the next finish asks again
    const next = finished('g', '2026-12-08')
    expect(miniTournamentDue([...someday, rated, next], 'f:2026-12-05', '2026-12-08')?.key).toBe('g:2026-12-08')
  })

  it('needs at least two Someday books to play, and a finish since the Someday shelf began', () => {
    expect(miniTournamentDue([someday[0], finished('f', '2026-12-05')], null, '2026-12-05')).toBeUndefined()
    expect(latestFinish([finished('f', '2026-11-28')], '2026-12-05')).toBeUndefined()
    // a finish from long ago doesn't bring one any more
    expect(miniTournamentDue([...someday, finished('f', '2026-12-05')], null, '2027-01-10')).toBeUndefined()
  })

  it('is skipped when the finish moved the next book of its series from Someday to the pile', () => {
    const one = finished('one', '2026-12-05', { series: 'Moon', seriesIndex: 1 })
    const two = book('two', { series: 'Moon', seriesIndex: 2 })
    const f = latestFinish([...someday, one, two], '2026-12-05')!
    expect(seriesMoved([...someday, one, two], f)).toBe(false)
    expect(miniTournamentDue([...someday, one, two], null, '2026-12-05')).toBeDefined()
    const moved = { ...two, ...toPilePatch('2026-12-05') }
    expect(seriesMoved([...someday, one, moved], f)).toBe(true)
    expect(miniTournamentDue([...someday, one, moved], null, '2026-12-05')).toBeUndefined()
  })
})
