import { describe, expect, it } from 'vitest'
import type { Episode, Podcast } from './store'
import {
  MAX_PODCASTS,
  PODCASTS_BUDGET,
  cleanPodcasts,
  compact,
  countStep,
  episodeState,
  feedUrlOk,
  hasNew,
  heardCount,
  heardUpTo,
  markHeard,
  markOpen,
  markSeen,
  markSkipped,
  openCount,
  upNext,
} from './store'
import { cleanExtras, extrasEntry, extrasOf } from '../extras'
import { cleanChallenges } from '../ownChallenges'

const eps: Episode[] = Array.from({ length: 10 }, (_, n) => ({ k: `e${n}`, t: `Episode ${n + 1}`, d: 1_700_000_000 + n * 86_400 }))
const pod = (x: Partial<Podcast> = {}): Podcast => ({ i: 'pabc123', n: 'My podcast', a: 123, ...x })

describe('podcasts: heard, skipped and Up next (Hanna, 5 December 2026)', () => {
  it('a new podcast has every episode open; Up next is the oldest in order, the newest when she picks newest first', () => {
    expect(openCount(pod(), eps)).toBe(10)
    expect(upNext(pod(), eps)?.k).toBe('e0')
    expect(upNext(pod({ o: 1 }), eps)?.k).toBe('e9')
  })

  it('"heard up to here" marks the back catalogue in one go and keeps it tiny', () => {
    const p = heardUpTo(pod(), eps[6], eps)
    expect(heardCount(p, eps)).toBe(7)
    expect(upNext(p, eps)?.k).toBe('e7')
    expect(p.t).toBeUndefined()
    expect(p.h).toBe(eps[6].d)
  })

  it('heard ticks in order join the run, so the saved podcast never grows', () => {
    let p = pod()
    for (const e of eps.slice(0, 5)) p = markHeard(p, e, eps)
    expect(p.h).toBe(eps[4].d)
    expect(p.t).toBeUndefined()
    expect(upNext(p, eps)?.k).toBe('e5')
  })

  it('newest first: single ticks stay single until they join up', () => {
    let p = pod({ o: 1 })
    p = markHeard(p, eps[9], eps)
    p = markHeard(p, eps[8], eps)
    expect(p.t).toEqual(['e9', 'e8'])
    expect(upNext(p, eps)?.k).toBe('e7')
    expect(heardCount(p, eps)).toBe(2)
  })

  it('a skipped episode leaves Up next and is never counted as heard, also inside the heard run', () => {
    let p = markSkipped(pod(), eps[0], eps)
    expect(upNext(p, eps)?.k).toBe('e1')
    p = markHeard(p, eps[1], eps)
    expect(p.h).toBe(eps[1].d)
    expect(episodeState(p, eps[0])).toBe('skipped')
    expect(heardCount(p, eps)).toBe(1)
  })

  it('undo inside the heard run: that one opens again, the later ones stay heard', () => {
    let p = heardUpTo(pod(), eps[5], eps)
    p = markOpen(p, eps[3], eps)
    expect(episodeState(p, eps[3])).toBe('new')
    expect(['e0', 'e1', 'e2', 'e4', 'e5'].every((k) => episodeState(p, eps.find((e) => e.k === k)!) === 'heard')).toBe(true)
    expect(upNext(p, eps)?.k).toBe('e3')
    // and ticking it again joins everything back up
    p = markHeard(p, eps[3], eps)
    expect(p.h).toBe(eps[5].d)
    expect(p.t).toBeUndefined()
  })

  it('undo of a skip opens it again', () => {
    const p = markOpen(markSkipped(pod(), eps[4], eps), eps[4], eps)
    expect(episodeState(p, eps[4])).toBe('new')
    expect(p.s).toBeUndefined()
  })

  it('compact never sweeps in an open episode published at the same second', () => {
    const same: Episode[] = [eps[0], { ...eps[1], d: eps[0].d }]
    const p = compact({ ...pod(), t: ['e0'] }, same)
    expect(episodeState(p, same[1])).toBe('new')
  })

  it('the light: only a newer episode she has not heard; looking at it puts it out', () => {
    const p = pod({ v: eps[8].d })
    expect(hasNew(p, eps)).toBe(true)
    expect(hasNew(markSeen(p, eps), eps)).toBe(false)
    expect(hasNew(markHeard(p, eps[9], eps), eps)).toBe(false)
    expect(hasNew(p, [])).toBe(false)
  })

  it('a hand counter counts up and down, never below zero', () => {
    const p: Podcast = { i: 'pabc123', n: 'Spotify only' }
    expect(heardCount(countStep(countStep(p, 1), 1), [])).toBe(2)
    expect(countStep(p, -1).c).toBeUndefined()
  })
})

describe('podcasts: saved safely in the extras', () => {
  it('only https feed links on a named host', () => {
    expect(feedUrlOk('https://www.patreon.com/rss/show?auth=abc123')).toBe(true)
    expect(feedUrlOk('http://feeds.example.com/x')).toBe(false)
    expect(feedUrlOk('https://localhost/feed')).toBe(false)
    expect(feedUrlOk('https://169.254.169.254/latest')).toBe(false)
    expect(feedUrlOk('https://[::1]/feed')).toBe(false)
    expect(feedUrlOk('https://user:pw@feeds.example.com/x')).toBe(false)
    expect(feedUrlOk('not a link')).toBe(false)
  })

  it('cleaning: bad entries dropped, at most 6, each once', () => {
    const list = Array.from({ length: 9 }, (_, n) => pod({ i: `pabcd${n}` }))
    const clean = cleanPodcasts([...list, list[0], { i: 'x', n: 'bad' }, null, { i: 'pzzzz1', n: '' }])!
    expect(clean).toHaveLength(MAX_PODCASTS)
    expect(cleanPodcasts([])).toBeUndefined()
    expect(cleanPodcasts([{ i: 'pzzzz1', n: 'Private', u: 'http://10.0.0.1/feed' }])).toEqual([{ i: 'pzzzz1', n: 'Private' }])
  })

  it('stays under its budget, the oldest single ticks going first', () => {
    const ticks = Array.from({ length: 60 }, (_, n) => `k${n.toString(36)}xxxx`.slice(0, 8))
    const list = Array.from({ length: 6 }, (_, n) => pod({ i: `pabcd${n}`, u: `https://feeds.example.com/${'x'.repeat(300)}`, a: undefined, t: ticks }))
    const clean = cleanPodcasts(list)!
    expect(new TextEncoder().encode(JSON.stringify(clean)).length).toBeLessThanOrEqual(PODCASTS_BUDGET)
    expect(clean).toHaveLength(6)
  })

  it('rides in the extras entry and survives the server\'s cleaning', () => {
    const podcasts = [heardUpTo(pod(), eps[3], eps), { i: 'pqqqq1', n: 'By hand', c: 4 }]
    const saved = cleanChallenges([extrasEntry({ podcasts }, 2026)])
    expect(extrasOf(saved).podcasts).toEqual(podcasts)
    expect(cleanExtras({ podcasts: 'nonsense' }, 2026).podcasts).toBeUndefined()
  })
})
