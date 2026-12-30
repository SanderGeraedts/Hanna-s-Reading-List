import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import type { BookPose } from './pose'
import { arrangementSeparators } from './separators'
import { dropLayout, dropOrder } from './shelfDrop'
import { DECOR, DIVIDER, NOOK, SHELF, TREASURE, bookBodies, clearOfPost, computeLayout, fitShelf, footprint, rowFloorY, woodShift } from './shelfLayout'
import type { ShelfFit, ShelfLayout } from './shelfLayout'
import { BOOKEND, SLIM_CD } from './shelfLife'
import type { TreasurePlace } from './shelfTreasures'
import { mugSpot, wreathShelfSpot } from './cosyRoom'
import { AVG_SPINE, BOOKS_PER_SHELF, POST_ROOM, POST_W } from './tallCase'

/** The middle post of the computer's built-in case (D-0161, T-0285). */

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

/** A made-up library: every shape, pose and format, as many series as it takes. */
function library(n: number, seed: number): Book[] {
  const rnd = seeded(seed)
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  return Array.from({ length: n }, (_, i) => {
    const pose = rnd() < 0.2 ? pick<BookPose>(['flat', 'flat', 'faceout']) : undefined
    return {
      id: `b${i}`,
      title: `Book ${i}`,
      authors: [`Writer ${i % 13}`],
      color: '#335577',
      status: pick(['want', 'read', 'reading'] as const),
      addedAt: i,
      pages: 60 + Math.floor(rnd() * 1200),
      formats: pick([['paperback'], ['hardcover'], ['storytel'], ['ebook'], ['paperback', 'audiobook']] as const) as unknown as Book['formats'],
      ...(rnd() < 0.3 && { series: `Series ${i % 7}`, seriesIndex: i }),
      ...(pose && { pose }),
    } as Book
  })
}

/** What stands on each shelf, as [left, right, what]. */
function spans(l: ShelfLayout) {
  const out: Array<{ row: number; l: number; r: number; what: string }> = []
  const add = (row: number, x: number, w: number, what: string) => out.push({ row, l: x - w / 2, r: x + w / 2, what })
  for (const [id, s] of l.slots) {
    const f = footprint(l.dims.get(id)!, s.pose)
    const lean = Math.abs(s.lean ?? 0)
    add(s.row, s.x, f.along * Math.cos(lean) + f.up * Math.sin(lean), id)
  }
  for (const n of l.nooks) add(n.row, n.x, NOOK.width, 'nook')
  for (const n of l.dividers) add(n.row, n.x, DIVIDER.width, 'divider')
  for (const b of l.bookends ?? []) add(b.row, b.x, BOOKEND.w, 'bookend')
  for (const c of l.companions ?? []) add(c.row, c.x, SLIM_CD.t * Math.cos(c.lean) + SLIM_CD.h * Math.sin(c.lean), 'cd')
  for (const t of l.treasures ?? []) add(t.row, t.x, TREASURE.w, 'treasure')
  for (const d of l.decor) add(d.row, d.x, DECOR.find((k) => k.kind === d.kind)!.width, d.kind)
  return out
}

const computer = (books: Book[]) => fitShelf(books, 1.6, new Map(), true, 1280, true)

function expectClear(l: ShelfLayout, books: Book[], at: string) {
  const half = (l.post ?? 0) / 2
  for (const s of spans(l)) {
    if (l.post) expect(s.r <= -half + 1e-6 || s.l >= half - 1e-6, `${s.what} in the post, ${at}`).toBe(true)
    expect(s.l, `${s.what}, ${at}`).toBeGreaterThanOrEqual(-l.innerWidth / 2 - 1e-6)
    expect(s.r, `${s.what}, ${at}`).toBeLessThanOrEqual(l.innerWidth / 2 + 1e-6)
  }
  expect(l.slots.size, at).toBe(books.length)
}

describe('the middle post', () => {
  it('stands on a computer only, and its 8 cm come on top of the shelf’s width', () => {
    for (const px of [1024, 1280, 1920, 2560]) {
      const with_ = fitShelf([], 1.6, new Map(), true, px, true)
      const without = fitShelf([], 1.6, new Map(), true, px)
      expect(with_.post).toBe(POST_W)
      expect(without.post).toBeUndefined()
      const perShelf = (with_.innerWidth - POST_ROOM) / AVG_SPINE
      expect(perShelf).toBeGreaterThan(BOOKS_PER_SHELF.min - 1)
      expect(perShelf).toBeLessThan(BOOKS_PER_SHELF.max + 1)
    }
    expect(computer([]).innerWidth).toBeCloseTo(1.03, 9)
    expect(fitShelf([], 0.46, new Map(), true, 390, true).post).toBeUndefined()
  })

  it('costs her library no shelves: over 500 random libraries it needs on average no more than the case without post', () => {
    const rnd = seeded(20261230)
    const shapes = [['paperback'], ['hardcover'], ['storytel'], ['ebook'], ['paperback', 'audiobook']] as const
    const plain = fitShelf([], 1.6, new Map(), true, 1280)
    let [before, now] = [0, 0]
    for (let k = 0; k < 500; k++) {
      const books = Array.from({ length: 100 + Math.floor(rnd() * 301) }, (_, i) => ({
        id: `b${i}`,
        title: `Book ${i}`,
        authors: [`Writer ${i % 13}`],
        color: '#335577',
        status: 'read',
        addedAt: i,
        pages: 100 + Math.floor(rnd() * 600),
        formats: [...shapes[Math.floor(rnd() * shapes.length)]],
      })) as Book[]
      before += computeLayout(books, plain, undefined, []).rows
      now += computeLayout(books, computer(books), undefined, []).rows
    }
    expect(now / 500).toBeLessThanOrEqual(before / 500)
  }, 60_000)

  it('what is wider than its book slides out of the post and the sides, and nothing else moves', () => {
    for (let i = 0; i <= 200; i++) {
      const x = -0.515 + (i / 200) * 1.03
      for (const half of [0.012, 0.0375, 0.1]) {
        const at = x + woodShift(x, half, 1.03, POST_W)
        expect(clearOfPost(at - half - 1e-9, at + half + 1e-9, POST_W) || clearOfPost(at - half + 1e-9, at + half - 1e-9, POST_W)).toBe(true)
        expect(Math.abs(at) + half).toBeLessThanOrEqual(0.515 + 1e-9)
        if (x) expect(Math.sign(at)).toBe(Math.sign(x))
        if (clearOfPost(x - half, x + half, POST_W) && Math.abs(x) + half <= 0.515) expect(at).toBeCloseTo(x, 12)
      }
    }
  })

  it('nothing touches it or leaves the case, every book has its place, and the order runs left half, right half, next shelf', () => {
    for (const n of [0, 1, 5, 12, 40, 150, 400])
      for (let seed = 1; seed <= (n > 200 ? 3 : 8); seed++) {
        const books = library(n, seed * 101 + n)
        const bodies = bookBodies(books)
        const treasures: TreasurePlace[] = books.filter((_, i) => i % 9 === 4).slice(0, 12).map((b, i) => ({ kind: 'globe', key: `t${i}`, bookIds: [b.id] }) as TreasurePlace)
        const life = { justRead: books.find((b) => b.status === 'read')?.id, treasures, earned: [] }
        const third = Math.ceil(n / 3)
        const parts = [0, 1, 2].map((p) => books.slice(p * third, (p + 1) * third).map((b) => b.id))
        for (const base of [computer(books), fitShelf(books, 0.46, new Map(), true, 390)]) {
          const fit: ShelfFit = { ...base, bodies }
          for (const sort of [null, 'status', 'series'] as const) {
            const separators = arrangementSeparators(books, sort)
            const at = `${n} books, seed ${seed}, ${sort}, ${base.innerWidth}`
            expectClear(computeLayout(books, fit, separators), books, at)
            expectClear(computeLayout(books, fit, separators, undefined, life), books, `${at}, life`)
          }
          expectClear(computeLayout(books, fit, undefined, undefined, life, parts), books, `${n} books, seed ${seed}, parts`)
          // the order: along each shelf, shelf after shelf (piles share a place, a gap pile lies biggest first)
          const l = computeLayout(books, fit)
          const seen = books.map((b) => l.slots.get(b.id)!)
          for (let i = 1; i < seen.length; i++) {
            const [a, b] = [seen[i - 1], seen[i]]
            expect(b.row > a.row || (b.row === a.row && (b.x > a.x || (a.pose === 'flat' && b.pose === 'flat')))).toBe(true)
          }
        }
      }
  })

  it('a book that would touch it starts right after it, straight, with the usual gap', () => {
    const books = library(60, 3).map((b) => ({ ...b, pose: undefined, formats: ['paperback' as const] }))
    const l = computeLayout(books, computer(books), undefined, undefined, { earned: [], treasures: [] })
    let checked = 0
    for (let row = 0; row < l.rows; row++) {
      const right = spans(l).filter((s) => s.row === row && s.l > 0 && l.slots.has(s.what)).sort((a, b) => a.l - b.l)[0]
      if (!right) continue
      expect(right.l).toBeCloseTo(POST_W / 2 + SHELF.gap, 6)
      expect(l.slots.get(right.what)!.lean ?? 0).toBe(0)
      checked++
    }
    expect(checked).toBeGreaterThan(1)
  })

  it('a book’s treasures stay clear of it, wherever the book stands', () => {
    const books = library(30, 9).map((b) => ({ ...b, pose: undefined }))
    for (const n of [1, 2])
      for (const at of [0, 7, 14, 20]) {
        const treasures = Array.from({ length: n }, (_, i) => ({ kind: 'globe', key: `t${i}`, bookIds: [`b${at}`] }) as TreasurePlace)
        const l = computeLayout(books, { ...computer(books), minRows: 7 }, undefined, [], { earned: [], treasures })
        expect(l.treasures!.length).toBe(n)
        expectClear(l, books, `${n} treasures after ${at}`)
      }
  })

  it('a small thing beside a book is clear of it or not', () => {
    expect(clearOfPost(-0.05, -0.04, POST_W)).toBe(true)
    expect(clearOfPost(-0.05, -0.02, POST_W)).toBe(false)
    expect(clearOfPost(0.03, 0.05, POST_W)).toBe(true)
    expect(clearOfPost(-0.01, 0.01, undefined)).toBe(true)
  })

  it('counts as taken for the mug and the wreath', () => {
    const books = library(150, 5)
    const l = computeLayout(books, computer(books))
    for (const b of books) {
      const m = mugSpot(l, b.id, null, true)
      if (m.kind !== 'top') expect(Math.abs(m.x)).toBeGreaterThan(POST_W / 2 + 0.03)
    }
    const empty = computeLayout([], { ...computer([]) }, undefined, [])
    expect(Math.abs(wreathShelfSpot(empty)!.x)).toBeGreaterThan(POST_W / 2 + 0.09)
  })
})

describe('a book dropped beside the middle post', () => {
  const books = library(90, 11).map((b) => ({ ...b, pose: undefined }))
  const fit: ShelfFit = { ...computer(books), bodies: bookBodies(books) }

  it('left of it, on it and right of it: it lands where the shelf she drags over shows it', () => {
    const before = computeLayout(books, fit)
    for (const id of ['b0', 'b45', 'b89'])
      for (let row = 0; row < 3; row++)
        for (const x of [-0.3, -POST_W / 2 - 0.05, -0.02, 0, 0.02, POST_W / 2 + 0.05, 0.3]) {
          const others = books.filter((b) => b.id !== id)
          const without = dropLayout(others, fit, before.rows)
          const { order } = dropOrder(others, without, id, x, rowFloorY(row, before.rows) + 0.1)
          // between the neighbours she sees on either side of the pointer
          const inRow = others.filter((b) => without.slots.get(b.id)!.row === row)
          const next = inRow.find((b) => without.slots.get(b.id)!.x > x)
          const prev = [...inRow].reverse().find((b) => without.slots.get(b.id)!.x <= x)
          const i = order.indexOf(id)
          if (next) expect(order[i + 1]).toBe(next.id)
          if (prev) expect(order[i - 1]).toBe(prev.id)
          // and laid out in that order, it stands on that shelf near the pointer, never in the post
          const after = computeLayout(order.map((o) => books.find((b) => b.id === o)!), fit)
          const slot = after.slots.get(id)!
          expectClear(after, books, `${id} at ${x}`)
          if (slot.row === row) expect(Math.abs(slot.x - x)).toBeLessThan(0.2)
        }
  })

  it('reads the drop off the same case, post and all: without it the books would stand elsewhere', () => {
    const l = computeLayout(books, fit)
    const same = dropLayout(books, fit, l.rows)
    expect(same.post).toBe(POST_W)
    expect(same.innerWidth).toBe(l.innerWidth)
    for (const b of books) expect(same.slots.get(b.id)).toEqual(l.slots.get(b.id))
    const plain = dropLayout(books, { ...fit, post: undefined }, l.rows)
    expect(books.some((b) => plain.slots.get(b.id)!.x !== same.slots.get(b.id)!.x)).toBe(true)
  })
})
