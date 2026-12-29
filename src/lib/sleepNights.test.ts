import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { againFromBookOne, nextSleepSuggestion, nightStats, seriesListens, sleepLoopOrder, sleepNightDays, sleepSeriesList, startSleepPatch, yearNights } =
  await import('./sleepNights')
const { badges } = await import('./badges')
const { challengeBooks, challengeDone, cleanChallenges } = await import('./ownChallenges')
const { SLEEP_COUNTS_KEY, booksForChallenge, readSleepCounts, writeSleepCounts } = await import('./sleepCounts')
const { goodnightLines, textPart, tonightLine, tomorrowLine } = await import('./dayPart')
const { yearStory } = await import('./yearStory')
const { paintSleepVeil, SLEEP_VEIL } = await import('../components/textures')

/** Her nights (Hanna, 3 December 2026, TODO LIST parts 4–8). */

const TODAY = '2026-12-03' // a Thursday
const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: 1,
  ...extra,
})
/** a sleep series book: the whole series marked, listened to `times` times */
const sleepy = (series: string, i: number, times = 0, extra: Partial<Book> = {}): Book =>
  book(`${series}${i}`, {
    title: `${series} ${i}`,
    series,
    seriesIndex: i,
    sleepSeries: series.toLowerCase(),
    minutes: 600,
    formats: ['audiobook'],
    ...(times > 0 && { status: 'read', readCount: times, finished: Array.from({ length: times }, (_, k) => `2026-0${k + 1}-1${i}`) }),
    ...extra,
  })

describe('her sleep series', () => {
  it('lists each sleep series with its books in order, and counts whole listens', () => {
    const shelf = [sleepy('Moon', 2, 2), sleepy('Moon', 1, 3), sleepy('Owl', 1, 1), sleepy('Owl', 2), book('day', { status: 'read' })]
    const list = sleepSeriesList(shelf)
    expect(list.map((s) => s.name)).toEqual(['Moon', 'Owl'])
    expect(list[0].books.map((b) => b.id)).toEqual(['Moon1', 'Moon2'])
    expect(list.map(seriesListens)).toEqual([2, 0])
  })
})

describe('the Night card (item 14)', () => {
  it('sleep minutes this week and month from the log share × length; nights; favourite; relistens', () => {
    const shelf = [
      // 600 minutes long: 0.1 of it on Monday 30 Nov (last month), 0.05 on 1 and 3 Dec
      sleepy('Moon', 1, 3, { readingLog: { '2026-11-30': 0.1, '2026-12-01': 0.05, '2026-12-03': 0.05 } }),
      sleepy('Moon', 2, 3),
      sleepy('Owl', 1, 1, { readingLog: { '2026-11-02': 0.5 } }),
      sleepy('Owl', 2, 1),
      // a day read isn't sleep listening
      book('day', { minutes: 300, formats: ['audiobook'], readingLog: { '2026-12-02': 0.5 } }),
    ]
    const n = nightStats(shelf, TODAY)
    expect(n.week).toBe(120) // Monday to today: 60 + 30 + 30
    expect(n.month).toBe(60) // 1 and 3 December
    expect(n.monthNights).toBe(2)
    expect(n.favourite).toEqual({ name: 'Moon', listens: 3 })
    expect(n.relistened).toEqual([{ name: 'Moon', times: 2 }])
    expect(n.any).toBe(true)
    // the finish days count as nights too
    expect(sleepNightDays(shelf)).toContain('2026-01-11')
  })

  it('is empty without sleep reads', () => {
    expect(nightStats([book('a', { status: 'read' })], TODAY).any).toBe(false)
  })
})

describe('the sleep series loop (part 8, item 16)', () => {
  it('shuffles every series once per round, the same on every device, a new order next round', () => {
    const keys = ['a', 'b', 'c', 'd', 'e', 'f']
    const r0 = sleepLoopOrder(keys, 0)
    expect([...r0].sort()).toEqual(keys)
    expect(sleepLoopOrder([...keys].reverse(), 0)).toEqual(r0)
    const rounds = [0, 1, 2, 3].map((r) => sleepLoopOrder(keys, r).join())
    expect(new Set(rounds).size).toBeGreaterThan(1)
  })

  it('suggests the next sleep series once the last book of one is finished, and Pick another goes on', () => {
    const shelf = [
      sleepy('Moon', 1, 1),
      sleepy('Moon', 2, 1, { finished: ['2026-12-02'] }),
      sleepy('Owl', 1),
      sleepy('Owl', 2),
      sleepy('Sea', 1, 2),
      sleepy('Sea', 2, 2),
      sleepy('Fox', 1),
      sleepy('Fox', 2),
    ]
    const s = nextSleepSuggestion(shelf)!
    expect(s.ended.name).toBe('Moon')
    expect(s.next.name).not.toBe('Moon')
    expect(s.book.id).toBe(`${s.next.name}1`)
    expect(s.choices).toBe(3)
    const all = [0, 1, 2].map((k) => nextSleepSuggestion(shelf, k)!.next.name)
    expect(new Set(all).size).toBe(3)
    // it comes round again
    expect(nextSleepSuggestion(shelf, 3)!.next.name).toBe(all[0])
    // the same answer on another device: worked out from the books only
    expect(nextSleepSuggestion(structuredClone(shelf))!.next.name).toBe(s.next.name)
  })

  it('suggests nothing in the middle of a series, or while she is on a sleep read', () => {
    const middle = [sleepy('Moon', 1, 1, { finished: ['2026-12-02'] }), sleepy('Moon', 2), sleepy('Owl', 1), sleepy('Owl', 2)]
    expect(nextSleepSuggestion(middle)).toBeNull()
    const ended = [sleepy('Moon', 1, 1), sleepy('Moon', 2, 1, { finished: ['2026-12-02'] }), sleepy('Owl', 1), sleepy('Owl', 2)]
    expect(nextSleepSuggestion(ended)).not.toBeNull()
    const on = [...ended.slice(0, 2), sleepy('Owl', 1, 0, { status: 'reading' }), sleepy('Owl', 2)]
    expect(nextSleepSuggestion(on)).toBeNull()
  })

  it('Yes starts book 1: a finished one as a re-read (times read kept), no token fields touched', () => {
    const b = sleepy('Owl', 1, 2)
    const patch = startSleepPatch(b, TODAY)
    expect(patch.status).toBe('reading')
    expect(patch.readCount).toBe(2)
    expect(patch.started).toEqual([TODAY])
    expect(patch).not.toHaveProperty('pileFrom')
    expect(patch).not.toHaveProperty('someday')
  })

  it('Again from book 1: for a whole series she has heard and is not on', () => {
    const shelf = [sleepy('Moon', 1, 1), sleepy('Moon', 2, 1)]
    expect(againFromBookOne(shelf, shelf[1])!.id).toBe('Moon1')
    const half = [sleepy('Moon', 1, 1), sleepy('Moon', 2)]
    expect(againFromBookOne(half, half[0])).toBeNull()
    const on = [sleepy('Moon', 1, 1, { status: 'reading' }), sleepy('Moon', 2, 1)]
    expect(againFromBookOne(on, on[1])).toBeNull()
    expect(againFromBookOne([book('x', { status: 'read' })], book('x', { status: 'read' }))).toBeNull()
  })
})

describe('sleep badges (item 18)', () => {
  const nightsLog = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), 0.01]))

  it('nights 10/30/100, relistened 3×/5×, hours 50/100/250 and a whole sleep series', () => {
    // 210 minutes a night over 30 nights: 105 hours
    const shelf = [
      sleepy('Moon', 1, 3, { minutes: 21_000, readingLog: nightsLog(30) }),
      sleepy('Moon', 2, 3),
    ]
    const all = badges(shelf, TODAY)
    const got = (id: string) => all.find((b) => b.id === id)
    expect(got('sleep-nights-10')?.earned).toBe(true)
    expect(got('sleep-nights-30')?.earned).toBe(true)
    expect(got('sleep-nights-100')?.earned).toBe(false)
    expect(got('sleep-relisten-3')?.earned).toBe(true)
    expect(got('sleep-relisten-5')).toMatchObject({ earned: false, progress: { done: 3, goal: 5 } })
    expect(got('sleep-hours-50')?.earned).toBe(true)
    expect(got('sleep-hours-100')?.earned).toBe(true)
    expect(got('sleep-hours-250')?.earned).toBe(false)
    expect(got('sleep-series')?.earned).toBe(true)
    expect(got('sleep-nights-10')?.tier).toBe('bronze')
  })

  it('are not there without sleep reads, so nothing changes for a shelf without them', () => {
    expect(badges([book('a', { status: 'read', finished: ['2026-01-01'] })], TODAY).some((b) => b.id.startsWith('sleep-'))).toBe(false)
  })
})

describe('Sleep reads count, per challenge (item 19)', () => {
  const shelf = [book('day', { status: 'read', finished: ['2026-03-01'], pages: 200 }), book('night', { status: 'read', finished: ['2026-03-02'], sleepRead: true, pages: 300 })]
  const base = { id: 'c1', name: 'Any', target: 5, year: 2026, rule: 'any' as const }

  const pages = { ...base, unit: 'pages' as const }
  const count = (c: typeof base, ids: Set<string>) => {
    const books = booksForChallenge(c, shelf, ids)
    return { books: challengeBooks(c, books).map((b) => b.id).sort(), done: challengeDone({ ...c, unit: 'pages' }, challengeBooks(pages, books), books) }
  }

  it('off (the default): sleep reads never count, as before', () => {
    expect(count(base, new Set())).toEqual({ books: ['day'], done: 200 })
    expect(booksForChallenge(base, shelf, new Set())).toBe(shelf)
  })

  it('on: they count, books and pages, without changing her books', () => {
    expect(count(base, new Set(['c1']))).toEqual({ books: ['day', 'night'], done: 500 })
    expect(shelf[1].sleepRead).toBe(true)
  })

  it('is kept on this device, per challenge id; the saved challenge is untouched', () => {
    localStorage.removeItem(SLEEP_COUNTS_KEY)
    expect(readSleepCounts().size).toBe(0)
    writeSleepCounts('c1', true)
    writeSleepCounts('c2', true)
    writeSleepCounts('c2', false)
    expect([...readSleepCounts()]).toEqual(['c1'])
    expect(count(base, readSleepCounts()).books).toEqual(['day', 'night'])
    writeSleepCounts('c1', false)
    expect(localStorage.getItem(SLEEP_COUNTS_KEY)).toBeNull()
    // the challenge as the server keeps it has no new key
    expect(cleanChallenges([{ ...base, sleepCounts: true }])[0]).not.toHaveProperty('sleepCounts')
  })
})

describe('the goodnight line (item 17)', () => {
  const at = (h: number) => new Date(2026, 11, 3, h, 0)

  it('says goodnight from 22:00 only (the strip\'s words)', () => {
    expect(textPart(at(21))).toBe('evening')
    expect(textPart(at(22))).toBe('night')
    expect(textPart(at(9))).toBe('morning')
  })

  it("tonight's sleep read, the dog asleep (name from her data), and tomorrow", () => {
    const shelf = [
      sleepy('Moon', 1, 1),
      sleepy('Moon', 3, 1, { status: 'reading', started: ['2026-12-01'] }),
      book('dune', { title: 'Dune', status: 'reading', pages: 400, readingLog: { [TODAY]: 0.1 } }),
      book('plan', { title: 'Emma', planned: '2026-12-04' }),
    ]
    const lines = goodnightLines({ books: shelf, today: TODAY, dogName: 'Pup', dartsDays: new Set(['2026-12-04']) })
    expect(lines).toEqual([
      'Tonight: Moon, book 3 🌙',
      // no "Today you read 40 pages": the big number says it (T-0275)
      'Pup is fast asleep in the basket. 💤',
      'Tomorrow: darts night 🎯 · start Emma 📅',
    ])
  })

  it('leaves out what is not there: no dog, no sleep read, nothing tomorrow', () => {
    expect(goodnightLines({ books: [book('a')], today: TODAY })).toEqual([])
    expect(tonightLine([book('a')], TODAY)).toBeNull()
    expect(tomorrowLine([book('a')], TODAY, new Set())).toBeNull()
  })
})

describe('the year story sleep slide (item 20)', () => {
  it('top sleep series, nights and hours for the year', () => {
    const shelf = [
      sleepy('Moon', 1, 1, { minutes: 600, readingLog: { '2026-02-01': 0.5, '2026-02-02': 0.5 } }),
      sleepy('Moon', 2, 1),
      book('day', { status: 'read', finished: ['2026-03-01'] }),
    ]
    expect(yearNights(shelf, 2026)).toEqual({ nights: 4, hours: 10, top: 'Moon' })
    const slide = yearStory(shelf, 2026, TODAY).slides.find((s) => s.id === 'sleep')!
    expect(slide.kind).toBe('sleep')
    expect(slide.value).toBe('Moon')
    expect(slide.rows).toEqual([
      ['Nights with a sleep read', '4'],
      ['Hours listened to fall asleep', '10'],
    ])
    expect(yearStory(shelf, 2025, TODAY).slides.some((s) => s.id === 'sleep')).toBe(false)
  })
})

describe('soft night spines (item 21)', () => {
  it('veils the whole spine thinly in night blue, on the texture only', () => {
    const calls: unknown[][] = []
    const ctx = { fillStyle: '' as unknown, save: () => calls.push(['save']), restore: () => calls.push(['restore']), fillRect: (...a: number[]) => calls.push(['fill', ctx.fillStyle, ...a]) }
    paintSleepVeil(ctx, 40, 300)
    expect(calls).toEqual([['save'], ['fill', SLEEP_VEIL, 0, 0, 40, 300], ['restore']])
    expect(SLEEP_VEIL).toMatch(/^rgba\(.*, 0\.2\)$/)
  })
})
