import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, bankCards, cardsKept, cleanPredict, newBracket, parseBank, playersOf, seasonOf, setName, setNickname, setPeople, setPick, setResult, tidyPredict, undoResult, withBracket } from './predict'
import type { Bracket, Predict } from './predict'
import { albumLine, albumOf, cleanTc, earnedLine, feltOf, mergeTc, nameParts, nextTag, seasonCards, seasonsOf, setTcSeason, swapIn, swapLine, tagText, tcSeason } from './cards'
import { demoPredict } from './predictDemo'
import { keepsHerData } from './predictMcp'
import { TOP32 } from './top32'

/** 🃏 Darts trading cards (T-0261): what counts, the album, the pile and swaps, banking when a bracket closes. */

const NAMES = ['Luke Littler', 'Ricky Evans', 'Gerwyn Price', 'Joe Bloggs', 'Ross Smith', 'Peter Wright', 'Luke Humphries', 'Zed Zebra']

/** An 8-player hand bracket: her pick (0) always the first player, Claude's (1) always the second; `win` picks the real winner per match. */
function bracket(start: string, win: (m: number, a: number, b: number) => number, upTo = 7): Bracket {
  let b = newBracket('w', start, { hand: true, size: 8 })
  b = NAMES.reduce((x, n, i) => setName(x, i, n), b)
  b = setPeople(b, ['Claude'])
  for (let m = 0; m < upTo; m++) {
    const [a, c] = playersOf(b, m)
    b = setPick(setPick(b, 0, m, a), 1, m, c)
    b = setResult(b, m, win(m, a, c), start)
  }
  return b
}
const predict = (open: Bracket[], extra: Partial<Predict> = {}): Predict => ({ ...EMPTY_PREDICT, at: 1, open, ...extra })

describe('seasons', () => {
  it('a season runs 1 Dec to 30 Nov and is named by its two years', () => {
    expect(seasonOf('2026-12-01')).toBe('2026/27')
    expect(seasonOf('2027-11-30')).toBe('2026/27')
    expect(seasonOf('2027-12-01')).toBe('2027/28')
    expect(seasonOf('2026-11-30')).toBe('2025/26')
  })
  it('the current season is always there; older ones only with cards', () => {
    expect(seasonsOf(EMPTY_PREDICT, '2026-12-24')).toEqual(['2026/27'])
    expect(seasonsOf(predict([], { cards: { '2026/27': 'Luke Littler*1' } }), '2027-12-05')).toEqual(['2027/28', '2026/27'])
  })
})

describe('what counts', () => {
  it('only her right picks make cards: a match only Claude called right gives none', () => {
    // matches 0 and 2: the first player (her pick) wins; 1 and 3: the second (Claude's pick)
    const b = bracket('2026-12-11', (m, a, c) => (m % 2 ? c : a), 4)
    const cards = seasonCards(predict([b]), '2026/27')
    expect(cards.map((c) => c.name)).toEqual(['Luke Littler', 'Ross Smith'])
    expect(cards[0].won?.label).toBe('Worlds · Quarter-finals · beat Ricky Evans')
  })
  it('a bracket starting before 1 Dec 2026 gives none', () => {
    const b = bracket('2026-11-20', (_m, a) => a)
    expect(seasonCards(predict([b]), '2025/26')).toEqual([])
    expect(seasonCards(predict([b]), '2026/27')).toEqual([])
  })
})

describe('the album', () => {
  // her picks all win: Littler (QF), Price (QF), Ross Smith (QF), Humphries (QF), Littler (SF), Ross Smith (SF), Littler (F)
  const p = predict([bracket('2026-12-11', (_m, a) => a)])
  it('opened cards fill top-32 spots and extra pages; repeats are doubles', () => {
    const a = albumOf(p, '2026/27', { n: 7, w: [] })
    expect(a.spots).toHaveLength(32)
    expect(a.spots[0].card?.earned).toBe(3)
    expect(a.spots[2].card?.name).toBe('Gerwyn Price')
    expect(a.spots[3].card?.name).toBe('Luke Humphries')
    expect(a.spots[6].card?.earned).toBe(2)
    expect(a.spots[1].card).toBeNull()
    expect(a.spots[1].name).toBe(TOP32.players[1][0])
    expect(a.doubles).toBe(3)
    expect(albumLine(a)).toBe('4 of 32 spots · 3 doubles')
    expect(earnedLine(a.spots[0].card!)).toBe('Earned 3 times this season')
  })
  it('the pack holds what is not opened yet, in order, and each flip says what the card is', () => {
    const a0 = albumOf(p, '2026/27', { n: 0, w: [] })
    expect(a0.pack).toHaveLength(7)
    expect(tagText(nextTag(p, a0)!)).toBe('New · spot #1')
    const a4 = albumOf(p, '2026/27', { n: 4, w: [] })
    expect(tagText(nextTag(p, a4)!)).toBe('Double · to the swap pile')
    expect(nextTag(p, albumOf(p, '2026/27', { n: 7, w: [] }))).toBeNull()
  })
  it('players outside the top 32 go on the extra pages, by surname', () => {
    const b = bracket('2026-12-11', (_m, _a, c) => c, 4)
    const her = { ...b, picks: [b.res.slice(), b.picks[1]] }
    const a = albumOf(predict([her]), '2026/27', { n: 4, w: [] })
    expect(a.extras.map((o) => o.name)).toEqual(['Joe Bloggs', 'Ricky Evans', 'Peter Wright', 'Zed Zebra'])
    expect(nextTag(predict([her]), albumOf(predict([her]), '2026/27', { n: 0, w: [] }))).toEqual({ kind: 'extra' })
  })
  it('a result undone takes its card away again', () => {
    const b = bracket('2026-12-11', (_m, a) => a)
    expect(seasonCards(predict([undoResult(b, 6)]), '2026/27')).toHaveLength(6)
  })
  it('the nickname comes from the bracket, the felt from the country', () => {
    let b = bracket('2026-12-11', (_m, a) => a)
    b = setNickname(b, 0, 'The Nuke')
    const a = albumOf(predict([b]), '2026/27', { n: 7, w: [] })
    expect(a.spots[0].card?.nick).toBe('The Nuke')
    expect(a.spots[0].card?.country).toBe('eng')
    expect(feltOf('nl')).not.toBe(feltOf(null))
    expect(nameParts('Dimitri Van den Bergh')).toEqual({ first: 'Dimitri', last: 'Van den Bergh' })
  })
})

describe('swaps', () => {
  const p = predict([bracket('2026-12-11', (_m, a) => a)])
  it('3 doubles buy a chosen missing top-32 card: it lands in its spot and the pile drops by 3', () => {
    const a = albumOf(p, '2026/27', { n: 7, w: [] })
    expect(swapLine(a).can).toBe(true)
    const after = swapIn(a, { n: 7, w: [] }, 2)
    expect(after.w).toEqual(['Gian van Veen'])
    const b = albumOf(p, '2026/27', after)
    expect(b.spots[1].card?.swapped).toBe(true)
    expect(b.doubles).toBe(0)
    expect(earnedLine(b.spots[1].card!)).toBe('Swapped in')
    expect(swapLine(b)).toEqual({ can: false, pile: 'Swap pile: empty. A second card of the same player lands here.', note: '' })
  })
  it('with fewer than 3 doubles no swap, and the line says why', () => {
    const a = albumOf(p, '2026/27', { n: 6, w: [] })
    expect(a.doubles).toBe(2)
    expect(swapLine(a)).toEqual({ can: false, pile: 'Swap pile: 2 doubles', note: '3 doubles make a swap: 1 more to go.' })
    expect(swapIn(a, { n: 6, w: [] }, 2)).toEqual({ n: 6, w: [] })
  })
  it('a filled spot cannot be swapped for', () => {
    const a = albumOf(p, '2026/27', { n: 7, w: [] })
    expect(swapIn(a, { n: 7, w: [] }, 1)).toEqual({ n: 7, w: [] })
  })
})

describe('cards stay after a bracket closes (the architect, 24 Dec 2026)', () => {
  it('archiving a bracket banks its cards: the album still has them, and the pack order keeps `n` right', () => {
    let b = bracket('2026-12-11', (_m, a) => a)
    b = setNickname(b, 0, 'The Nuke')
    const before = predict([b])
    const albumBefore = albumOf(before, '2026/27', { n: 5, w: [] })
    // two months later the tab is long gone: archive() keeps only the last 16 (here the whole small draw) and the score
    const after = tidyPredict(before, [], '2027-03-01', 'Hanna')
    expect(after.open).toEqual([])
    expect(after.kept).toHaveLength(1)
    expect(parseBank(after.cards?.['2026/27'])).toEqual([
      { name: 'Luke Littler', count: 3, nick: 'The Nuke' },
      { name: 'Gerwyn Price', count: 1, nick: null },
      { name: 'Ross Smith', count: 2, nick: null },
      { name: 'Luke Humphries', count: 1, nick: null },
    ])
    const albumAfter = albumOf(after, '2026/27', { n: 5, w: [] })
    expect(albumAfter.all).toHaveLength(albumBefore.all.length)
    expect(albumAfter.pack).toHaveLength(albumBefore.pack.length)
    expect(albumAfter.spots.filter((s) => s.card).length).toBeGreaterThanOrEqual(3)
    expect(albumAfter.spots[0].card?.nick).toBe('The Nuke')
    // and through the cleaner (device, server, the bracket MCP server's reads and writes)
    expect(cleanPredict(after).cards).toEqual(after.cards)
  })
  it('a bracket pushed out of the open list banks its cards too', () => {
    const open = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => bracket(d, (_m, a) => a, 1))
    const p = withBracket(predict(open), bracket('2026-12-05', (_m, a) => a, 1))
    expect(p.open).toHaveLength(4)
    expect(parseBank(p.cards?.['2026/27'])).toEqual([{ name: 'Luke Littler', count: 1, nick: null }])
    expect(seasonCards(p, '2026/27')).toHaveLength(5)
  })
  it('the bracket MCP server refuses a change that would lose banked cards', () => {
    const p = predict([], { cards: { '2026/27': 'Luke Littler*3' } })
    expect(keepsHerData(p, { ...p, cards: { '2026/27': 'Luke Littler*2' } }, '2026-12-24')).toBe('the banked trading cards')
    expect(keepsHerData(p, { ...p, cards: { '2026/27': 'Luke Littler*4|Ross Smith*1' } }, '2026-12-24')).toBeNull()
    expect(cardsKept(p, { ...p, cards: undefined })).toBe(false)
  })
  it('the bank keeps two seasons and stays short', () => {
    let cards: Record<string, string> | undefined
    for (const d of ['2026-12-11', '2027-12-11', '2028-12-11']) cards = bankCards(cards, bracket(d, (_m, a) => a))
    expect(Object.keys(cards!)).toEqual(['2027/28', '2028/29'])
    const many = Array.from({ length: 400 }, (_, i) => `Player Number ${i}*2*A Long Nickname Here`).join('|')
    expect(cleanPredict({ ...EMPTY_PREDICT, cards: { '2026/27': many } }).cards!['2026/27'].length).toBeLessThanOrEqual(3000)
  })
})

describe('saved: `tc`', () => {
  it('the cleaner keeps the two newest seasons, swaps only for the newest, and the newer copy wins as a whole', () => {
    const t = cleanTc({ at: 5, s: { '2025/26': { n: 3, w: ['A'] }, '2026/27': { n: 9, w: ['Luke Littler', 'luke  littler', 7] }, '2027/28': { n: 2, w: ['Rob Cross'] }, bad: { n: 1 } } })
    expect(t).toEqual({ at: 5, s: { '2026/27': { n: 9, w: [] }, '2027/28': { n: 2, w: ['Rob Cross'] } } })
    const newer = setTcSeason(t, '2027/28', { n: 3, w: [] }, 10)
    expect(mergeTc(t, newer)).toEqual(newer)
    expect(mergeTc(newer, t)).toEqual(newer)
    expect(tcSeason(undefined, '2026/27')).toEqual({ n: 0, w: [] })
    expect(cleanTc({ at: 1, s: {} })).toBeUndefined()
  })
})

describe('the demo (?bracket=demo)', () => {
  it('gives cards with doubles enough for a swap and players outside the top 32', () => {
    const p = demoPredict('2026-12-24')
    const season = seasonOf('2026-12-24')
    const a0 = albumOf(p, season, { n: 0, w: [] })
    expect(a0.pack.length).toBeGreaterThan(5)
    const a = albumOf(p, season, { n: a0.pack.length, w: [] })
    expect(a.doubles).toBeGreaterThanOrEqual(3)
    expect(swapLine(a).can).toBe(true)
    expect(a.extras.length).toBeGreaterThan(0)
    // the old Matchplay of last summer gives none
    expect(a.all.every((c) => !c.won || c.won.bracket.startsWith('w:'))).toBe(true)
  })
})
