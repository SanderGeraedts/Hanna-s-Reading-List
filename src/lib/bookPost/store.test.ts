import { describe, expect, it } from 'vitest'
import {
  ALL,
  AT_START,
  MAX_POSTCARDS,
  canSwap,
  cleanPost,
  complete,
  doneLines,
  friendsArrived,
  friendsToName,
  gotIt,
  mergePost,
  newFriendsWaiting,
  packPostcard,
  postToSaveBack,
  unlocked,
  unlockedBy,
  unpackPostcard,
} from './store'
import type { Post } from './store'
import { FRIEND_LIST, PAPERS, RIBBONS, SEALS, SEASON_PAPERS, STAMPS } from './catalog'
import { cleanExtras, extrasEntry } from '../extras'

const names = (n: number) => Array.from({ length: n }, (_, i) => `Friend${i}`)

describe('the lists (Hanna, 5 Dec 2026)', () => {
  it('16 friends, 24 stamps, 10 papers plus the season’s, 6 ribbons, 6 wax colours', () => {
    expect(FRIEND_LIST.map((f) => f.animal)).toEqual(['fox', 'duck', 'bear', 'cat', 'squirrel', 'deer', 'raccoon', 'frog', 'puffin', 'otter', 'crab', 'turtle', 'sheep', 'pig', 'goat', 'hen'])
    expect(STAMPS).toHaveLength(ALL.stamp)
    expect(PAPERS).toHaveLength(ALL.paper)
    expect(RIBBONS).toHaveLength(ALL.ribbon)
    expect(SEALS).toHaveLength(6)
    expect(SEASON_PAPERS).toHaveLength(6)
    expect(PAPERS[0].name).toBe('kraft')
    expect(RIBBONS[0].name).toBe('twine')
    expect(new Set(STAMPS.map((s) => s.theme))).toEqual(new Set(['flower', 'bird', 'book', 'season', 'village']))
  })
})

describe('friend arrivals', () => {
  it('fox, duck, bear and cat from the start; a new friend every 3 parcels; all 16 after 36', () => {
    expect(friendsArrived(0)).toBe(4)
    expect(friendsArrived(2)).toBe(4)
    expect(friendsArrived(3)).toBe(5)
    expect(friendsArrived(35)).toBe(15)
    expect(friendsArrived(36)).toBe(16)
    expect(friendsArrived(500)).toBe(16)
  })
  it('a friend waits for a name; only a new one (after the first four) puts a dot out', () => {
    expect(friendsToName(undefined)).toBe(4)
    expect(newFriendsWaiting(undefined)).toBe(0)
    expect(newFriendsWaiting({ n: 3, f: names(4) })).toBe(1)
    expect(friendsToName({ n: 3, f: names(4) })).toBe(1)
    expect(newFriendsWaiting({ n: 3, f: names(5) })).toBe(0)
    expect(newFriendsWaiting({ n: 6, f: names(2) })).toBe(2)
  })
})

describe('unlock turns: every second parcel one new thing, stamp, paper, ribbon in turn', () => {
  it('starts with kraft and 2 papers, twine and 4 stamps', () => {
    expect(unlocked(0)).toEqual(AT_START)
    expect(unlocked(1)).toEqual(AT_START)
  })
  it('takes turns', () => {
    expect(unlockedBy(1)).toBeNull()
    expect(unlockedBy(2)).toEqual({ kind: 'stamp', index: 4 })
    expect(unlockedBy(3)).toBeNull()
    expect(unlockedBy(4)).toEqual({ kind: 'paper', index: 3 })
    expect(unlockedBy(6)).toEqual({ kind: 'ribbon', index: 1 })
    expect(unlockedBy(8)).toEqual({ kind: 'stamp', index: 5 })
  })
  it('skips a full collection and has everything after 64 parcels', () => {
    expect(unlocked(62)).not.toEqual(ALL)
    expect(unlocked(64)).toEqual(ALL)
    expect(unlocked(1000)).toEqual(ALL)
    expect(unlockedBy(66)).toBeNull()
    // ribbons are full first; then stamps and papers keep taking turns
    expect(unlocked(30).ribbon).toBe(6)
    expect(unlockedBy(32)?.kind).not.toBe('ribbon')
  })
})

describe('collections and the Got it lines', () => {
  it('a line for each complete collection, until she taps Got it', () => {
    expect(doneLines({ n: 10 })).toEqual([])
    const full: Post = { n: 64, f: names(16) }
    expect(complete(full)).toEqual({ friends: true, stamps: true, papers: true, ribbons: true })
    expect(doneLines(full).map((l) => l.id)).toEqual(['friends', 'stamps', 'papers', 'ribbons'])
    expect(doneLines(full)[1].text).toBe('🎉 Every stamp in Book post collected, time to ask for a new batch')
    const after = gotIt(full, 'stamps')
    expect(after.g).toBe(2)
    expect(doneLines(after).map((l) => l.id)).toEqual(['friends', 'papers', 'ribbons'])
    expect(cleanPost(after)?.g).toBe(2)
    // ribbons are complete after 30 parcels
    expect(doneLines({ n: 30, f: names(4) }).map((l) => l.id)).toEqual(['ribbons'])
  })
})

describe('swap a wish: once a day', () => {
  it('only when she hasn’t swapped today', () => {
    expect(canSwap(undefined, '2026-12-05')).toBe(true)
    expect(canSwap({ n: 0, s: '2026-12-05' }, '2026-12-05')).toBe(false)
    expect(canSwap({ n: 0, s: '2026-12-04' }, '2026-12-05')).toBe(true)
  })
})

describe('postcards, packed small', () => {
  it('round-trips', () => {
    const card = { who: 'h', paper: 13, ribbon: 5, stamp: 23, seal: 4, day: '2026-12-05', book: 'abcdefghijkl' }
    const s = packPostcard(card)
    expect(s.length).toBeLessThanOrEqual(16)
    expect(unpackPostcard(s)).toEqual({ ...card, book: 'abcdefgh' })
    expect(unpackPostcard('nonsense')).toBeNull()
  })
})

describe('saved data cleaning', () => {
  it('keeps what is good, drops the rest, keeps the newest 12 postcards', () => {
    const card = (d: number) => packPostcard({ who: '1', paper: 0, ribbon: 0, stamp: 0, seal: 0, day: `2026-12-${String((d % 28) + 1).padStart(2, '0')}`, book: `b${d}` })
    const cards = Array.from({ length: 40 }, (_, i) => card(i))
    const raw = { n: 12, k: 15, f: ['  Rusty ', 'A name that is far too long to keep', '', 'after a gap'], w: ['0sx', '!!', '1gFantasy', '2x', '3x'], s: '2026-12-05', c: [...cards, 'junk'], g: 99, extra: 1 }
    const p = cleanPost(raw)!
    expect(p.n).toBe(12)
    expect(MAX_POSTCARDS).toBe(12)
    expect(p.f).toEqual(['Rusty', 'A name that'])
    expect(p.w).toEqual(['0sx', '1gFantasy', '2x'])
    expect(p.c).toHaveLength(MAX_POSTCARDS)
    expect(p.c![MAX_POSTCARDS - 1]).toBe(cards[39])
    expect(p.g).toBeUndefined()
    expect(cleanPost({})).toBeUndefined()
    expect(cleanPost('x')).toBeUndefined()
    expect(cleanPost([])).toBeUndefined()
  })
  it('merges phone and computer: more parcels wins, names and Got its from both', () => {
    const a: Post = { n: 5, f: ['A', 'B', 'C', 'D', 'E'], g: 1, s: '2026-12-04' }
    const b: Post = { n: 7, f: ['A2', 'B2', 'C2', 'D2'], g: 2, s: '2026-12-01', c: [packPostcard({ who: '1', paper: 0, ribbon: 0, stamp: 0, seal: 0, day: '2026-12-05', book: 'x' })] }
    const m = mergePost(a, b)!
    expect(m.n).toBe(7)
    expect(m.f).toEqual(['A2', 'B2', 'C2', 'D2', 'E'])
    expect(m.g).toBe(3)
    expect(m.s).toBe('2026-12-04')
    expect(m.c).toHaveLength(1)
    expect(postToSaveBack(b, a)).toEqual(m)
    expect(postToSaveBack(m, b)).toBeUndefined()
  })
  it('rides in the extras entry', () => {
    const post: Post = { n: 3, f: ['Rusty'], w: ['0s'] }
    const back = cleanExtras(extrasEntry({ post }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(back.post).toEqual(post)
  })
})
