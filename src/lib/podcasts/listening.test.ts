import { describe, expect, it } from 'vitest'
import { NO_LENGTH_MINUTES, addListen, cleanListening, minutesByDay, podcastPagesByDay, takeListen } from './listening'
import { withPodcasts } from './sheet'
import { cleanExtras, extrasEntry } from '../extras'
import { addDays } from '../insightsMore'
import { play501 } from '../darts/game'
import { usualCalendarDay, withPodcastPages } from '../darts/pages'
import type { DartsPages } from '../darts/pages'

const D1 = '2026-12-06'
const D3 = '2026-12-08'

describe('podcast listening for darts', () => {
  it('adds an episode’s minutes to the day it was heard', () => {
    let l = addListen(undefined, 'abc', 45, D1)
    l = addListen(l, 'def', 20, D1)
    l = addListen(l, 'ghi', 15, D3)
    expect(minutesByDay(l)).toEqual({ [D1]: 65, [D3]: 15 })
    expect(l!.s).toBe(D1)
    expect(l!.d).toHaveLength(6)
  })

  it('counts 5 pages per 15 minutes, whole pages per day', () => {
    const l = addListen(addListen(undefined, 'a', 45, D1), 'b', 2, D3)
    expect(podcastPagesByDay(l)).toEqual({ [D1]: 15 })
  })

  it('an episode with no known length counts as 30 minutes', () => {
    expect(minutesByDay(addListen(undefined, 'p1', undefined, D1))).toEqual({ [D1]: NO_LENGTH_MINUTES })
    expect(minutesByDay(addListen(undefined, 'p1', 0, D1))).toEqual({ [D1]: NO_LENGTH_MINUTES })
  })

  it('an un-tick takes the minutes back from the day they were added; an unknown one takes nothing', () => {
    let l = addListen(undefined, 'abc', 45, D1)
    l = addListen(l, 'def', 20, D3)
    expect(takeListen(l, 'zzz')).toEqual(l)
    l = takeListen(l, 'abc')
    expect(minutesByDay(l)).toEqual({ [D3]: 20 })
    expect(takeListen(l, 'def')).toBeUndefined()
  })

  it('cleans what is saved', () => {
    expect(cleanListening(null)).toBeUndefined()
    expect(cleanListening({ s: 'nope', d: '0a' })).toBeUndefined()
    expect(cleanListening({ s: D1, d: '0a1' })).toBeUndefined()
    expect(cleanListening({ s: D1, d: '0000' })).toBeUndefined()
    expect(cleanListening({ s: D1, d: '0a', u: ['ok.0.a', 'bad'] })).toEqual({ s: D1, d: '0a', u: ['ok.0.a'] })
  })

  it('stays small: a year of listening every day is under a kilobyte', () => {
    let l
    for (let i = 0; i < 365; i++) l = addListen(l, `e${i.toString(36)}`, 40, addDays(D1, i))
    expect(JSON.stringify(l).length).toBeLessThan(1100)
  })

  it('rides with the treehouse on a Heard tap, and in the extras entry', () => {
    const x = withPodcasts({}, (l) => l, { add: 'abc', min: 30 }, D1)
    expect(minutesByDay(x.listen)).toEqual({ [D1]: 30 })
    expect(x.treehouse?.n).toBe(1)
    expect(cleanExtras(JSON.parse(JSON.stringify(extrasEntry(x, 2026))), 2026)).toEqual(x)
    const back = withPodcasts(x, (l) => l, { take: 'abc' }, D1)
    expect(back.listen).toBeUndefined()
    expect(back.treehouse).toBeUndefined()
  })
})

describe('podcast pages in 501', () => {
  const FROM = '2026-01-01'
  const history = (): DartsPages => {
    const out: DartsPages = {}
    for (let i = 1; i <= 28; i++) out[addDays(FROM, -i)] = { pages: 10, books: { old: 10 } }
    return out
  }

  it('count down her leg, never doubled on a darts night', () => {
    const by = withPodcastPages(history(), { [FROM]: 15 })
    const plain = play501(history(), [], { from: FROM, today: FROM })
    const g = play501(by, [], { from: FROM, today: FROM, isDartsNight: () => true })
    expect(plain.current.herLeft - g.current.herLeft).toBe(15)
  })

  it('count in her usual day, so The Bookworm keeps pace', () => {
    const podcastDays: Record<string, number> = {}
    for (let i = 1; i <= 28; i++) podcastDays[addDays(FROM, -i)] = 10
    expect(usualCalendarDay(withPodcastPages(history(), podcastDays), FROM)).toBe(20)
    expect(usualCalendarDay(history(), FROM)).toBe(10)
  })
})
