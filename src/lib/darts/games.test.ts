import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { aroundTheClock, clockFinishes, clockLabel } from './aroundTheClock'
import { dartsLookOn, dartsMedalRing, lookNote } from './look'
import { checkoutSaying, loggedSaying, startSaying } from './sayings'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: id,
  authors: ['A'],
  color: '#888',
  status: 'read',
  addedAt: 0,
  ...extra,
})

describe('around the clock', () => {
  const f = (day: string, pages = 300, series = false) => ({ day, pages, series })

  it('moves one per book, two for 400+ pages', () => {
    expect(aroundTheClock([]).next).toBe(1)
    expect(aroundTheClock([f('2026-12-01')]).next).toBe(2)
    expect(aroundTheClock([f('2026-12-01', 400)]).next).toBe(3)
    expect(clockLabel(aroundTheClock([f('2026-12-01', 400)]))).toBe('Round 1: 1 to 2 hit, next 3')
  })

  it('the bull needs a series book, then a new round', () => {
    const twenty = Array.from({ length: 20 }, (_, i) => f(`2026-12-${String(i + 1).padStart(2, '0')}`))
    expect(aroundTheClock(twenty).next).toBe(25)
    const stuck = aroundTheClock([...twenty, f('2026-12-21', 600)])
    expect(stuck).toMatchObject({ next: 25, round: 1 })
    const done = aroundTheClock([...twenty, f('2026-12-22', 300, true)])
    expect(done).toMatchObject({ next: 1, round: 2, hit: 0, completedOn: '2026-12-22' })
  })

  it('sleep reads and books before the kick-off day do not move', () => {
    const books = [
      book('sleep', { finished: ['2026-12-02'] }),
      book('old', { finished: ['2026-11-30'] }),
      book('ok', { finished: ['2026-12-03'], pages: 120 }),
    ]
    const fs = clockFinishes(books, new Set(['sleep']), () => false, '2026-12-01')
    expect(fs).toEqual([{ day: '2026-12-03', pages: 120, series: false }])
    expect(aroundTheClock(fs).next).toBe(2)
  })
})

describe('dartsLookOn', () => {
  const at = (iso: string) => new Date(iso)
  const darts = (d: string) => d === '2026-12-12'

  it('follows the switch outside December', () => {
    expect(dartsLookOn({ switchOn: true, now: at('2026-11-20T10:00:00') })).toBe(true)
    expect(dartsLookOn({ switchOn: false, now: at('2026-11-20T10:00:00') })).toBe(false)
    expect(dartsLookOn({ switchOn: false, now: at('2026-11-20T10:00:00'), tournament: true })).toBe(true)
  })

  it('December darts day with Christmas on: only from 14:00, whatever the switch', () => {
    expect(dartsLookOn({ switchOn: true, now: at('2026-12-12T13:59:00'), isDartsDay: darts, christmasOn: true })).toBe(false)
    expect(dartsLookOn({ switchOn: false, now: at('2026-12-12T14:00:00'), isDartsDay: darts, christmasOn: true })).toBe(true)
  })

  it('a Christmas darts night: the Worlds running in December still waits for 14:00 on a darts day', () => {
    expect(dartsLookOn({ switchOn: false, now: at('2026-12-12T13:00:00'), isDartsDay: darts, christmasOn: true, tournament: true })).toBe(false)
    expect(dartsLookOn({ switchOn: false, now: at('2026-12-12T14:30:00'), isDartsDay: darts, christmasOn: true, tournament: true })).toBe(true)
  })

  it('December day without darts with Christmas on: off, even with the switch', () => {
    expect(dartsLookOn({ switchOn: true, now: at('2026-12-13T20:00:00'), isDartsDay: darts, christmasOn: true })).toBe(false)
  })

  it('Christmas look off: the switch holds in December', () => {
    expect(dartsLookOn({ switchOn: true, now: at('2026-12-13T09:00:00'), isDartsDay: darts, christmasOn: false })).toBe(true)
    expect(dartsLookOn({ switchOn: false, now: at('2026-12-12T20:00:00'), isDartsDay: darts, christmasOn: false })).toBe(false)
  })

  it('shows the December note only when it applies', () => {
    expect(lookNote(at('2026-12-01T10:00:00'), true)).toBe('December: darts days from 14:00')
    expect(lookNote(at('2026-12-01T10:00:00'), false)).toBeNull()
    expect(lookNote(at('2026-11-01T10:00:00'), true)).toBeNull()
  })
})

describe('darts sayings', () => {
  it('only while the look is on', () => {
    expect(startSaying(true)).toBe('Game on!')
    expect(startSaying(false)).toBeNull()
    expect(loggedSaying(true)).toBe('Good darts!')
    expect(checkoutSaying(true, 32)).toBe('32 left · Check out!')
    expect(checkoutSaying(true, 171)).toBeNull()
    expect(checkoutSaying(false, 32)).toBeNull()
  })
})

describe('dartboard medal', () => {
  it('outer ring once, inner ring twice, bullseye three times or more', () => {
    expect([1, 2, 3, 5].map(dartsMedalRing)).toEqual(['outer', 'inner', 'bull', 'bull'])
  })
})

describe('pages left for the checkout saying', () => {
  it('needs a page count', async () => {
    const { pagesLeft } = await import('./sayings')
    expect(pagesLeft({ pages: 300, progress: 0.9 })).toBe(30)
    expect(pagesLeft({})).toBeUndefined()
  })
})
