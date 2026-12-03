import { describe, expect, it } from 'vitest'
import type { ChoiceEvent } from '../creatures/choices'
import { cleanLog, mergeLogs } from '../creatures/choices'
import { deriveCreatures } from '../creatures/creature'
import type { Book } from '../library'
import { DAYS_PER_FLOWER, doTask, fullness, taskLine, taskOfDay, taskState, tasksFor, vaseToday, wildFlowers } from './dailyTask'
import { counterOf } from './logEvents'
import { MAX_PAIRS, dealDeck, hideOpen, isWon, memoryBonus, memoryCookieEvent, memoryCookies, pairsFor, turnCard, NEW_GAME } from './memoryGame'
import { DECORATIONS, TREASURES, findTreasure, seasonSet, treasureOfDay, treasureState } from './treasures'
import { NO_GENRE_COLOUR, borderFlowers, borderSpots, decorationSpots, genreColour, plantSeed, seedKey, seedState, seedsOf, stageOn } from './seeds'
import { gardenLayout } from './view'
import { HEDGE_BAND } from './pathView'
import { SEASONS } from './seasons'

let at = 1000
/** A body as the page records it, made into a logged event (id and time added, as `record` does). */
const logged = (body: Record<string, string | number>): ChoiceEvent => {
  at += 1000
  return { ...body, id: `p${at}`, at } as unknown as ChoiceEvent
}

let n = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${n++}`,
  title: `Book ${n}`,
  authors: [],
  color: '#333',
  status: 'read',
  addedAt: n,
  ...over,
})

describe('the daily garden job (10a)', () => {
  it('follows the season, and only feeds the ducks at a pond that is not frozen', () => {
    expect(tasksFor('spring', false)).toEqual(['water', 'pick'])
    expect(tasksFor('summer', true)).toEqual(['water', 'feed', 'pick'])
    expect(tasksFor('autumn', true)).toEqual(['water', 'feed', 'pick', 'rake'])
    expect(tasksFor('winter', true)).toEqual(['pick', 'snow'])
  })

  it('picks one job a day, the same all day, and every kind turns up over a season', () => {
    expect(taskOfDay('2026-10-03', 'autumn', true)).toBe(taskOfDay('2026-10-03', 'autumn', true))
    const seen = new Set<string>()
    for (let d = 1; d <= 30; d++) seen.add(taskOfDay(`2026-10-${String(d).padStart(2, '0')}`, 'autumn', true))
    expect([...seen].sort()).toEqual(['feed', 'pick', 'rake', 'water'])
  })

  it('is done once a day, counts the days, and makes the garden grow from that count', () => {
    let log: ChoiceEvent[] = []
    const first = doTask(log, '2026-12-03', 'snow')!
    expect(first).toMatchObject({ kind: 'place', key: 'g:t', day: '2026-12-03', n: 1 })
    log = [logged(first)]
    expect(doTask(log, '2026-12-03', 'snow')).toBeNull()
    expect(taskState(log, '2026-12-03', 'winter', false)).toMatchObject({ done: true, days: 1 })
    log = mergeLogs(log, [logged(doTask(log, '2026-12-05', 'pick')!)])
    expect(taskState(log, '2026-12-06', 'winter', false)).toMatchObject({ done: false, days: 2 })
    // the merge keeps one event for the key, and the count stays
    expect(log.filter((e) => (e as { key?: string }).key === 'g:t')).toHaveLength(1)
    expect(fullness(0)).toBe(1)
    expect(fullness(5)).toBeCloseTo(1.05)
    expect(fullness(500)).toBeCloseTo(1.15)
    expect(wildFlowers(DAYS_PER_FLOWER - 1)).toBe(0)
    expect(wildFlowers(DAYS_PER_FLOWER * 3)).toBe(3)
    expect(taskLine(0)).toMatch(/grow/)
    expect(taskLine(1)).toMatch(/1 day of garden jobs/)
  })

  it('puts the picked flower in the vase for that day only (holly in winter)', () => {
    const log = [logged({ kind: 'place', key: 'g:t', day: '2026-06-10', n: 1, task: 'pick' })]
    expect(vaseToday(log, '2026-06-10')).toBe('flower')
    expect(vaseToday(log, '2026-06-11')).toBeNull()
    const winter = [logged({ kind: 'place', key: 'g:t', day: '2026-12-10', n: 1, task: 'pick' })]
    expect(vaseToday(winter, '2026-12-10')).toBe('holly')
    const water = [logged({ kind: 'place', key: 'g:t', day: '2026-06-10', n: 1, task: 'water' })]
    expect(vaseToday(water, '2026-06-10')).toBeNull()
  })

  it('survives the server’s clean-up unchanged', () => {
    const e = logged(doTask([], '2026-12-03', 'snow')!)
    expect(cleanLog([e])).toEqual([e])
  })

  it('takes the highest count, so two devices never pull it back', () => {
    const log = [logged({ kind: 'place', key: 'g:t', day: '2026-12-01', n: 7 }), logged({ kind: 'place', key: 'g:t', day: '2026-12-02', n: 3 })]
    expect(counterOf(log, 'g:t')).toEqual({ n: 7, last: '2026-12-02' })
  })
})

describe('the hidden find of the day (10b)', () => {
  it('has six finds a season, each with its own decoration', () => {
    for (const s of SEASONS) {
      expect(seasonSet(s)).toHaveLength(6)
      expect(DECORATIONS[s].name).toBeTruthy()
    }
    expect(new Set(TREASURES.map((t) => t.id)).size).toBe(TREASURES.length)
  })

  it('hides one of the season’s finds, prefers one she hasn’t got, and stays the same all day', () => {
    const empty = new Map<string, string>()
    const t = treasureOfDay('2026-12-03', 'winter', empty)
    expect(t.season).toBe('winter')
    // found today: still today's find
    expect(treasureOfDay('2026-12-03', 'winter', new Map([[t.id, '2026-12-03']])).id).toBe(t.id)
    // found before: never hidden again while others are missing
    const had = new Map(seasonSet('winter').slice(0, 5).map((x) => [x.id, '2026-12-01']))
    expect(treasureOfDay('2026-12-04', 'winter', had).id).toBe(seasonSet('winter')[5].id)
  })

  it('is found once a day, and a whole set brings the season’s decoration', () => {
    let log: ChoiceEvent[] = []
    const days = ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08']
    for (const d of days) {
      const e = findTreasure(log, d, 'winter')!
      expect(e.key.startsWith('g:h:')).toBe(true)
      log = mergeLogs(log, [logged(e)])
      expect(findTreasure(log, d, 'winter')).toBeNull()
    }
    const st = treasureState(log, '2026-12-09', 'winter')
    expect(st.found.size).toBe(6)
    expect(st.complete).toEqual(['winter'])
    expect(st.foundToday).toBe(false)
    expect(cleanLog(log)).toHaveLength(6)
  })
})

describe('flower seeds (10c)', () => {
  it('drops one seed per book finished from the start, not for a sleep read or the wishlist, in the genre’s colour', () => {
    n = 0
    const books = [
      book({ finished: ['2026-11-20'], genres: ['Fantasy'] }),
      book({ finished: ['2026-12-02'], genres: ['Fantasy'] }),
      book({ finished: ['2026-12-01', '2026-12-03'], genres: ['Romance'] }),
      book({ finished: ['2026-12-02'] }),
      book({ finished: ['2026-12-02'], wish: true }),
      book({ finished: ['2026-12-02'], sleepRead: true } as Partial<Book>),
    ]
    const seeds = seedsOf(books)
    expect(seeds.map((s) => s.bookId)).toEqual(['b2', 'b1', 'b3'])
    expect(seeds.find((s) => s.bookId === 'b1')!.colour).toBe(genreColour('Fantasy'))
    expect(seeds.find((s) => s.bookId === 'b3')!.colour).toBe(NO_GENRE_COLOUR)
    expect(seeds.some((s) => s.bookId === 'b0' || s.bookId === 'b4')).toBe(false)
  })

  it('plants the oldest seed and grows it: a seed, a bud the next day, a flower after', () => {
    n = 0
    const books = [book({ finished: ['2026-12-02'], genres: ['Poetry'] }), book({ finished: ['2026-12-01'], genres: ['Thriller'] })]
    let log: ChoiceEvent[] = []
    const p = plantSeed(books, log, '2026-12-03')!
    expect(p.seed.bookId).toBe('b1')
    expect(p.event.key).toBe(seedKey('b1'))
    log = [logged(p.event)]
    expect(cleanLog(log)).toEqual(log)
    const st = seedState(books, log, '2026-12-03')
    expect(st.waiting.map((s) => s.bookId)).toEqual(['b0'])
    expect(st.planted[0]).toMatchObject({ bookId: 'b1', stage: 'seed' })
    expect(stageOn('2026-12-03', '2026-12-04')).toBe('bud')
    expect(stageOn('2026-12-03', '2026-12-09')).toBe('flower')
    log = [...log, logged(plantSeed(books, log, '2026-12-03')!.event)]
    expect(plantSeed(books, log, '2026-12-03')).toBeNull()
  })

  it('keeps the border between the hedge and the first bed, clear of the decorations', () => {
    for (const beds of [1, 4, 9]) {
      const layout = gardenLayout(beds, Math.ceil(Math.sqrt(beds)))
      const spots = borderSpots(layout)
      expect(spots.length).toBeGreaterThan(10)
      for (const s of spots) {
        expect(s.z).toBeGreaterThan(HEDGE_BAND)
        expect(s.z).toBeLessThan(1)
        expect(s.x).toBeGreaterThan(0.4)
        expect(s.x).toBeLessThan(layout.width - 0.76)
      }
      const deco = decorationSpots(layout)
      const planted = Array.from({ length: 200 }, (_, i) => ({ bookId: `x${i}`, title: '', genre: null, colour: '#fff', day: '2026-12-01', planted: '2026-12-01', stage: 'flower' as const }))
      const flowers = borderFlowers(layout, planted, 5, 4)
      expect(flowers.length).toBeLessThanOrEqual(spots.length)
      for (const f of flowers) for (const d of deco) expect(Math.abs(f.x - d.x)).toBeGreaterThan(0.2)
    }
    const layout = gardenLayout(1)
    const flowers = borderFlowers(layout, [], 3, 0)
    expect(flowers).toHaveLength(3)
    expect(flowers.every((f) => !f.seed && f.stage === 'flower')).toBe(true)
  })
})

describe('memory cards (10d)', () => {
  const covers = (k: number) => {
    n = 0
    return Array.from({ length: k }, (_, i) => book({ coverUrl: `/cover/${i}.jpg` }))
  }

  it('deals eight pairs of her covers, or fewer with few covers, and none with fewer than three', () => {
    expect(pairsFor(2)).toBe(0)
    expect(pairsFor(5)).toBe(5)
    expect(pairsFor(40)).toBe(MAX_PAIRS)
    const deck = dealDeck(covers(20), 7)
    expect(deck).toHaveLength(16)
    const per = new Map<string, number>()
    for (const c of deck) per.set(c.bookId, (per.get(c.bookId) ?? 0) + 1)
    expect([...per.values()].every((v) => v === 2)).toBe(true)
    expect(dealDeck(covers(20), 7)).toEqual(deck)
    expect(dealDeck(covers(4), 1)).toHaveLength(8)
    expect(dealDeck(covers(2), 1)).toEqual([])
    expect(dealDeck([book({ coverUrl: '/a.jpg', wish: true }), ...covers(2)], 1)).toEqual([])
  })

  it('keeps a pair open, turns a miss back, and is won when every pair is found', () => {
    const deck = dealDeck(covers(3), 3)
    let st = NEW_GAME
    // a miss first, if there is one
    const a = 0
    const miss = deck.findIndex((c, i) => i !== a && c.bookId !== deck[a].bookId)
    st = turnCard(deck, st, a)
    st = turnCard(deck, st, miss)
    expect(st.open).toEqual([a, miss])
    expect(st.moves).toBe(1)
    expect(hideOpen(st).open).toEqual([])
    // turning the same card again does nothing
    st = hideOpen(st)
    st = turnCard(deck, st, a)
    expect(turnCard(deck, st, a)).toBe(st)
    // now every pair
    st = NEW_GAME
    const done = new Set<number>()
    for (let i = 0; i < deck.length; i++) {
      if (done.has(i)) continue
      const j = deck.findIndex((c, k) => k !== i && c.bookId === deck[i].bookId)
      st = turnCard(deck, st, i)
      st = turnCard(deck, st, j)
      done.add(i).add(j)
    }
    expect(st.matched).toHaveLength(deck.length)
    expect(isWon(deck, st)).toBe(true)
    expect(st.moves).toBe(deck.length / 2)
  })

  it('gives the creatures a cookie once a day, in their balance', () => {
    let log: ChoiceEvent[] = []
    const e = memoryCookieEvent(log, '2026-12-03')!
    log = [logged(e)]
    expect(memoryCookieEvent(log, '2026-12-03')).toBeNull()
    expect(memoryCookies(log, '2026-12-03')).toEqual({ today: true, total: 1 })
    log = mergeLogs(log, [logged(memoryCookieEvent(log, '2026-12-04')!)])
    expect(memoryBonus(log)).toBe(2)
    expect(cleanLog(log)).toEqual(log)
    const now = new Date('2026-12-04T12:00:00')
    const without = deriveCreatures([], [], now)
    const withGame = deriveCreatures([], log, now)
    expect(withGame.balance - without.balance).toBe(2)
  })
})
