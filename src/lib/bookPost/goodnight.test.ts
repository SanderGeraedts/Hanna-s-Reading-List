import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { cleanRoom, roomBytes } from '../gamesRoom'
import { FRIENDS_AT_START, MAX_POSTCARDS_ROOM, cleanPost, packPostcard, unpackPostcard } from './store'
import type { Post } from './store'
import { senderOf } from './wishes'
import { GOODNIGHT_FROM, NIGHT_WISHES, albumCards, goodnightCards, mondayOf, sleepNights, thisWeeksGoodnight } from './goodnight'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#cc4466', status: 'reading', addedAt: 0, ...extra })
const sleep = new Set(['s1', 's2'])

describe('goodnight postcards (T-0225)', () => {
  it('weeks start on Monday', () => {
    expect(mondayOf('2026-12-14')).toBe('2026-12-14')
    expect(mondayOf('2026-12-17')).toBe('2026-12-14')
    expect(mondayOf('2026-12-20')).toBe('2026-12-14')
    expect(mondayOf('2026-12-21')).toBe('2026-12-21')
    expect(mondayOf('2027-01-01')).toBe('2026-12-28')
  })

  it('counts only her sleep reads: their logged nights and finish days', () => {
    const books = [
      book('s1', { readingLog: { '2026-12-15': 0.1, '2026-12-16': 0 } }),
      book('s2', { finished: ['2026-12-19'] }),
      book('a1', { readingLog: { '2026-12-14': 0.5 } }),
    ]
    expect(sleepNights(books, sleep)).toEqual(['2026-12-15', '2026-12-19'])
  })

  it('brings one card a week, dated to its first sleep read, from the week she asked for them on, newest first', () => {
    const books = [
      book('s1', { readingLog: { '2026-12-01': 0.1, '2026-12-16': 0.1, '2026-12-15': 0.1, '2026-12-22': 0.1, '2026-12-23': 0.1 } }),
      book('s2', { readingLog: { '2026-12-14': 0.05 } }),
      book('a1', { readingLog: { '2026-12-29': 0.5 } }),
    ]
    const cards = goodnightCards(books, sleep, undefined, '2026-12-30')
    expect(cards.map((c) => [c.week, c.day])).toEqual([
      ['2026-12-21', '2026-12-22'],
      ['2026-12-14', '2026-12-14'],
    ])
    expect(GOODNIGHT_FROM).toBe('2026-12-14')
    // nothing from before the start, and nothing from the future
    expect(goodnightCards(books, sleep, undefined, '2026-12-21')).toHaveLength(1)
    expect(goodnightCards(books, new Set(), undefined, '2026-12-30')).toEqual([])
  })

  it('is sent by a post friend who has written, with a night wish, the same on every device', () => {
    const books = [book('s1', { readingLog: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [new Date(Date.UTC(2026, 11, 14 + i * 7)).toISOString().slice(0, 10), 0.1])) })]
    const today = '2027-12-31'
    const early = goodnightCards(books, sleep, undefined, today)
    expect(early).toHaveLength(MAX_POSTCARDS_ROOM)
    for (const c of early) {
      expect('0123'.includes(c.who)).toBe(true)
      expect(NIGHT_WISHES[c.wish]).toBeTruthy()
      expect(senderOf(c.who, undefined)).not.toBeNull()
    }
    // the four friends from the start all send some
    expect(new Set(early.map((c) => c.who)).size).toBe(FRIENDS_AT_START)
    expect(goodnightCards(books, sleep, undefined, today)).toEqual(early)
  })

  it('never changes the sender of a card as she posts more parcels (sent back by the tester)', () => {
    const books = [book('s1', { readingLog: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [new Date(Date.UTC(2026, 11, 14 + i * 7)).toISOString().slice(0, 10), 0.1])) })]
    const today = '2027-12-31'
    const senders = (n: number) => goodnightCards(books, sleep, { n }, today).map((c) => `${c.week}:${c.who}`)
    const before = senders(0)
    for (const n of [1, 3, 7, 12, 45, 999]) expect(senders(n)).toEqual(before)
    // a card from an earlier week keeps its sender once more weeks and parcels follow
    const short = [book('s1', { readingLog: { '2026-12-15': 0.1, '2026-12-22': 0.1, '2027-01-26': 0.1 } })]
    const then = goodnightCards(short, sleep, { n: 0 }, '2026-12-23')
    const now = goodnightCards(short, sleep, { n: 999 }, '2027-02-01')
    expect(now.slice(1).map((c) => c.who)).toEqual(then.map((c) => c.who))
  })

  it("pins this week's card on the corkboard, and none before the week's first sleep read", () => {
    const books = [book('s1', { readingLog: { '2026-12-16': 0.1 } })]
    expect(thisWeeksGoodnight(goodnightCards(books, sleep, undefined, '2026-12-15'), '2026-12-15')).toBeUndefined()
    expect(thisWeeksGoodnight(goodnightCards(books, sleep, undefined, '2026-12-17'), '2026-12-17')?.day).toBe('2026-12-16')
    expect(thisWeeksGoodnight(goodnightCards(books, sleep, undefined, '2026-12-22'), '2026-12-22')).toBeUndefined()
  })

  it('goes in the album with her thank-you postcards, newest first, the newest 30 in all', () => {
    const thanks = (day: string, i: number) => packPostcard({ who: '1', paper: 0, ribbon: 0, stamp: 0, seal: 0, day, book: `bk${i}` })
    const t = ['2026-12-13', '2026-12-16', '2026-12-16'].map((d, i) => ({ packed: thanks(d, i), day: d }))
    const g = goodnightCards([book('s1', { readingLog: { '2026-12-16': 0.1, '2026-12-21': 0.1 } })], sleep, undefined, '2026-12-22')
    const all = albumCards(t, g)
    expect(all.map((c) => (c.kind === 'thanks' ? `t${c.packed.slice(-1)}` : `g${c.day}`))).toEqual(['g2026-12-21', 't2', 't1', 'g2026-12-16', 't0'])
    expect(albumCards(t, g, 2)).toHaveLength(2)
  })

  it('saves nothing: her saved postcards and the games room stay exactly as they are', () => {
    const post: Post = { n: 7, c: [packPostcard({ who: '2', paper: 1, ribbon: 0, stamp: 3, seal: 1, day: '2026-12-10', book: 'abcdefgh' })] }
    const room = cleanRoom({ post })
    const before = roomBytes(room)
    const frozen = JSON.stringify(post)
    goodnightCards([book('s1', { readingLog: { '2026-12-16': 0.1 } })], sleep, post, '2026-12-17')
    expect(JSON.stringify(post)).toBe(frozen)
    expect(cleanPost(post, MAX_POSTCARDS_ROOM)).toEqual(post)
    expect(roomBytes(cleanRoom({ post }))).toBe(before)
    expect(unpackPostcard(post.c![0])?.day).toBe('2026-12-10')
  })
})
