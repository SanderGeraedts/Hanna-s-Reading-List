import { describe, expect, it } from 'vitest'
import { MAX_EDITIONS, MAX_EDITIONS_ROOM, UNLOCKS, bindBook, cleanBind, editionCode } from './bookbinding'
import type { Bind } from './bookbinding'
import { FRIENDS, MAX_ARG, MAX_NAME, MAX_POSTCARDS, MAX_POSTCARDS_ROOM, cleanPost, packPostcard } from './bookPost/store'
import type { Post } from './bookPost/store'
import { PREDICT_BUDGET } from './darts/predict'
import { byteSize } from './extras'
import { LEVELS_MAX } from './darts/levels'
import type { MatchLevels } from './darts/levels'
import { BATTLES_BUDGET } from './battles'
import { GUESS_BUDGET, guessBytes } from './predictYear'
import type { YearGuess } from './predictYear'
import { PICKS_BUDGET, PICKS_KEPT, picksBytes } from './sleepMonth'
import { NOOK_BUDGET, PIECE_COUNT, packCorner } from './nook'
import { SWAPS_MAX, TC_BUDGET, tcBytes } from './darts/cards'
import { ROOM_BUDGET, cleanRoom, mergeRoom, moveBack, moveIn, roomBytes, roomToSaveBack } from './gamesRoom'

/** Bookbinding and Book post in the `games` field (T-0171, D-0136): caps of 30, move-over, merge, size. */

const code = (i: number, old = true) =>
  editionCode({ key: i.toString(36).padStart(6, 'k'), colour: i % 17, look: i % 4, foil: i % 4, ribbon: i % 8, corner: i % 2, emblem: i % 6, ...(old && { old: '#a1b2c3' }) })
const bindOf = (n: number, s: number, from = 0): Bind => ({ s, n, u: 0, e: Array.from({ length: n }, (_, i) => code(from + i)) })
const card = (i: number) => packPostcard({ who: 'abcdefghijklmnop'[i % 16], paper: i % 16, ribbon: i % 6, stamp: i % 24, seal: i % 6, day: '2026-12-06', book: `b${String(i).padStart(7, '0')}` })
const postOf = (n: number, cards: number, from = 0): Post => ({ n, c: Array.from({ length: cards }, (_, i) => card(from + i)) })

describe('the caps (T-0171)', () => {
  it('the room keeps 30 special editions and 30 postcards; the extras entry still 12', () => {
    expect(MAX_EDITIONS_ROOM).toBe(30)
    expect(MAX_POSTCARDS_ROOM).toBe(30)
    const bind = bindOf(40, 5)
    expect(cleanBind(bind)!.e).toHaveLength(MAX_EDITIONS)
    expect(cleanBind(bind, MAX_EDITIONS_ROOM)!.e).toEqual(bind.e.slice(-30))
    const post = postOf(40, 40)
    expect(cleanPost(post)!.c).toHaveLength(MAX_POSTCARDS)
    expect(cleanPost(post, MAX_POSTCARDS_ROOM)!.c).toEqual(post.c!.slice(-30))
    const room = cleanRoom({ bind, post, predict: { x: 1 } })
    expect(room.bind!.e).toHaveLength(30)
    expect(room.post!.c).toHaveLength(30)
    expect(room).not.toHaveProperty('predict')
  })

  it('binding a 31st book in the room drops only the oldest', () => {
    const b = bindBook(bindOf(30, 5), 'a-new-book', { colour: 1, look: 0, foil: 0, ribbon: 0, corner: 0, emblem: 0 }, 10, MAX_EDITIONS_ROOM)
    expect(b.e).toHaveLength(30)
    expect(b.e[0]).toBe(code(1))
    // and in the extras entry still 12
    expect(bindBook(bindOf(12, 5), 'a-new-book', { colour: 1, look: 0, foil: 0, ribbon: 0, corner: 0, emblem: 0 }, 10).e).toHaveLength(12)
  })
})

describe('moving over from the extras entry', () => {
  it('nothing is lost: what only the extras hold comes into an empty room', () => {
    const extras = { bind: bindOf(12, 50), post: postOf(9, 9) }
    const room = moveIn({}, extras)
    expect(room.bind).toEqual(cleanBind(extras.bind, 30))
    expect(room.post).toEqual(cleanPost(extras.post, 30))
  })

  it('an old copy in the extras never beats newer games data', () => {
    const newer = { bind: bindOf(20, 200, 100), post: postOf(25, 25, 100) }
    const old = { bind: bindOf(12, 100), post: postOf(12, 12) }
    expect(moveIn(newer, old)).toEqual(cleanRoom(newer))
    expect(mergeRoom(old, newer)).toEqual(cleanRoom(newer))
    expect(roomToSaveBack(newer, old)).toBeUndefined()
  })

  it('names and Got its from the old Book post copy are kept', () => {
    const room = moveIn({ post: { n: 20, c: [card(1)] } }, { post: { n: 12, f: ['Fern', 'Puddle'], g: 4 } })
    expect(room.post).toMatchObject({ n: 20, f: ['Fern', 'Puddle'], g: 4 })
  })

  it('without the field (any more), the room goes back into the extras, newest 12', () => {
    const back = moveBack<{ treatEvery: number; bind?: Bind; post?: Post }>({ treatEvery: 5, bind: bindOf(3, 10) }, { bind: bindOf(30, 300), post: postOf(30, 30) })
    expect(back.treatEvery).toBe(5)
    expect(back.bind!.e).toEqual(bindOf(30, 300).e.slice(-12))
    expect(back.post!.c).toHaveLength(12)
  })
})

describe('two devices', () => {
  it('Bookbinding: the newest change wins as a whole, at a tie the one with more books rebound', () => {
    const phone = bindOf(25, 300)
    const laptop = bindOf(28, 200, 50)
    expect(mergeRoom({ bind: laptop }, { bind: phone }).bind).toEqual(cleanBind(phone, 30))
    expect(mergeRoom({ bind: phone }, { bind: laptop }).bind).toEqual(cleanBind(phone, 30))
    const more = { ...bindOf(29, 300), n: 40 }
    expect(mergeRoom({ bind: phone }, { bind: more }).bind!.n).toBe(40)
  })

  it('Book post: the copy with more parcels wins, its 30 postcards with it', () => {
    const phone = postOf(30, 30)
    const laptop = postOf(31, 30, 1)
    expect(mergeRoom({ post: phone }, { post: laptop }).post!.c).toEqual(laptop.c)
    expect(roomToSaveBack({ post: phone }, { post: laptop })).toEqual({ post: cleanPost(laptop, 30) })
  })
})

describe('size (T-0171 Done when)', () => {
  const pad = (s: string, n: number) => s.padEnd(n, 'x').slice(0, n)
  const FULLEST_BIND: Bind = { s: 9_999_999_999_999, n: 100_000, u: (1 << UNLOCKS.length) - 1, e: Array.from({ length: 30 }, (_, i) => code(i)), g: 31 }
  const FULLEST_POST: Post = {
    n: 999_999,
    k: 9_999_999,
    // emoji names: 4 bytes a character
    f: Array.from({ length: FRIENDS }, () => '🦊'.repeat(MAX_NAME)),
    w: ['ag' + pad('Fantasy', MAX_ARG), 'Bt' + pad('Enemies to lovers', MAX_ARG), 'fm' + pad('winter', MAX_ARG)],
    s: '2026-12-06',
    c: Array.from({ length: 30 }, (_, i) => card(i)),
    g: 15,
  }

  it('both games at their most stay inside the room budget', () => {
    const room = cleanRoom({ bind: FULLEST_BIND, post: FULLEST_POST })
    expect(room.bind!.e).toHaveLength(30)
    expect(room.post!.c).toHaveLength(30)
    expect(roomBytes(room)).toBeLessThan(ROOM_BUDGET)
  })

  it('with her match levels at their most (T-0207) the room still fits its budget, and so does the whole field', () => {
    const lv: MatchLevels = { a: 9_999_999_999_999, s: 999_999, x: 'h'.repeat(LEVELS_MAX + 50) }
    const room = cleanRoom({ bind: FULLEST_BIND, post: FULLEST_POST, lv })
    expect(room.lv!.x).toHaveLength(LEVELS_MAX)
    expect(byteSize(room.lv)).toBeLessThan(1300)
    const bytes = roomBytes(room)
    // 3,502 of 4,096 bytes (the levels 1,238) on 13 December 2026
    expect(bytes).toBeLessThan(ROOM_BUDGET)
    // the brackets may take 31 kB since D-0139: brackets and room together stay far under the 64 kB field
    expect(byteSize({ predict: 'p'.repeat(PREDICT_BUDGET), ...room })).toBeLessThan(40 * 1024)
  })

  it('with Bookish Battles at its most (T-0228) the room fits its 5 kB budget, and brackets plus room stay under 40 kB', () => {
    const lv: MatchLevels = { a: 9_999_999_999_999, s: 999_999, x: 'h'.repeat(LEVELS_MAX + 50) }
    const long = '🦊'.repeat(200)
    const bb = {
      at: Number.MAX_SAFE_INTEGER,
      st: '2026-12-17',
      h: [4, 5, 7],
      lv: [5, 5, 5, 5],
      o: 7,
      rs: '2026-12-14',
      n: 19,
      w: '2026-12-17',
      r: '2026-12-17',
      f: { h: 999, c: 9999, t: 999, e: 255, u: 7, l: [long, long, long, long] },
      wd: Array.from({ length: 30 }, () => '2026-12-17'),
      hi: 1,
    }
    const room = cleanRoom({ bind: FULLEST_BIND, post: FULLEST_POST, lv, bb })
    expect(room.bb).toBeDefined()
    expect(room.bb!.f!.l).toHaveLength(3)
    expect(byteSize(room.bb)).toBeLessThan(BATTLES_BUDGET)
    expect(ROOM_BUDGET).toBe(8 * 1024)
    expect(roomBytes(room)).toBeLessThan(ROOM_BUDGET)
    expect(byteSize({ predict: 'p'.repeat(PREDICT_BUDGET), ...room })).toBeLessThan(40 * 1024)
    // the newest copy of the battles wins, whichever side it is on
    const older = { ...room.bb!, at: 5, n: 2 }
    expect(mergeRoom({ bb: older }, { bb: room.bb }).bb).toEqual(room.bb)
    expect(mergeRoom({ bb: room.bb }, { bb: older }).bb).toEqual(room.bb)
    // and the other games are untouched by it
    expect(cleanRoom({ bind: FULLEST_BIND, bb }).bind).toEqual(cleanRoom({ bind: FULLEST_BIND }).bind)
  })


  it('the fullest room fits: every key at its most, the year guesses (T-0253), the sleep reads of the month (T-0258) and the Reading nook (T-0254) too', () => {
    const lv: MatchLevels = { a: 9_999_999_999_999, s: 999_999, x: 'h'.repeat(LEVELS_MAX + 50) }
    const long = '🦊'.repeat(200)
    const bb = { at: Number.MAX_SAFE_INTEGER, st: '2026-12-17', h: [4, 5, 7], lv: [5, 5, 5, 5], o: 7, rs: '2026-12-14', n: 19, w: '2026-12-17', r: '2026-12-17', f: { h: 999, c: 9999, t: 999, e: 255, u: 7, l: [long, long, long, long] }, wd: Array.from({ length: 30 }, () => '2026-12-17'), hi: 1 }
    const big: YearGuess = { s: 999, m: 12, f: 999, p: 999, sealed: Number.MAX_SAFE_INTEGER, made: '2099-01-14', peek: Number.MAX_SAFE_INTEGER, at: Number.MAX_SAFE_INTEGER }
    const guess = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [String(2027 + i), big]))
    const all = Array.from({ length: PIECE_COUNT }, (_, i) => i)
    const full = packCorner({ kept: all, spots: Array.from({ length: 12 }, (_, s) => s * 5 + 4) })
    const nook = { at: Number.MAX_SAFE_INTEGER, y: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [String(2027 + i), full])) }
    const p = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`${2027 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, crypto.randomUUID()]))
    // 🃏 the trading cards at their most (T-0261): 3 seasons given (2 kept), 40 swap names of 40 characters
    // given; the newest season keeps 32 of 30 characters (the Design's fallback), the older one only its count.
    // Measured worst: tc 1,142 bytes, the fullest room 7,465 bytes (8,192 allowed)
    const swapNames = (s: number, c = 'x') => Array.from({ length: 40 }, (_, i) => `${String(i).padStart(2, '0')}${String.fromCharCode(65 + s)}${c.repeat(37)}`)
    const tc = { at: Number.MAX_SAFE_INTEGER, s: Object.fromEntries(['2026/27', '2027/28', '2028/29'].map((k, s) => [k, { n: 99_999, w: swapNames(s) }])) }
    const room = cleanRoom({ bind: FULLEST_BIND, post: FULLEST_POST, lv, bb, guess, nook, sm: { p, at: Number.MAX_SAFE_INTEGER }, tc })
    expect(Object.keys(room.tc!.s)).toEqual(['2027/28', '2028/29'])
    expect(room.tc!.s['2027/28'].w).toEqual([])
    expect(room.tc!.s['2028/29'].w).toHaveLength(SWAPS_MAX)
    expect(tcBytes(room.tc)).toBeLessThanOrEqual(TC_BUDGET)
    // accented names (2 bytes a letter) are cut to the budget too
    expect(tcBytes(cleanRoom({ tc: { ...tc, s: { '2028/29': { n: 99_999, w: swapNames(0, 'é') } } } }).tc)).toBeLessThanOrEqual(TC_BUDGET)
    expect(Object.keys(room.sm!.p)).toHaveLength(PICKS_KEPT)
    expect(picksBytes(room.sm)).toBeLessThan(PICKS_BUDGET)
    expect(guessBytes(room.guess)).toBeLessThan(GUESS_BUDGET)
    expect(byteSize(room.guess)).toBeLessThan(GUESS_BUDGET)
    expect(byteSize(room.nook)).toBeLessThanOrEqual(NOOK_BUDGET)
    expect(ROOM_BUDGET).toBe(8 * 1024)
    expect(roomBytes(room)).toBeLessThan(ROOM_BUDGET)
    // brackets and the fullest room together stay far under the 64 kB field
    expect(byteSize({ predict: 'p'.repeat(PREDICT_BUDGET), ...room })).toBeLessThan(40 * 1024)
    // the nook merges by its own rule and leaves the other keys alone
    expect(mergeRoom({ bind: FULLEST_BIND }, { nook }).bind).toEqual(cleanRoom({ bind: FULLEST_BIND }).bind)
    expect(mergeRoom({ bind: FULLEST_BIND }, { nook }).nook).toEqual(room.nook)
  })

  it('the whole games field (brackets at their 31 kB most (D-0139), both games at their most) stays well under 64 kB', () => {
    const games = { predict: 'p'.repeat(PREDICT_BUDGET), ...cleanRoom({ bind: FULLEST_BIND, post: FULLEST_POST }) }
    const bytes = byteSize(games)
    expect(bytes).toBeLessThan(PREDICT_BUDGET + ROOM_BUDGET + 100)
    expect(bytes).toBeLessThan(40 * 1024)
  })
})
