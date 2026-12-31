import { describe, expect, it } from 'vitest'
import { DECOR_ROOM, MUG, currentBook, fireLit, framedFavourites, mugSpot, mugState } from './cosyRoom'
import { windowView } from './weather'
import type { Weather } from './weather'
import { DECOR, computeLayout, fitShelf, footprint } from './shelfLayout'
import type { Book } from './library'
import { dutch } from './dutchTime.fixture'

/** The cosy book room (T-0144, D-0111 §3–§5). */

const book = (id: string, extra: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], color: '#7b2d26', status: 'want', addedAt: 1_700_000_000_000, ...extra }) as Book

const town = { name: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }
const local = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h, 0, 0)
const weather = (now: Date, tempC: number): Weather => ({ sky: 'cloudy', day: true, tempC, at: now.getTime() })

describe('fireplace', () => {
  const lit = (now: Date, o: { window?: boolean; town?: boolean; tempC?: number } = {}) => {
    const w = o.tempC === undefined ? null : weather(now, o.tempC)
    const view = windowView({ town: o.town ? town : undefined, weather: w, now })
    return fireLit({ now, weatherWindow: o.window ?? true, view })
  }

  it('20 November 20:00 → lit', () => expect(lit(dutch(2026, 11, 20, 20))).toBe(true))
  it('20 July 20:00 → unlit', () => expect(lit(dutch(2026, 7, 20, 20))).toBe(false))
  it('20 July 14:00 with the window on, a town and 5 °C → lit', () => expect(lit(dutch(2026, 7, 20, 14), { town: true, tempC: 5 })).toBe(true))
  it('the same with the window off → unlit', () => expect(lit(dutch(2026, 7, 20, 14), { window: false, town: true, tempC: 5 })).toBe(false))
  it('20 January 10:00, 12 °C → unlit', () => expect(lit(dutch(2026, 1, 20, 10), { town: true, tempC: 12 })).toBe(false))
  it('it burns until it is light, not until a fixed hour (D-0168)', () => {
    expect(lit(dutch(2026, 11, 20, 7))).toBe(true)
    expect(lit(dutch(2026, 11, 20, 9))).toBe(false)
    expect(lit(dutch(2026, 9, 5, 19))).toBe(false)
    expect(lit(dutch(2026, 9, 5, 21))).toBe(true)
    expect(lit(dutch(2026, 12, 20, 17))).toBe(true)
  })
  it('a cold town without fresh weather lights nothing by day', () => {
    const now = dutch(2026, 7, 20, 14)
    const stale = { ...weather(now, 2), at: now.getTime() - 4 * 3600_000 }
    expect(fireLit({ now, weatherWindow: true, view: windowView({ town, weather: stale, now }) })).toBe(false)
  })
})

describe('mug', () => {
  it('15 January 20:00 → hot chocolate, steaming', () => expect(mugState(dutch(2027, 1, 15, 20))).toEqual({ drink: 'chocolate', steam: 1 }))
  it('15 January 10:00 → tea, no steam', () => expect(mugState(dutch(2027, 1, 15, 10))).toEqual({ drink: 'tea', steam: 0 }))
  it('15 July: tea, steaming from when it is dark (D-0168)', () => {
    expect(mugState(dutch(2026, 7, 15, 20))).toEqual({ drink: 'tea', steam: 0 })
    expect(mugState(dutch(2026, 7, 15, 23))).toEqual({ drink: 'tea', steam: 1 })
  })
  it('the steam comes gently, never in one step (T-0314)', () => {
    for (const [y, m, d] of [[2026, 7, 15], [2026, 10, 14], [2027, 1, 15]] as const) {
      const steam = Array.from({ length: 24 * 60 }, (_, i) => mugState(dutch(y, m, d, 0, i)).steam)
      expect(Math.max(...steam.slice(1).map((s, i) => Math.abs(s - steam[i])))).toBeLessThan(0.15)
      expect(steam.some((s) => s > 0.3 && s < 0.7)).toBe(true)
    }
  })

  it('the current book is the most recently started book she is reading', () => {
    const books = [
      book('old', { status: 'reading', started: ['2026-10-01'] }),
      book('new', { status: 'reading', started: ['2025-01-01', '2026-11-20'] }),
      book('done', { status: 'read', started: ['2026-11-28'] }),
      book('paused', { status: 'paused', started: ['2026-11-27'] }),
    ]
    expect(currentBook(books)?.id).toBe('new')
  })

  it('never a sleep read, not even when nothing else is open (Hanna, 3 December 2026)', () => {
    const sleep = new Set(['sleepy'])
    const awake = book('awake', { status: 'reading', started: ['2026-10-01'] })
    const sleepy = book('sleepy', { status: 'reading', started: ['2026-11-25'], sleepRead: true })
    expect(currentBook([awake, sleepy], sleep)?.id).toBe('awake')
    expect(currentBook([sleepy], sleep)).toBeUndefined()
  })

  it('no current book → the fallback spot', () => {
    const books = [book('a', { status: 'read' }), book('b')]
    expect(currentBook(books)).toBeUndefined()
    const layout = computeLayout(books, { innerWidth: 1.6, minRows: 3 }, new Map(), [])
    expect(mugSpot(layout, undefined).kind).toBe('fallback')
  })

  it('stands in the free space of the current book’s row, never on a book', () => {
    const books = Array.from({ length: 6 }, (_, i) => book(`b${i}`, { status: i === 2 ? 'reading' : 'want' }))
    const layout = computeLayout(books, { innerWidth: 1.6, minRows: 3 }, new Map(), [])
    const spot = mugSpot(layout, 'b2')
    expect(spot.kind).toBe('shelf')
    const slot = layout.slots.get('b2')!
    expect(spot.y).toBeLessThan(slot.y)
    // right of the last book in that row
    const ends = [...layout.slots.values()].filter((s) => s.row === slot.row).map((s) => s.x)
    expect(spot.x).toBeGreaterThan(Math.max(...ends))
  })
})

describe('frames', () => {
  const rated = (ratings: number[]) => ratings.map((rating, i) => book(`r${i}`, { status: 'read', rating }))

  it('five books rated 5, 4½, 4½, 4, 3 → three frames from the 4½–5 books', () => {
    const picks = framedFavourites(rated([5, 4.5, 4.5, 4, 3]), local(2026, 11, 29, 12))
    expect(picks).toHaveLength(3)
    expect(picks.every((b) => b.rating! >= 4.5)).toBe(true)
  })

  it('two books rated 4½ and 4 → two frames', () => {
    expect(framedFavourites(rated([4.5, 4]), local(2026, 11, 29, 12))).toHaveLength(2)
  })

  it('no rated books → none', () => {
    expect(framedFavourites([book('a'), book('b', { status: 'read' })], local(2026, 11, 29, 12))).toEqual([])
  })

  it('the same date gives the same picks, and different dates over a month give more than one set', () => {
    const books = rated([5, 5, 4.5, 5, 4.5, 5, 4.5, 3])
    const key = (d: Date) => framedFavourites(books, d).map((b) => b.id).join(',')
    expect(key(local(2026, 11, 29, 8))).toBe(key(local(2026, 11, 29, 22)))
    expect(key(local(2026, 11, 29, 8))).toBe(key(local(2026, 11, 29, 8)))
    const sets = new Set(Array.from({ length: 30 }, (_, i) => key(local(2026, 11, 1 + i, 12))))
    expect(sets.size).toBeGreaterThan(1)
  })

  it('never frames a wish', () => {
    const books = [...rated([5, 5]), book('w', { wish: true, rating: 5 })]
    expect(framedFavourites(books, local(2026, 11, 29, 12)).map((b) => b.id)).not.toContain('w')
  })
})

/**
 * A bookcase with no free space on any shelf. Since the computer's case keeps its width and grows
 * a shelf when one is needed (D-0134), a fixed 150 books no longer fill every shelf: the shelf
 * count is the one where every shelf is full.
 */
function fullCase() {
  for (let n = 150; n < 260; n++) {
    const books = Array.from({ length: n }, (_, i) => book(`f${i}`, { pages: 120 + ((i * 53) % 600) } as Partial<Book>))
    const layout = computeLayout(books, fitShelf(books, 1.6), new Map(), ['koala', 'cat', 'ivy'])
    if (mugSpot(layout, 'f3').kind === 'top') return { books, layout }
  }
  throw new Error('no full case')
}

it('a full bookcase: the mug goes on top of the case, not behind a decoration', () => {
  const { layout } = fullCase()
  expect(mugSpot(layout, undefined)).toMatchObject({ kind: 'fallback', x: 0, y: layout.caseHeight + 0.08 })
  expect(mugSpot(layout, 'f3')).toMatchObject({ kind: 'top', x: 0 })
})

describe('mug: never hidden by a decoration, never in front of a spine (T-0144 review)', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => book(`m${i}`, { pages: 120 + ((i * 53) % 600) } as Partial<Book>))
  const decor = ['koala', 'cat', 'ivy', 'candle', 'succulent', 'frame', 'vase'] as const
  const clear = (layout: ReturnType<typeof computeLayout>, spot: { x: number; y: number }) => {
    const l = spot.x - MUG.reach / 2
    const r = spot.x + MUG.reach / 2
    for (const [id, s] of layout.slots) {
      const d = layout.dims.get(id)!
      const along = footprint(d, s.pose).along
      if (Math.abs(s.y - d.h / 2 - spot.y) > 0.05 && s.pose === 'standing') continue
      if (s.row !== layout.rows - 1 - Math.round((spot.y - 0.03) / 0.44)) continue
      if (l < s.x + along / 2 && r > s.x - along / 2) return `on book ${id}`
    }
    for (const d of layout.decor) {
      if (Math.abs(d.floorY - spot.y) > 1e-6) continue
      const w = DECOR.find((x) => x.kind === d.kind)!.width / 2 + DECOR_ROOM
      if (l < d.x + w && r > d.x - w) return `behind ${d.kind}`
    }
    return 'clear'
  }

  for (const [name, aspect] of [
    ['upright phone', 390 / 844],
    ['computer', 1280 / 800],
  ] as const) {
    it(`${name}: with no book being read, and with every book as the current one`, () => {
      const books = many(150)
      const layout = computeLayout(books, fitShelf(books, aspect), new Map(), [...decor])
      const none = mugSpot(layout, undefined)
      if (none.y <= layout.caseHeight) expect(clear(layout, none)).toBe('clear')
      for (const b of books) {
        const spot = mugSpot(layout, b.id)
        // a shelf with room, or on top of the case when no shelf has any
        expect(['shelf', 'top']).toContain(spot.kind)
        if (spot.kind === 'shelf') expect([b.id, clear(layout, spot)]).toEqual([b.id, 'clear'])
      }
    })
  }
})

describe('the mug on the case top beside the Now-reading stack (T-0153: T-0144 with T-0138)', () => {
  const { layout } = fullCase()
  it('stands left of the stack, clear of it, when the stack reaches the middle', () => {
    const stack = { left: -0.35, right: 0.02 }
    const spot = mugSpot(layout, 'f3', stack)
    expect(spot.kind).toBe('top')
    expect(spot.x + MUG.reach / 2).toBeLessThanOrEqual(stack.left)
  })
  it('goes right of it when the crown has no room on the left', () => {
    const left = -layout.innerWidth / 2 - 0.02
    const spot = mugSpot(layout, 'f3', { left, right: 0.02 })
    expect(spot.x - MUG.reach / 2).toBeGreaterThanOrEqual(0.02)
  })
  it('stays in the middle when the stack is well clear of it', () => {
    expect(mugSpot(layout, 'f3', { left: -0.5, right: -0.2 })).toMatchObject({ kind: 'top', x: 0 })
  })
})

describe("the Advent wreath on a phone shelf (Hanna's local test, 29 November, T-0153)", () => {
  it('lies in a free space on a shelf, never on a book, a decoration or the mug', async () => {
    const { wreathShelfSpot, WREATH_SHELF_ROOM } = await import('./cosyRoom')
    const books = Array.from({ length: 20 }, (_, i) => book(`s${i}`, { pages: 200 + i * 10 } as Partial<Book>))
    const layout = computeLayout(books, fitShelf(books, 0.9), new Map(), ['koala'])
    const spot = wreathShelfSpot(layout)!
    expect(spot).not.toBeNull()
    for (const [id, s] of layout.slots) {
      const y = (layout.rows - 1 - s.row) * 0.44
      if (Math.abs(y + 0.02 - spot.y) > 0.03) continue
      const along = footprint(layout.dims.get(id)!, s.pose).along
      expect(spot.x + WREATH_SHELF_ROOM / 2 <= s.x - along / 2 + 1e-9 || spot.x - WREATH_SHELF_ROOM / 2 >= s.x + along / 2 - 1e-9).toBe(true)
    }
    const withMug = wreathShelfSpot(layout, { x: spot.x, y: spot.y })
    expect(withMug && Math.abs(withMug.x - spot.x) < 0.01 && withMug.y === spot.y).toBe(false)
  })
})
