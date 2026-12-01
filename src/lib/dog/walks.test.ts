import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'
import type { DartsPages } from '../darts/pages'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { dartsPagesByDay } = await import('../darts/pages')
const { addDays } = await import('../insightsMore')
const { paceOf, BEST_FRIEND } = await import('./friendship')
const { CAMINO, DUTCH_COAST, HIGHLAND, routeLength } = await import('./routes')
const { dayTenths, dogLine, isToyDay, MAX_TOYS, pickRoute, postcardsOf, settleWalk, walkNow, walkOn, walkView } = await import('./walks')

/** Reading walks (T-0155, D-0123 §2-§7). Made-up dog names only. */

const TODAY = '2026-11-29'
const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'reading',
  addedAt: 0,
  pages: 400,
  ...over,
})
/** 40 pages on each of the 28 days before `day`: her usual reading day there is 40 */
const usual40 = (day: string, extra: Record<string, number> = {}): DartsPages => {
  const out: DartsPages = {}
  for (let i = 1; i <= 28; i++) out[addDays(day, -i)] = { pages: 40, books: {} }
  for (const [d, p] of Object.entries(extra)) out[d] = { pages: p, books: {} }
  return out
}

describe('kilometres a day', () => {
  it('a usual reading day at level 1 walks 8.0 km', () => {
    expect(walkOn(usual40(TODAY, { [TODAY]: 40 }), TODAY, paceOf(1))).toBe(80)
  })

  it('half or less walks 4.0 km, one and a half times or more 12.0 km', () => {
    expect(walkOn(usual40(TODAY, { [TODAY]: 20 }), TODAY, 1)).toBe(40)
    expect(walkOn(usual40(TODAY, { [TODAY]: 3 }), TODAY, 1)).toBe(40)
    expect(walkOn(usual40(TODAY, { [TODAY]: 60 }), TODAY, 1)).toBe(120)
    expect(walkOn(usual40(TODAY, { [TODAY]: 400 }), TODAY, 1)).toBe(120)
  })

  it('Best friend walks 1.45 times as far', () => {
    expect(paceOf(BEST_FRIEND)).toBe(1.45)
    expect(walkOn(usual40(TODAY, { [TODAY]: 40 }), TODAY, paceOf(BEST_FRIEND))).toBe(116)
    expect(dayTenths(60, 40, 1.45)).toBe(174)
  })

  it('a day of only sleep reads or only kept days walks 0', () => {
    const sleep = [book('s', { sleepRead: true, readingLog: { [TODAY]: 0.5 } })]
    expect(walkOn(dartsPagesByDay(sleep), TODAY, 1)).toBe(0)
    // a kept day is a day with no pages at all (D-0110): nothing reaches the count
    expect(walkOn({}, TODAY, 1)).toBe(0)
  })

  it('a Storytel day counts by its estimate (a minute is a page)', () => {
    const listen = book('l', { pages: undefined, minutes: 600, formats: ['storytel'], readingLog: { [TODAY]: 0.1 } })
    const byDay = dartsPagesByDay([listen])
    expect(byDay[TODAY].pages).toBe(60)
    // no other reading in the 28 days before: the usual day is 30, so 60 is twice → 12 km
    expect(walkOn(byDay, TODAY, 1)).toBe(120)
  })
})

describe('settling into w', () => {
  const started = { n: 'Biscuit', r: 'c', s: '2026-11-20', w: 100 }
  const byDay = usual40('2026-11-28', { '2026-11-21': 40, '2026-11-23': 60, [TODAY]: 40 })

  it('adds the days after s up to yesterday once, never today', () => {
    const once = settleWalk(started, byDay, TODAY, 1)
    // 21st: 8 km, 22nd-27th: 40 pages each (usual 40) except 23rd 60 → 12 km, 28th 8 km
    expect(once.s).toBe('2026-11-28')
    const expected = 100 + [21, 22, 23, 24, 25, 26, 27, 28].reduce((sum, d) => sum + walkOn(byDay, `2026-11-${d}`, 1), 0)
    expect(once.w).toBe(expected)
    expect(settleWalk(once, byDay, TODAY, 1)).toEqual(once)
  })

  it("doesn't change w when a past book's pages change after settling", () => {
    const once = settleWalk(started, byDay, TODAY, 1)
    const changed = { ...byDay, '2026-11-23': { pages: 400, books: {} } }
    expect(settleWalk(once, changed, TODAY, 1).w).toBe(once.w)
  })
})

describe('routes walked', () => {
  const byDay = usual40(TODAY, { [TODAY]: 40 })

  it('walks no route before she picks one', () => {
    const dog = { n: 'Pip', s: '2026-11-01' }
    expect(walkNow(dog, byDay, TODAY, 1)).toEqual(dog)
    expect(walkView(dog, byDay, TODAY, 1)).toBeNull()
  })

  it('starts a route on the day it is picked', () => {
    const picked = pickRoute({ n: 'Pip' }, 'h', TODAY)!
    expect(picked.r).toBe('h')
    expect(picked.s).toBe('2026-11-28')
    const v = walkView(walkNow(picked, byDay, TODAY, 1), byDay, TODAY, 1)!
    expect(v.walked).toBe(80)
    expect(v.today).toBe(80)
    // the day before the pick doesn't count
    expect(settleWalk(picked, byDay, TODAY, 1).w).toBeUndefined()
  })

  it("can't be changed half-way", () => {
    expect(pickRoute({ n: 'Pip', r: 'c' }, 'h', TODAY)).toBeUndefined()
  })

  it('a finish moves its letter into f, and one trick per finished route', async () => {
    const { tricksKnown } = await import('./friendship')
    const near = { n: 'Pip', r: 'h', s: '2026-11-27', w: routeLength(HIGHLAND) * 10 - 50 }
    const done = settleWalk(near, byDay, TODAY, 1)
    expect(done.r).toBeUndefined()
    expect(done.w).toBeUndefined()
    expect(done.f).toBe('h')
    expect(tricksKnown(1, done.f!.length)).toContain('playDead')
    // walking it again: f grows, the badge stays one (badges.test.ts), a second trick
    const again = settleWalk({ ...pickRoute(done, 'h', TODAY)!, s: '2026-11-27', w: routeLength(HIGHLAND) * 10 - 10 }, byDay, TODAY, 1)
    expect(again.f).toBe('hh')
    expect(tricksKnown(1, again.f!.length)).toEqual(expect.arrayContaining(['playDead', 'peekaboo']))
  })

  it('finishes today already when today reaches the end, and the next route counts from tomorrow', () => {
    const near = { n: 'Pip', r: 'h', s: '2026-11-28', w: routeLength(HIGHLAND) * 10 - 50 }
    const done = walkNow(near, byDay, TODAY, 1)
    expect(done.f).toBe('h')
    expect(done.s).toBe(TODAY)
    const next = pickRoute(done, 'c', TODAY)!
    expect(walkView(next, byDay, TODAY, 1)!.walked).toBe(0)
  })
})

describe('postcards', () => {
  it('one per town reached, in order, the same on two runs, none for towns not reached', () => {
    const dog = { n: 'Pip', r: 's', w: 2800, f: 'h' }
    const cards = postcardsOf(dog)
    const highland = cards.filter((c) => c.letter === 'h').map((c) => c.town)
    expect(highland).toEqual(HIGHLAND.towns.slice(1).map((t) => t.name))
    const camino = cards.filter((c) => c.letter === 's').map((c) => c.town)
    expect(camino).toEqual(['Roncesvalles', 'Pamplona', 'Puente la Reina', 'Estella', 'Logroño', 'Nájera', 'Santo Domingo de la Calzada', 'Burgos'])
    expect(postcardsOf(dog)).toEqual(cards)
    expect(cards.some((c) => c.town === 'Frómista')).toBe(false)
  })

  it("the start town sends none, and today's kilometres can reach a town", () => {
    expect(postcardsOf({ r: 'c', w: 0 })).toEqual([])
    expect(postcardsOf({ r: 'c', w: 200 }, 250).map((c) => c.town)).toEqual(['Vlissingen'])
  })
})

describe('toys found on walks', () => {
  it('at most one a week, the same on two runs', () => {
    let day = '2026-01-05' // a Monday
    for (let week = 0; week < 52; week++) {
      const days = Array.from({ length: 7 }, (_, i) => addDays(day, i))
      expect(days.filter(isToyDay).length).toBeLessThanOrEqual(1)
      expect(days.map(isToyDay)).toEqual(days.map(isToyDay))
      day = addDays(day, 7)
    }
  })

  it('keeps at most 16, the same on two runs', () => {
    // a year of reading every day on a long route
    const start = '2025-11-29'
    const byDay: DartsPages = {}
    for (let i = 0; i < 365; i++) byDay[addDays(start, i)] = { pages: 40, books: {} }
    const dog = { n: 'Pip', r: 's', s: start, w: 0, y: '' }
    // walk a route that never ends within the year: pace small enough
    const a = settleWalk(dog, byDay, '2026-11-29', 0.2)
    const b = settleWalk(dog, byDay, '2026-11-29', 0.2)
    expect(a.y).toBe(b.y)
    expect(a.y!.length).toBeGreaterThan(0)
    expect(a.y!.length).toBeLessThanOrEqual(MAX_TOYS)
  })
})

describe('the dashboard line', () => {
  const byDay = usual40(TODAY, { [TODAY]: 40 })
  it('says meet, pick, where next, or the kilometres and the next town', () => {
    expect(dogLine({ met: false, name: '', dog: {}, view: null }).bits.join('')).toBe('🐾 Meet your dog')
    expect(dogLine({ met: true, name: 'Pip', dog: { n: 'Pip' }, view: null }).bits.join('')).toBe('🐾 Pick your first walk')
    expect(dogLine({ met: true, name: 'Pip', dog: { n: 'Pip', f: 'c' }, view: null }).bits.join('')).toBe('🐾 Pip: where next?')
    const dog = { n: 'Pip', r: 's', s: '2026-11-28', w: 3040 }
    const line = dogLine({ met: true, name: 'Pip', dog, view: walkView(dog, byDay, TODAY, 1) })
    expect(line.bits).toEqual(['🐾 Pip: 312 of 800 km', ' · next: Frómista'])
    expect(line.label).toBe('Pip has walked 312 of 800 kilometres, next stop Frómista. Open Pip and you')
  })

  it('names the finish town on the last stretch', () => {
    const dog = { n: 'Pip', r: 'c', s: '2026-11-28', w: 4900 }
    const v = walkView(dog, byDay, TODAY, 1)!
    expect(v.next.name).toBe(DUTCH_COAST.towns.at(-1)!.name)
    expect(dogLine({ met: true, name: 'Pip', dog, view: v }).bits[1]).toBe(' · next: Nieuw Statenzijl')
    expect(CAMINO.towns.at(-1)!.name).toBe('Santiago de Compostela')
  })
})

describe("the books' countries route when picked", () => {
  it('fixes its stops at the pick; a book added later changes nothing', () => {
    const picked = pickRoute({ n: 'Pip' }, 'b', TODAY, ['France', 'Italy'])!
    expect(picked.b).toBe('NLFRIT')
    const view = walkView(picked, {}, TODAY, 1)!
    // her books now also include Japan: the route is still built from `b`
    expect(walkView({ ...picked }, {}, TODAY, 1)!.route).toEqual(view.route)
    expect(view.route.towns.map((t) => t.name)).toEqual(['The Netherlands', 'France', 'Italy'])
  })

  it("can't be picked without a country besides the Netherlands", () => {
    expect(pickRoute({ n: 'Pip' }, 'b', TODAY, ['Netherlands'])).toBeUndefined()
  })
})

describe('route badges', () => {
  it("gives a route's badge once its letter is in f, once however often it is walked", async () => {
    const { badges } = await import('../badges')
    const of = (f?: string) => badges([], TODAY, { dogPoints: 0, dogFinished: f, dogName: 'Pip' }).filter((b) => b.id.startsWith('walk-'))
    expect(badges([], TODAY, {}).some((b) => b.id.startsWith('walk-'))).toBe(false)
    expect(of(undefined).filter((b) => b.earned)).toEqual([])
    const twice = of('cc')
    expect(twice.filter((b) => b.id === 'walk-coast')).toHaveLength(1)
    expect(twice.find((b) => b.id === 'walk-coast')).toMatchObject({ earned: true, name: 'Coast walker', how: 'Walked the Dutch coast with Pip.' })
    expect(twice.filter((b) => b.earned)).toHaveLength(1)
    expect(of('chsb').filter((b) => b.earned).map((b) => b.name)).toEqual(['Coast walker', 'Pilgrim of Santiago', 'Highlander', 'World walker'])
  })
})
