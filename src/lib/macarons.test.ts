import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { MACARON_W, PILE_HOLDS, STAGE_W, STAND_HOLDS, fillingOf, macaronOf, macaronsIn, mix, standOf } from './macarons'
import { shopYearList, sweetColour } from './sweetShop'
import { macaronDemoBooks } from './macaronDemo'

/** 🧁 The Macarons page (T-0266): a crocheted macaron per finished book, on a cake stand per year. */

const fin = (id: string, finished: string[], extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A. Writer'], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, pages: 250, finished, ...extra })

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255)
}

describe('the macarons of a year', () => {
  it('one per book finished that year, oldest first: a re-read in the same year is one macaron', () => {
    const books = [fin('Circe', ['2026-06-02']), fin('Hobbit', ['2026-07-14', '2026-02-01']), fin('Klara', ['2024-03-03']), fin('Unread', [])]
    expect(macaronsIn(books, 2026).map((m) => [m.book.id, m.day])).toEqual([
      ['Hobbit', '2026-02-01'],
      ['Circe', '2026-06-02'],
    ])
    expect(macaronsIn(books, 2025)).toEqual([])
  })

  it('the arrows go through the years with a finish (the Sweet shop’s year list)', () => {
    expect(shopYearList([fin('a', ['2024-01-01']), fin('b', ['2026-05-05'])], 2026)).toEqual([2024, 2026])
  })

  it('4 sizes by pages, an audiobook by its length, no length is the second size', () => {
    const size = (extra: Partial<Book>) => macaronOf(fin('x', ['2026-01-01'], { pages: undefined, ...extra }), '2026-01-01').size
    expect([size({ pages: 150 }), size({ pages: 260 }), size({ pages: 420 }), size({ pages: 610 })]).toEqual(['S', 'M', 'L', 'XL'])
    expect(size({})).toBe('M')
    expect(size({ minutes: 1200, formats: ['audiobook'] })).not.toBe('S')
    expect(size({ minutes: 60, formats: ['audiobook'] })).toBe('S')
    expect(MACARON_W.S < MACARON_W.M && MACARON_W.M < MACARON_W.L && MACARON_W.L < MACARON_W.XL).toBe(true)
  })

  it('shells in the cover colour, the middle ring paler and creamier; a pastel without a colour', () => {
    const m = macaronOf(fin('blue', ['2026-01-01'], { color: '#4f7cac' }), '2026-01-01')
    expect(m.shell).toBe(sweetColour(m.book))
    expect(m.filling).toBe(fillingOf(m.shell))
    expect(lum(m.filling)).toBeGreaterThan(lum(m.shell))
    // creamier: warmer than a plain lightening (more red than blue gained)
    expect(parseInt(m.filling.slice(1, 3), 16) - parseInt(m.shell.slice(1, 3), 16)).toBeGreaterThan(parseInt(m.filling.slice(5, 7), 16) - parseInt(m.shell.slice(5, 7), 16))
    expect(lum(m.edge)).toBeLessThan(lum(m.shell))
    const plain = macaronOf(fin('plain', ['2026-01-01'], { color: '' }), '2026-01-01')
    expect(plain.shell).toMatch(/^#[0-9a-f]{6}$/)
    expect(macaronOf(fin('plain', ['2026-01-01'], { color: '' }), '2026-01-01').shell).toBe(plain.shell)
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
  })

  it('a book in a series marked as a sleep read sparkles too (Hanna, 28 Dec)', () => {
    const books = [fin('s1', ['2026-03-01'], { series: 'Moon', seriesIndex: 1, sleepSeries: 'moon' }), fin('s2', ['2026-04-01'], { series: 'Moon', seriesIndex: 2 }), fin('d', ['2026-05-01'])]
    expect(macaronsIn(books, 2026).map((m) => [m.book.id, m.sleep])).toEqual([['s1', true], ['s2', true], ['d', false]])
  })

  it('flags a sleep read', () => {
    expect(macaronOf(fin('s', ['2026-01-01'], { sleepRead: true }), '2026-01-01').sleep).toBe(true)
    expect(macaronOf(fin('d', ['2026-01-01']), '2026-01-01').sleep).toBe(false)
  })
})

describe('the cake stand', () => {
  const year = (n: number) => macaronsIn(Array.from({ length: n }, (_, k) => fin(`b${k}`, [`2026-01-${String((k % 28) + 1).padStart(2, '0')}`], { title: `b${String(k).padStart(3, '0')}` })), 2026)

  it('fills the bottom plate first and works upwards, newest highest', () => {
    const stand = standOf(year(20))
    const tiers = stand.placed.map((p) => p.tier)
    expect(tiers).toEqual([...tiers].sort())
    expect(tiers[0]).toBe(0)
    expect(stand.placed.every((p) => p.where === 'tier')).toBe(true)
    expect(stand.placed[19].y).toBeLessThan(stand.placed[0].y)
  })

  it('on a plate the smaller macarons stand in front, so a small sleep read is never hidden behind a big one (UX send-back)', () => {
    const books = Array.from({ length: 10 }, (_, k) => fin(`p${k}`, [`2026-02-${String(k + 1).padStart(2, '0')}`], { pages: k === 3 ? 120 : 600, sleepRead: k === 3 }))
    const stand = standOf(macaronsIn(books, 2026))
    const small = stand.placed.find((p) => p.macaron.book.id === 'p3')!
    const front = Math.max(...stand.placed.map((p) => p.y))
    // the front row is the lower one on the plate (drawn later, in front)
    expect(small.y).toBeGreaterThan(front - 4)
    expect(stand.placed.indexOf(small)).toBeGreaterThan(6)
  })

  it('sits each macaron the same way every time (seeded by the book)', () => {
    expect(standOf(year(12))).toEqual(standOf(year(12)))
    const one = standOf(year(1)).placed[0]
    expect(Math.abs(one.tilt)).toBeLessThanOrEqual(9)
  })

  it('a big year heaps on the top plate and the newest spill onto the tablecloth, all within the page', () => {
    const n = STAND_HOLDS + PILE_HOLDS + 9
    const stand = standOf(year(n))
    const where = stand.placed.map((p) => p.where)
    expect(where.filter((w) => w === 'pile')).toHaveLength(PILE_HOLDS)
    expect(where.filter((w) => w === 'cloth')).toHaveLength(9)
    expect(where.slice(-9).every((w) => w === 'cloth')).toBe(true)
    const pile = stand.placed.filter((p) => p.where === 'pile')
    expect(Math.max(...pile.map((p) => p.y))).toBeLessThanOrEqual(stand.plates[2].y)
    expect(stand.placed.filter((p) => p.where === 'cloth').every((p) => p.y > stand.tableY)).toBe(true)
    for (const p of stand.placed) {
      expect(p.x - p.w / 2).toBeGreaterThanOrEqual(0)
      expect(p.x + p.w / 2).toBeLessThanOrEqual(STAGE_W)
      expect(p.y - p.w).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(stand.height)
    }
    expect(stand.height).toBeGreaterThan(standOf(year(5)).height)
  })

  it('an empty year is the empty stand', () => {
    const stand = standOf([])
    expect(stand.placed).toEqual([])
    expect(stand.plates).toHaveLength(3)
  })

  it('the big-year preview spills onto the cloth', () => {
    const stand = standOf(macaronsIn(macaronDemoBooks('macarons-big', 2026), 2026))
    expect(stand.placed.some((p) => p.where === 'cloth')).toBe(true)
  })
})
